import * as React from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import {
  forceSimulation,
  forceLink,
  forceManyBody,
  forceCenter,
  forceCollide,
  type Simulation,
  type SimulationNodeDatum,
  type SimulationLinkDatum,
} from "d3-force"

import { useAuth } from "@/lib/auth/context"
import {
  adminApi,
  type FingerprintGraph,
  type GraphNode,
} from "@/lib/api/admin"
import { avatarSrcPair, avatarUrlOrDefault, defaultAvatarUrl } from "@/lib/discord-avatar"
import { formatTimestamp } from "@/lib/discord"
import { Button } from "@/components/ui/button"
import { PlusIcon, MinusIcon, MaximizeIcon, PinOffIcon } from "lucide-react"
import { Card } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { UserFilterBar } from "@/components/admin/user-filter-bar"
import type { UserFilter } from "@/lib/api/admin"

const WIDTH = 900
const HEIGHT = 560
const NODE_R = 26

type SimNode = SimulationNodeDatum & { data: GraphNode }
type SimLink = SimulationLinkDatum<SimNode> & { fingerprint: string }

const PLAN_COLOR: Record<string, string> = {
  free: "#64748b",
  lite: "#38bdf8",
  plus: "#a78bfa",
  scale: "#f59e0b",
}

interface HoverState {
  node: GraphNode
  x: number
  y: number
}

export function FingerprintGraphSection() {
  const { t } = useTranslation()
  const { accessToken } = useAuth()

  const [depth, setDepth] = React.useState(3)
  const [loading, setLoading] = React.useState(false)
  const [graph, setGraph] = React.useState<FingerprintGraph | null>(null)

  const [nodes, setNodes] = React.useState<SimNode[]>([])
  const [links, setLinks] = React.useState<SimLink[]>([])
  const [, bumpTick] = React.useReducer((n: number) => n + 1, 0)
  const simRef = React.useRef<Simulation<SimNode, SimLink> | null>(null)

  // Coalesce the sim's per-tick re-render to one paint per animation frame. The
  // sim can fire many ticks per frame while hot; re-rendering the whole SVG on
  // each is wasteful and janky on large graphs. `rafRef` guards a pending frame.
  const rafRef = React.useRef<number | null>(null)
  const forceTick = React.useCallback(() => {
    if (rafRef.current != null) return
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null
      bumpTick()
    })
  }, [])
  React.useEffect(
    () => () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current)
    },
    [],
  )

  const [hover, setHover] = React.useState<HoverState | null>(null)
  const [rootFilters, setRootFilters] = React.useState<UserFilter[]>([])

  // User-tunable node spacing (1 = default). Scales link distance + repulsion +
  // collision radius so a cramped layout can be spread apart without re-tracing.
  const [spread, setSpread] = React.useState(1)

  // Node currently being dragged (SVG coords tracked via a ref; no re-render).
  const dragRef = React.useRef<{ node: SimNode; id: number } | null>(null)

  // (Re)apply the distance-dependent forces at the current spread. Called on
  // build and whenever `spread` changes, then reheats so the layout re-settles.
  const applyForces = React.useCallback((sim: Simulation<SimNode, SimLink>, s: number) => {
    const link = sim.force("link") as ReturnType<typeof forceLink<SimNode, SimLink>> | undefined
    link?.distance(200 * s)
    const charge = sim.force("charge") as ReturnType<typeof forceManyBody> | undefined
    charge?.strength(-1400 * s).distanceMax(700 * s)
    const collide = sim.force("collide") as ReturnType<typeof forceCollide> | undefined
    collide?.radius(NODE_R + 40 * s)
  }, [])

  // Pan/zoom transform applied to the graph <g>. `k` = scale, `x/y` = translate.
  const [view, setView] = React.useState({ k: 1, x: 0, y: 0 })
  const svgRef = React.useRef<SVGSVGElement | null>(null)
  const panRef = React.useRef<{ startX: number; startY: number; ox: number; oy: number } | null>(null)

  const clampK = (k: number) => Math.min(4, Math.max(0.2, k))

  // Zoom about the SVG centre (buttons) or a focal point (wheel), keeping that
  // point stationary under the cursor.
  const zoomAt = React.useCallback((factor: number, fx?: number, fy?: number) => {
    setView((v) => {
      const k = clampK(v.k * factor)
      if (k === v.k) return v
      const cx = fx ?? WIDTH / 2
      const cy = fy ?? HEIGHT / 2
      // Keep (cx,cy) fixed: solve new translate so screen point maps to same graph point.
      const x = cx - ((cx - v.x) * k) / v.k
      const y = cy - ((cy - v.y) * k) / v.k
      return { k, x, y }
    })
  }, [])

  // Fit every node into the viewBox with padding, centred. Reads live node
  // positions off the running sim (so the closure never goes stale). Used by the
  // "Reset view" button and auto-fired once when a fresh trace settles.
  const fitView = React.useCallback(() => {
    const ns = simRef.current?.nodes() ?? []
    const pts = ns.filter((n) => n.x != null && n.y != null)
    if (pts.length === 0) {
      setView({ k: 1, x: 0, y: 0 })
      return
    }
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    for (const n of pts) {
      minX = Math.min(minX, n.x!)
      maxX = Math.max(maxX, n.x!)
      minY = Math.min(minY, n.y!)
      maxY = Math.max(maxY, n.y!)
    }
    const pad = NODE_R + 48 // node radius + label headroom
    minX -= pad
    minY -= pad
    maxX += pad
    maxY += pad
    const w = maxX - minX
    const h = maxY - minY
    const k = clampK(Math.min(WIDTH / w, HEIGHT / h))
    // Map bbox centre → viewBox centre: translate = centre - graphCentre*k.
    const x = (WIDTH - (minX + maxX) * k) / 2
    const y = (HEIGHT - (minY + maxY) * k) / 2
    setView({ k, x, y })
  }, [])

  // Map a mouse event to SVG-viewBox coordinates (the viewBox is WIDTHxHEIGHT
  // regardless of the rendered pixel size).
  const toSvgPoint = (e: React.MouseEvent): [number, number] => {
    const rect = svgRef.current?.getBoundingClientRect()
    if (!rect) return [WIDTH / 2, HEIGHT / 2]
    return [
      ((e.clientX - rect.left) / rect.width) * WIDTH,
      ((e.clientY - rect.top) / rect.height) * HEIGHT,
    ]
  }

  const onWheel = (e: React.WheelEvent) => {
    e.preventDefault()
    const [fx, fy] = toSvgPoint(e)
    zoomAt(e.deltaY < 0 ? 1.12 : 1 / 1.12, fx, fy)
  }

  const onPanStart = (e: React.MouseEvent) => {
    // Middle button: suppress the browser's native autoscroll (which otherwise
    // hijacks the drag and scrolls the whole page) and use it to pan instead.
    if (e.button === 1) e.preventDefault()
    // Only left (0) and middle (1) buttons pan; ignore right-click etc.
    if (e.button !== 0 && e.button !== 1) return
    // Only start a pan on empty canvas (not when grabbing a node).
    if ((e.target as Element).closest("[data-node]")) return
    panRef.current = { startX: e.clientX, startY: e.clientY, ox: view.x, oy: view.y }
  }
  const onPanMove = (e: React.MouseEvent) => {
    const p = panRef.current
    if (!p) return
    const rect = svgRef.current?.getBoundingClientRect()
    const sx = rect ? WIDTH / rect.width : 1
    const sy = rect ? HEIGHT / rect.height : 1
    setView((v) => ({ ...v, x: p.ox + (e.clientX - p.startX) * sx, y: p.oy + (e.clientY - p.startY) * sy }))
  }
  const onPanEnd = () => {
    panRef.current = null
  }

  // Convert a mouse event to GRAPH coords — undo the viewBox scaling (toSvgPoint)
  // then the pan/zoom transform, so a dragged node follows the cursor exactly.
  const toGraphPoint = (e: React.MouseEvent): [number, number] => {
    const [sx, sy] = toSvgPoint(e)
    return [(sx - view.x) / view.k, (sy - view.y) / view.k]
  }

  const onNodeDragStart = (node: SimNode, e: React.MouseEvent) => {
    e.stopPropagation() // don't also start a canvas pan
    dragRef.current = { node, id: node.data.id }
    setHover(null) // hide the popup while dragging
    const [gx, gy] = toGraphPoint(e)
    node.fx = gx
    node.fy = gy
    // Reheat so links/repulsion react while dragging.
    simRef.current?.alphaTarget(0.3).restart()
  }
  const onNodeDragMove = (e: React.MouseEvent) => {
    const d = dragRef.current
    if (!d) return
    const [gx, gy] = toGraphPoint(e)
    d.node.fx = gx
    d.node.fy = gy
  }
  const onNodeDragEnd = () => {
    const d = dragRef.current
    if (!d) return
    simRef.current?.alphaTarget(0)
    // Leave the node pinned where the user dropped it (fx/fy kept), UNLESS it's
    // the root — the root stays centre-pinned by design. Double-click releases
    // a pinned node (see onNodeRelease).
    dragRef.current = null
  }
  const onNodeRelease = (node: SimNode) => {
    if (node.data.id === graph?.root_id) return // root stays pinned at centre
    node.fx = null
    node.fy = null
    simRef.current?.alpha(0.5).restart()
  }

  // Release every drag-pinned node (except the centre-pinned root) and reheat,
  // so a manually-frozen layout can flow back into a natural arrangement.
  const unpinAll = React.useCallback(() => {
    const sim = simRef.current
    if (!sim) return
    for (const n of sim.nodes()) {
      if (n.data.id === graph?.root_id) continue
      n.fx = null
      n.fy = null
    }
    sim.alpha(0.6).restart()
  }, [graph])

  const runTrace = React.useCallback(
    async (filters: UserFilter[]) => {
      setRootFilters(filters)
      if (filters.length === 0) return
      const token = accessToken()
      if (!token) return
      setLoading(true)
      try {
        const data = await adminApi.traceFingerprints(token, filters, depth)
        setGraph(data)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Trace failed")
      } finally {
        setLoading(false)
      }
    },
    [accessToken, depth],
  )

  // Re-run when depth changes if a root filter is already set.
  const reTrace = React.useCallback(() => {
    if (rootFilters.length > 0) runTrace(rootFilters)
  }, [rootFilters, runTrace])

  // Build & run the force simulation whenever the graph payload changes.
  React.useEffect(() => {
    simRef.current?.stop()
    // A fresh graph always starts framed at the default view.
    setView({ k: 1, x: 0, y: 0 })
    if (!graph || graph.nodes.length === 0) {
      setNodes([])
      setLinks([])
      return
    }

    const simNodes: SimNode[] = graph.nodes.map((n) => ({ data: n }))
    const byId = new Map(simNodes.map((n) => [n.data.id, n]))
    // Pin the root at centre so the layout radiates from it.
    const root = byId.get(graph.root_id)
    if (root) {
      root.fx = WIDTH / 2
      root.fy = HEIGHT / 2
    }

    const simLinks: SimLink[] = graph.edges
      .map((e) => {
        const source = byId.get(e.a)
        const target = byId.get(e.b)
        if (!source || !target) return null
        return { source, target, fingerprint: e.fingerprint } as SimLink
      })
      .filter((l): l is SimLink => l !== null)

    const sim = forceSimulation<SimNode>(simNodes)
      .force("link", forceLink<SimNode, SimLink>(simLinks).strength(0.25))
      .force("charge", forceManyBody())
      .force("center", forceCenter(WIDTH / 2, HEIGHT / 2))
      .force("collide", forceCollide())
      .on("tick", forceTick)
      // When the layout settles, frame the whole graph in view (once).
      .on("end", fitView)
    applyForces(sim, spread)
    sim.alpha(1).restart()

    simRef.current = sim
    setNodes(simNodes)
    setLinks(simLinks)

    return () => {
      sim.stop()
    }
    // `spread` is intentionally omitted — it's applied live via the effect below
    // so changing it doesn't rebuild the sim (which would reset positions).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [graph, applyForces, forceTick, fitView])

  // Live-apply spacing changes to the running sim without rebuilding it.
  React.useEffect(() => {
    const sim = simRef.current
    if (!sim) return
    applyForces(sim, spread)
    sim.alpha(0.5).restart()
  }, [spread, applyForces])

  const followCursor = (node: GraphNode, e: React.MouseEvent) => {
    if (dragRef.current) return // suppress the popup mid-drag
    setHover({ node, x: e.clientX, y: e.clientY })
  }

  return (
    <div className="flex flex-col gap-4">
      <UserFilterBar onApply={runTrace} loading={loading} singleTarget />

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">{t("admin.fingerprints.depth")}</span>
          <Select
            value={String(depth)}
            onValueChange={(v) => setDepth(Number(v))}
          >
            <SelectTrigger size="sm" className="w-[80px] rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Array.from({ length: 10 }, (_, i) => i + 1).map((d) => (
                <SelectItem key={d} value={String(d)}>
                  {d}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={reTrace}
          disabled={loading || rootFilters.length === 0}
          className="rounded-xl"
        >
          {loading ? t("admin.fingerprints.tracing") : t("admin.fingerprints.trace")}
        </Button>
        {nodes.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">{t("admin.fingerprints.spacing")}</span>
            <input
              type="range"
              min={0.5}
              max={3}
              step={0.1}
              value={spread}
              onChange={(e) => setSpread(Number(e.target.value))}
              className="h-1.5 w-28 cursor-pointer accent-white"
              title={`${spread.toFixed(1)}×`}
            />
          </div>
        )}
        {graph && (
          <span className="text-xs text-muted-foreground">
            {t("admin.fingerprints.nodes", { count: graph.nodes.length })} ·{" "}
            {t("admin.fingerprints.edges", { count: graph.edges.length })}
          </span>
        )}
      </div>

      <Card className="relative overflow-hidden rounded-2xl border-none bg-card/40 backdrop-blur-md">
        {nodes.length === 0 ? (
          <div className="flex h-[560px] items-center justify-center text-sm text-muted-foreground">
            {t("admin.fingerprints.empty")}
          </div>
        ) : (
          <svg
            ref={svgRef}
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            className="h-[560px] w-full cursor-grab touch-none select-none active:cursor-grabbing"
            onWheel={onWheel}
            onMouseDown={onPanStart}
            onMouseMove={(e) => {
              onPanMove(e)
              onNodeDragMove(e)
            }}
            onMouseUp={() => {
              onPanEnd()
              onNodeDragEnd()
            }}
            onMouseLeave={() => {
              setHover(null)
              onPanEnd()
              onNodeDragEnd()
            }}
          >
            <defs>
              {/* Shared circular clip — geometry is interpreted in each node
                  group's translated user space, so one definition fits all. */}
              <clipPath id="fp-node-clip">
                <circle r={NODE_R} cx={0} cy={0} />
              </clipPath>
            </defs>

            <g transform={`translate(${view.x}, ${view.y}) scale(${view.k})`}>
            {/* Edges — white running dashes. The fingerprint value is kept on
                each link (SimLink.fingerprint) but no longer drawn as a label. */}
            {links.map((l, i) => {
              const s = l.source as SimNode
              const tg = l.target as SimNode
              if (s.x == null || tg.x == null) return null
              return (
                <line
                  key={i}
                  className="fp-edge"
                  x1={s.x}
                  y1={s.y!}
                  x2={tg.x!}
                  y2={tg.y!}
                  stroke="#ffffff"
                  strokeOpacity={0.35}
                  strokeWidth={1.5}
                  strokeDasharray="6 6"
                />
              )
            })}

            {/* Nodes */}
            {nodes.map((n) => {
              if (n.x == null) return null
              const isRoot = n.data.id === graph?.root_id
              // At low zoom the labels overlap into an unreadable smear — only
              // show them once the graph is zoomed in enough (or for the node
              // under the cursor / being dragged).
              const active = hover?.node.id === n.data.id || dragRef.current?.id === n.data.id
              const showLabel = view.k >= 0.6 || active
              return (
                <g
                  key={n.data.id}
                  data-node
                  transform={`translate(${n.x}, ${n.y})`}
                  className="cursor-grab active:cursor-grabbing"
                  onMouseDown={(e) => onNodeDragStart(n, e)}
                  onDoubleClick={() => onNodeRelease(n)}
                  onMouseEnter={(e) => followCursor(n.data, e)}
                  onMouseMove={(e) => followCursor(n.data, e)}
                  onMouseLeave={() => setHover(null)}
                >
                  <circle
                    r={NODE_R + 3}
                    fill="none"
                    stroke={isRoot ? "#ffffff" : PLAN_COLOR[n.data.plan] ?? "#64748b"}
                    strokeWidth={isRoot ? 3 : 2}
                  />
                  <circle r={NODE_R} className="fill-muted" />
                  <NodeAvatar node={n.data} />
                  {showLabel && (
                    <>
                      <text
                        y={NODE_R + 14}
                        textAnchor="middle"
                        className="fill-foreground font-sans font-medium"
                        style={{ fontSize: 11 }}
                      >
                        {n.data.username}
                      </text>
                      {n.data.global_name && (
                        <text
                          y={NODE_R + 26}
                          textAnchor="middle"
                          className="fill-muted-foreground font-sans"
                          style={{ fontSize: 9 }}
                        >
                          {n.data.global_name}
                        </text>
                      )}
                    </>
                  )}
                </g>
              )
            })}
            </g>
          </svg>
        )}

        {nodes.length > 0 && (
          <div className="absolute bottom-3 right-3 flex flex-col gap-1.5">
            <Button
              variant="secondary"
              size="icon"
              onClick={() => zoomAt(1.25)}
              title="Zoom in"
              className="h-8 w-8 rounded-lg"
            >
              <PlusIcon className="h-4 w-4" />
            </Button>
            <Button
              variant="secondary"
              size="icon"
              onClick={() => zoomAt(1 / 1.25)}
              title="Zoom out"
              className="h-8 w-8 rounded-lg"
            >
              <MinusIcon className="h-4 w-4" />
            </Button>
            <Button
              variant="secondary"
              size="icon"
              onClick={fitView}
              title="Reset view"
              className="h-8 w-8 rounded-lg"
            >
              <MaximizeIcon className="h-4 w-4" />
            </Button>
            <Button
              variant="secondary"
              size="icon"
              onClick={unpinAll}
              title="Unpin all"
              className="h-8 w-8 rounded-lg"
            >
              <PinOffIcon className="h-4 w-4" />
            </Button>
          </div>
        )}
      </Card>

      {hover && <NodePopup hover={hover} />}
    </div>
  )
}

/** SVG avatar with a default-avatar fallback. Unlike shadcn's `<AvatarImage>`,
 *  a raw `<image>` has no onError swap — so on a stale/404 avatar hash we swap
 *  the href to the computed default embed avatar once. */
function NodeAvatar({ node }: { node: GraphNode }) {
  const { src, fallbackSrc } = avatarSrcPair(node.discord_id, node.avatar, undefined, 128)
  // Track whether the primary src errored, not the src itself — so a changed
  // `src` (list reused across traces) automatically re-tries without an effect.
  const [failed, setFailed] = React.useState(false)
  const href = failed ? fallbackSrc : src
  return (
    <image
      href={href}
      x={-NODE_R}
      y={-NODE_R}
      width={NODE_R * 2}
      height={NODE_R * 2}
      clipPath="url(#fp-node-clip)"
      preserveAspectRatio="xMidYMid slice"
      onError={() => {
        if (href !== fallbackSrc) setFailed(true)
      }}
    />
  )
}

function NodePopup({ hover }: { hover: HoverState }) {
  const { t } = useTranslation()
  const n = hover.node
  // Keep the popup on-screen: flip left / up near the right / bottom edges.
  const flipX = hover.x > window.innerWidth - 300
  const flipY = hover.y > window.innerHeight - 240
  const style: React.CSSProperties = {
    position: "fixed",
    left: flipX ? hover.x - 280 : hover.x + 16,
    top: flipY ? hover.y - 220 : hover.y + 16,
    zIndex: 60,
    pointerEvents: "none",
  }
  const avatar = avatarUrlOrDefault(n.discord_id, n.avatar, undefined, 64)
  const fallback = defaultAvatarUrl(n.discord_id)

  return (
    <div
      style={style}
      className="w-64 rounded-xl border border-border/50 bg-popover/95 p-3 text-xs shadow-xl backdrop-blur-md"
    >
      <div className="flex items-center gap-2.5">
        <img
          src={avatar}
          alt=""
          className="size-10 rounded-full"
          onError={(e) => {
            const img = e.currentTarget
            if (img.src !== fallback) img.src = fallback
          }}
        />
        <div className="min-w-0">
          <div className="truncate font-sans text-sm font-semibold">{n.username}</div>
          {n.global_name && (
            <div className="truncate text-muted-foreground">@{n.global_name}</div>
          )}
        </div>
        <span
          className="ml-auto rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase"
          style={{ color: PLAN_COLOR[n.plan] ?? "#64748b" }}
        >
          {n.plan}
        </span>
      </div>
      <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 font-mono">
        <PopupRow label={t("admin.fingerprints.popup.accounts")} value={n.account_count} />
        <PopupRow label={t("admin.fingerprints.popup.groups")} value={n.group_count} />
        <PopupRow
          label={t("admin.fingerprints.popup.userId")}
          value={String(n.id)}
        />
        <PopupRow
          label={t("admin.fingerprints.popup.discordId")}
          value={n.discord_id}
        />
      </div>
      <div className="mt-2 border-t border-border/40 pt-2 font-mono text-[10px] text-muted-foreground">
        {t("admin.fingerprints.popup.joined")}: {formatTimestamp(new Date(n.created_at))}
      </div>
    </div>
  )
}

function PopupRow({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex flex-col">
      <span className="text-[10px] text-muted-foreground">{label}</span>
      <span className="truncate">{value}</span>
    </div>
  )
}
