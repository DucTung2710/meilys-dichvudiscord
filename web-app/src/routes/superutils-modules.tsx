import * as React from "react"
import { toast } from "sonner"
import {
  AlertTriangle,
  ArrowUp,
  Award,
  Check,
  Code2,
  Copy,
  MessageSquare,
  Pause,
  Play,
  Repeat,
  Reply,
  Search,
  SkipForward,
  Sparkles,
  Square,
  Trash2,
  Tv,
  Users,
} from "lucide-react"

import { SiteHeader } from "@/components/site-header"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { VARIABLE_GROUPS, resolveVariablesText } from "@/lib/variables"
import { cn } from "@/lib/utils"

// ─────────────────────────────────────────────────────────────────────────
// 1. BADGES (Playtime 5000h+ & Variety 100+ Games) — ZERO native <select>
// ─────────────────────────────────────────────────────────────────────────

const PLAYTIME_TIERS = [
  { value: 500, label: "500h", rank: "Veteran", sub: "~21 titles · Safe" },
  { value: 1000, label: "1,000h", rank: "Ironclad", sub: "~42 titles · Fast" },
  { value: 2000, label: "2,000h", rank: "Steadfast", sub: "~84 titles · Stable" },
  { value: 5000, label: "5,000h", rank: "Eternal", sub: "~210 titles · High" },
  { value: 6000, label: "6,000h", rank: "Eternal Max", sub: "~250 titles · Recommended", max: true },
]

const VARIETY_TIERS = [
  { value: 10, label: "10 games", rank: "Enthusiast", sub: "~10m total" },
  { value: 30, label: "30 games", rank: "Explorer", sub: "~30m total" },
  { value: 60, label: "60 games", rank: "Distinct", sub: "~60m total" },
  { value: 80, label: "80 games", rank: "Versatile", sub: "~80m total" },
  { value: 105, label: "105 games", rank: "Omniscient 100+", sub: "Max Tier", max: true },
]

export function SuperUtilsBadgesPage() {
  const [mode, setMode] = React.useState<"playtime" | "variety">("playtime")
  const [playtimeTarget, setPlaytimeTarget] = React.useState(6000)
  const [varietyTarget, setVarietyTarget] = React.useState(105)
  const [titlesCount, setTitlesCount] = React.useState(250)
  const [running, setRunning] = React.useState<string | null>(null)
  const [progress, setProgress] = React.useState(64)
  const [logs, setLogs] = React.useState<string[]>([
    "✓ Sẵn sàng kết nối Gateway Cloud",
    "✓ Chế độ chia tải an toàn (~24h/game)",
  ])

  React.useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => {
      setProgress((p) => (p >= 100 ? 100 : p + 3))
      setLogs((prev) => [
        `✓ Đồng bộ tựa game #${Math.floor(100 + Math.random() * 140)} · +24h`,
        ...prev.slice(0, 4),
      ])
    }, 1400)
    return () => window.clearInterval(id)
  }, [running])

  const tiers = mode === "playtime" ? PLAYTIME_TIERS : VARIETY_TIERS
  const selectedVal = mode === "playtime" ? playtimeTarget : varietyTarget
  const setSelectedVal = mode === "playtime" ? setPlaytimeTarget : setVarietyTarget

  const r = 52
  const circ = 2 * Math.PI * r
  const dashOffset = circ * (1 - progress / 100)
  const currentDone = Math.round((selectedVal * progress) / 100)

  return (
    <>
      <SiteHeader title="Badges" />
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-4 md:p-6">
        {/* Header + Sliding Segmented Mode Switch */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="su-champagne-pill inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase">
              <Award className="size-3" /> Meilys Badges Engine
            </span>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-white">
              Badges — Playtime &amp; Variety
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Chọn mốc huy hiệu trực quan bên dưới và chạy tự động 100% trên đám mây.
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-white/10 bg-[#0d0e13] p-1">
            {[
              { id: "playtime", label: "Playtime 5000h+" },
              { id: "variety", label: "Variety 100+ Game" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id as typeof mode)}
                className={cn(
                  "cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all",
                  mode === tab.id
                    ? "bg-white text-black shadow-sm"
                    : "text-zinc-400 hover:text-white",
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid items-start gap-5 lg:grid-cols-[1.35fr_1fr]">
          {/* Left: Interactive Visual Milestone Selector */}
          <Card className="space-y-5 border-white/[0.08] bg-[#0d0e13]/90 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">
                {mode === "playtime" ? "Chọn mốc giờ chơi mục tiêu" : "Chọn số lượng game riêng biệt"}
              </h3>
              <span className="font-mono text-[11px] text-[#e4d4b7]">
                Đang chọn: {selectedVal.toLocaleString()} {mode === "playtime" ? "giờ" : "game"}
              </span>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {tiers.map((tier) => {
                const active = selectedVal === tier.value
                return (
                  <button
                    key={tier.value}
                    type="button"
                    onClick={() => setSelectedVal(tier.value)}
                    className={cn(
                      "group relative flex cursor-pointer flex-col items-start rounded-xl border p-3.5 text-left transition-all duration-200",
                      active
                        ? "border-[#e4d4b7]/55 bg-[#e4d4b7]/[0.1] shadow-[inset_0_1px_0_rgba(228,212,183,0.2)]"
                        : "border-white/[0.08] bg-black/40 hover:border-white/20 hover:bg-white/[0.04]",
                    )}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span
                        className={cn(
                          "font-mono text-base font-bold",
                          active ? "text-[#e4d4b7]" : "text-white",
                        )}
                      >
                        {tier.label}
                      </span>
                      {active ? (
                        <span className="flex size-4 items-center justify-center rounded-full bg-[#e4d4b7] text-black">
                          <Check className="size-2.5 stroke-[3]" />
                        </span>
                      ) : tier.max ? (
                        <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9px] text-zinc-300">
                          MAX
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-1 text-xs font-medium text-zinc-200">{tier.rank}</div>
                    <div className="mt-0.5 text-[11px] text-zinc-500">{tier.sub}</div>
                  </button>
                )
              })}
            </div>

            {mode === "playtime" ? (
              <div className="space-y-4 rounded-xl border border-white/[0.07] bg-black/35 p-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="text-zinc-300">Nhập giờ cụ thể hoặc kéo thanh trượt</span>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={1}
                        max={10000}
                        step={1}
                        value={playtimeTarget}
                        onChange={(e) => {
                          const v = Math.max(1, Math.min(10000, Number(e.target.value) || 1))
                          setPlaytimeTarget(v)
                        }}
                        className="w-24 rounded-lg border border-white/15 bg-black/70 px-2.5 py-1 text-right font-mono text-xs font-semibold text-[#e4d4b7] outline-none focus:border-[#e4d4b7]/60"
                      />
                      <span className="font-mono text-xs text-zinc-400">giờ</span>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={6000}
                    step={1}
                    value={Math.min(6000, playtimeTarget)}
                    onChange={(e) => setPlaytimeTarget(Number(e.target.value))}
                    className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/10 accent-[#e4d4b7]"
                  />
                </div>

                <div className="space-y-2 border-t border-white/[0.06] pt-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-400">Số game chia đều (tăng từng 1)</span>
                    <span className="font-mono text-[#e4d4b7]">
                      {titlesCount} games · ~{Math.max(1, Math.round(playtimeTarget / Math.max(1, titlesCount)))}h/game
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={250}
                    step={1}
                    value={titlesCount}
                    onChange={(e) => setTitlesCount(Number(e.target.value))}
                    className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/10 accent-[#e4d4b7]"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-2 rounded-xl border border-white/[0.07] bg-black/35 p-4">
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="text-zinc-300">Nhập số game cụ thể hoặc kéo thanh trượt</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={1}
                      max={200}
                      step={1}
                      value={varietyTarget}
                      onChange={(e) => {
                        const v = Math.max(1, Math.min(200, Number(e.target.value) || 1))
                        setVarietyTarget(v)
                      }}
                      className="w-20 rounded-lg border border-white/15 bg-black/70 px-2.5 py-1 text-right font-mono text-xs font-semibold text-[#e4d4b7] outline-none focus:border-[#e4d4b7]/60"
                    />
                    <span className="font-mono text-xs text-zinc-400">games</span>
                  </div>
                </div>
                <input
                  type="range"
                  min={1}
                  max={120}
                  step={1}
                  value={Math.min(120, varietyTarget)}
                  onChange={(e) => setVarietyTarget(Number(e.target.value))}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/10 accent-[#e4d4b7]"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                className="h-10 flex-1 rounded-xl bg-white text-xs font-semibold text-black hover:bg-zinc-200"
                onClick={() => {
                  const label =
                    mode === "playtime"
                      ? `Playtime ${playtimeTarget.toLocaleString()}h`
                      : `Variety ${varietyTarget} game`
                  setRunning(label)
                  setProgress(18)
                  toast.success(`Đã kích hoạt tiến trình ${label}`)
                }}
              >
                <Sparkles className="mr-1.5 size-3.5" />
                Kích hoạt tiến trình
              </Button>
              {running && (
                <Button
                  variant="outline"
                  className="h-10 rounded-xl border-white/15 bg-white/[0.04] text-xs text-white hover:bg-white/[0.1]"
                  onClick={() => {
                    setRunning(null)
                    toast.info("Đã dừng tiến trình Badges")
                  }}
                >
                  <Square className="mr-1.5 size-3.5" /> Dừng
                </Button>
              )}
            </div>
          </Card>

          {/* Right: Live Badge Telemetry & SVG Ring */}
          <Card className="su-champagne-card flex flex-col gap-5 border bg-[#0d0e13]/95 p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wider text-zinc-400 uppercase">
                Tiến độ trực tiếp
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/50 px-2.5 py-0.5 font-mono text-[10px] text-zinc-200">
                <span
                  className={cn(
                    "size-1.5 rounded-full",
                    running ? "bg-emerald-400" : "bg-zinc-500",
                  )}
                />
                {running ? "RUNNING" : "IDLE"}
              </span>
            </div>

            <div className="flex items-center gap-5">
              <div className="relative flex size-28 shrink-0 items-center justify-center">
                <svg className="size-28 -rotate-90" viewBox="0 0 120 120">
                  <circle
                    cx="60"
                    cy="60"
                    r={r}
                    fill="none"
                    stroke="rgba(255,255,255,0.08)"
                    strokeWidth="7"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r={r}
                    fill="none"
                    stroke="#e4d4b7"
                    strokeWidth="7"
                    strokeDasharray={circ}
                    strokeDashoffset={dashOffset}
                    strokeLinecap="round"
                    className="transition-all duration-700 ease-out"
                  />
                </svg>
                <div className="absolute flex flex-col items-center">
                  <span className="font-mono text-xl font-bold text-white tabular-nums">
                    {progress}%
                  </span>
                  <span className="font-mono text-[9px] text-[#e4d4b7]">CLOUD</span>
                </div>
              </div>

              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="text-sm font-semibold text-white">
                  {running ?? (mode === "playtime" ? `Playtime ${playtimeTarget}h` : `Variety ${varietyTarget} game`)}
                </div>
                <div className="font-mono text-xs text-[#e4d4b7] tabular-nums">
                  {currentDone.toLocaleString()} / {selectedVal.toLocaleString()}{" "}
                  {mode === "playtime" ? "giờ" : "game"}
                </div>
                <div className="text-[11px] text-zinc-400">
                  {running ? "Ước tính còn ~4 phút" : "Bấm kích hoạt để bắt đầu đồng bộ"}
                </div>
              </div>
            </div>

            <div className="space-y-1.5 rounded-xl border border-white/[0.06] bg-black/45 p-3 font-mono text-[11px]">
              <div className="text-[10px] text-zinc-500 uppercase">Sync Log</div>
              {logs.map((line, i) => (
                <div
                  key={line + i}
                  className={cn(
                    "truncate",
                    i === 0 ? "text-emerald-400" : "text-zinc-400",
                  )}
                >
                  {line}
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </>
  )
}

// ─────────────────────────────────────────────────────────────────────────
// 2. VIDEO STREAM — Cinema Stream Deck + 1-Click Command Dock
// ─────────────────────────────────────────────────────────────────────────

export function SuperUtilsStreamPage() {
  const [playing, setPlaying] = React.useState(true)
  const [loop, setLoop] = React.useState(true)
  const [prefix, setPrefix] = React.useState("n!")
  const [url, setUrl] = React.useState("")
  const [copiedCmd, setCopiedCmd] = React.useState<string | null>(null)
  const [queue, setQueue] = React.useState([
    "Lofi Hip Hop Radio — Beats to Relax/Study to",
    "Tokyo Midnight Rain Drive 4K 60fps",
    "VALORANT Champions Highlight Reel",
  ])

  const copyCommand = (cmd: string) => {
    navigator.clipboard?.writeText(cmd).catch(() => {})
    setCopiedCmd(cmd)
    toast.success(`Đã sao chép lệnh ${cmd}`)
    setTimeout(() => setCopiedCmd(null), 1300)
  }

  return (
    <>
      <SiteHeader title="Video Stream" />
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-4 md:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <span className="su-champagne-pill inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase">
              <Tv className="size-3" /> Cinema Stream Deck
            </span>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-white">Video Stream</h2>
            <p className="mt-1 text-sm text-zinc-400">
              Phát video HD trực tiếp vào kênh Voice Discord và quản lý hàng chờ ngay trên web.
            </p>
          </div>
          <Button
            variant={playing ? "outline" : "default"}
            onClick={() => {
              setPlaying((v) => !v)
              toast.success(`Video Stream: ${!playing ? "Đang phát" : "Đã tạm dừng"}`)
            }}
            className="h-9 rounded-xl text-xs font-semibold"
          >
            {playing ? "● Đang phát vào Voice" : "Bắt đầu phát Stream"}
          </Button>
        </div>

        <div className="grid items-start gap-5 lg:grid-cols-[1.35fr_1fr]">
          {/* Left: Cinema Stream Deck */}
          <Card className="overflow-hidden border-white/[0.08] bg-[#0d0e13]/90 p-0">
            {/* 16:9 Preview Stage */}
            <div className="relative aspect-video w-full overflow-hidden bg-black">
              <img
                src="/assets/pin-3.jpg"
                alt="Stream preview"
                className="size-full object-cover opacity-75"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/40" />
              <div className="absolute top-3.5 left-3.5 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/65 px-3 py-1 font-mono text-[10px] font-semibold text-white backdrop-blur-md">
                <span className={cn("size-1.5 rounded-full", playing ? "bg-rose-500" : "bg-zinc-500")} />
                {playing ? "LIVE · 1080p 60fps" : "PAUSED"}
              </div>

              {/* Floating Transport Bar */}
              <div className="absolute right-3.5 bottom-3.5 left-3.5 flex items-center justify-between gap-3 rounded-xl border border-white/12 bg-black/75 px-3.5 py-2.5 backdrop-blur-xl">
                <div className="min-w-0">
                  <div className="text-[10px] font-mono text-[#e4d4b7]">NOW PLAYING</div>
                  <div className="truncate text-xs font-semibold text-white">
                    {queue[0] ?? "Chưa có video trong hàng chờ"}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPlaying((v) => !v)}
                    className="flex size-8 cursor-pointer items-center justify-center rounded-lg bg-white text-black hover:bg-zinc-200"
                    title={playing ? "Tạm dừng" : "Phát"}
                  >
                    {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQueue((q) => (q.length > 1 ? [...q.slice(1), q[0]] : q))
                      toast.info("Đã chuyển video tiếp theo")
                    }}
                    className="flex size-8 cursor-pointer items-center justify-center rounded-lg border border-white/12 bg-white/[0.06] text-white hover:bg-white/[0.12]"
                    title="Skip"
                  >
                    <SkipForward className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLoop((v) => !v)}
                    className={cn(
                      "flex size-8 cursor-pointer items-center justify-center rounded-lg border transition-colors",
                      loop
                        ? "border-[#e4d4b7]/45 bg-[#e4d4b7]/15 text-[#e4d4b7]"
                        : "border-white/12 bg-white/[0.04] text-zinc-400",
                    )}
                    title="Lặp lại"
                  >
                    <Repeat className="size-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Quick Add + Queue */}
            <div className="space-y-4 p-5">
              <div className="flex gap-2">
                <input
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="Dán link YouTube, MP4 hoặc nhập từ khóa..."
                  className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/50 px-3.5 py-2 text-xs text-white outline-none transition-colors focus:border-[#e4d4b7]/50"
                />
                <Button
                  size="sm"
                  className="h-9 rounded-xl bg-white px-4 text-xs font-semibold text-black hover:bg-zinc-200"
                  onClick={() => {
                    if (!url.trim()) return
                    setQueue((q) => [...q, url.trim()])
                    setUrl("")
                    toast.success("Đã thêm vào hàng chờ Stream")
                  }}
                >
                  Thêm
                </Button>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-zinc-400">
                  <span>Hàng chờ phát ({queue.length})</span>
                </div>
                {queue.map((item, idx) => (
                  <div
                    key={item + idx}
                    className="group flex items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-black/40 px-3 py-2 text-xs transition-colors hover:border-white/15"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="font-mono text-[10px] text-[#e4d4b7]">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span className="truncate text-zinc-200">{item}</span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1 opacity-70 group-hover:opacity-100">
                      {idx > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setQueue((q) => [q[idx], ...q.filter((_, i) => i !== idx)])
                          }
                          className="rounded p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
                          title="Đẩy lên đầu"
                        >
                          <ArrowUp className="size-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setQueue((q) => q.filter((_, i) => i !== idx))}
                        className="rounded p-1 text-zinc-400 hover:bg-rose-500/15 hover:text-rose-400"
                        title="Xóa khỏi hàng chờ"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          {/* Right: Discord Command Dock */}
          <Card className="space-y-4 border-white/[0.08] bg-[#0d0e13]/90 p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">Discord Command Dock</h3>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-zinc-400">Prefix</span>
                <input
                  value={prefix}
                  onChange={(e) => setPrefix(e.target.value)}
                  className="w-14 rounded-lg border border-white/10 bg-black/50 px-2 py-1 text-center font-mono text-xs text-[#e4d4b7] outline-none focus:border-[#e4d4b7]/50"
                />
              </div>
            </div>

            <div className="space-y-2">
              {[
                { cmd: `${prefix}live <url>`, desc: "Phát video dạng Go Live 60fps" },
                { cmd: `${prefix}cam <url>`, desc: "Phát video qua nguồn Camera" },
                { cmd: `${prefix}queue`, desc: "Xem danh sách chờ hiện tại" },
                { cmd: `${prefix}skip`, desc: "Chuyển ngay sang video tiếp theo" },
                { cmd: `${prefix}disconnect`, desc: "Dừng phát và rời kênh Voice" },
              ].map((row) => (
                <button
                  key={row.cmd}
                  type="button"
                  onClick={() => copyCommand(row.cmd)}
                  className="group flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-black/45 px-3.5 py-2.5 text-left transition-all hover:border-[#e4d4b7]/35 hover:bg-white/[0.04]"
                >
                  <div className="min-w-0">
                    <div className="font-mono text-xs font-medium text-[#e4d4b7]">{row.cmd}</div>
                    <div className="mt-0.5 text-[11px] text-zinc-400">{row.desc}</div>
                  </div>
                  {copiedCmd === row.cmd ? (
                    <Check className="size-3.5 shrink-0 text-emerald-400" />
                  ) : (
                    <Copy className="size-3.5 shrink-0 text-zinc-500 group-hover:text-white" />
                  )}
                </button>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </>
  )
}

// ─────────────────────────────────────────────────────────────────────────
// 3. AUTO CHAT, AUTO REPLY & MULTI CHAT — Segmented Tabs + Safe Mode Gauge
// ─────────────────────────────────────────────────────────────────────────

export function SuperUtilsChatPage() {
  const [subTab, setSubTab] = React.useState<"chat" | "reply" | "multi">("chat")
  const [autoChat, setAutoChat] = React.useState(false)
  const [autoReply, setAutoReply] = React.useState(true)
  const [multiChat, setMultiChat] = React.useState(false)
  const [delay, setDelay] = React.useState(30)
  const [chatLines, setChatLines] = React.useState(
    "Chào cả nhà!\nĐang treo mây trên Meilys Cloud ☁️\nChúc mọi người buổi tối vui vẻ ✨",
  )
  const [replyText, setReplyText] = React.useState(
    "Mình đang AFK, sẽ phản hồi bạn ngay khi quay lại nhé!",
  )
  const [mentions, setMentions] = React.useState([
    { id: "1", who: "@kenji.dev · #general", msg: "tối nay vào voice không?", time: "5p trước" },
    { id: "2", who: "@minh.anh · #chill", msg: "cho mình xin preset RPC với", time: "22p trước" },
    { id: "3", who: "@linh.ui · #showcase", msg: "background nhìn sang quá bạn ơi", time: "41p trước" },
  ])

  const safeStatus =
    delay < 5
      ? { label: "Rủi ro Rate-Limit", color: "text-rose-400", bar: "bg-rose-400", pct: 22 }
      : delay < 15
        ? { label: "Mức trung bình", color: "text-amber-300", bar: "bg-amber-300", pct: 55 }
        : { label: "Safe Mode · An toàn", color: "text-emerald-400", bar: "bg-emerald-400", pct: 95 }

  return (
    <>
      <SiteHeader title="Auto Chat & Reply" />
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-4 md:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="su-champagne-pill inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase">
              <MessageSquare className="size-3" /> Automation Studio
            </span>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-white">
              Auto Chat, Auto Reply &amp; Multi Chat
            </h2>
          </div>

          <div className="inline-flex rounded-xl border border-white/10 bg-[#0d0e13] p-1">
            {[
              { id: "chat", label: "Auto Chat", Icon: MessageSquare },
              { id: "reply", label: "Auto Reply", Icon: Reply },
              { id: "multi", label: "Multi Chat", Icon: Users },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id as typeof subTab)}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all",
                  subTab === t.id
                    ? "bg-white text-black shadow-sm"
                    : "text-zinc-400 hover:text-white",
                )}
              >
                <t.Icon className="size-3.5" />
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {subTab === "reply" ? (
          <div key="tab-reply" className="su-tab-enter grid gap-5 lg:grid-cols-2">
            <Card className="space-y-4 border-white/[0.08] bg-[#0d0e13]/90 p-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold text-white">Phản hồi tự động khi Mention</h3>
                  <p className="text-xs text-zinc-400">Gửi tin nhắn tự động khi có người tag bạn.</p>
                </div>
                <Switch
                  checked={autoReply}
                  onCheckedChange={(v) => {
                    setAutoReply(Boolean(v))
                    toast.success(`Auto Reply: ${v ? "Đã bật" : "Đã tắt"}`)
                  }}
                  className="su-selfbot-switch data-[state=checked]:bg-white"
                />
              </div>
              <textarea
                rows={5}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-black/50 p-3.5 text-sm text-white outline-none focus:border-[#e4d4b7]/50"
              />
              <Button
                className="w-full rounded-xl bg-white text-xs font-semibold text-black hover:bg-zinc-200"
                onClick={() => toast.success("Đã lưu nội dung Auto Reply")}
              >
                Lưu cấu hình Auto Reply
              </Button>
            </Card>

            <Card className="space-y-3 border-white/[0.08] bg-[#0d0e13]/90 p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">
                  Mention Feed ({mentions.length})
                </h3>
                {mentions.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setMentions([])}
                    className="cursor-pointer text-xs text-zinc-400 hover:text-white"
                  >
                    Xóa tất cả
                  </button>
                )}
              </div>
              <div className="space-y-2">
                {mentions.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-white/[0.06] bg-black/45 p-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-zinc-400">
                        <span className="font-semibold text-[#e4d4b7]">{m.who}</span>
                        <span>· {m.time}</span>
                      </div>
                      <p className="mt-1 text-zinc-200">{m.msg}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMentions((prev) => prev.filter((x) => x.id !== m.id))}
                      className="rounded p-1 text-zinc-500 hover:bg-white/10 hover:text-white"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                ))}
                {mentions.length === 0 && (
                  <p className="py-8 text-center text-xs text-zinc-500">Chưa có mention mới.</p>
                )}
              </div>
            </Card>
          </div>
        ) : (
          <div key={`tab-${subTab}`} className="su-tab-enter grid gap-5 lg:grid-cols-[1.35fr_1fr]">
            <Card className="space-y-4 border-white/[0.08] bg-[#0d0e13]/90 p-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold text-white">
                    {subTab === "multi" ? "Multi Chat (Pool 20 Tokens)" : "Auto Chat theo chu kỳ"}
                  </h3>
                  <p className="text-xs text-zinc-400">
                    {subTab === "multi"
                      ? "Gửi tin nhắn luân phiên từ nhiều token vào cùng 1 kênh."
                      : "Tự động gửi tin nhắn theo thứ tự hoặc ngẫu nhiên."}
                  </p>
                </div>
                <Switch
                  checked={subTab === "multi" ? multiChat : autoChat}
                  onCheckedChange={(v) => {
                    if (subTab === "multi") setMultiChat(Boolean(v))
                    else setAutoChat(Boolean(v))
                    toast.success(`${subTab === "multi" ? "Multi Chat" : "Auto Chat"}: ${v ? "Đã bật" : "Đã tắt"}`)
                  }}
                  className="su-selfbot-switch data-[state=checked]:bg-white"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block space-y-1.5">
                  <span className="text-xs text-zinc-400">Server ID</span>
                  <input
                    defaultValue="1527391520968278177"
                    className="w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#e4d4b7]/50"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs text-zinc-400">Channel ID</span>
                  <input
                    defaultValue="1539615972208550038"
                    className="w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#e4d4b7]/50"
                  />
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs text-zinc-400">Nội dung tin nhắn (mỗi dòng 1 tin)</span>
                <textarea
                  rows={5}
                  value={chatLines}
                  onChange={(e) => setChatLines(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-black/50 p-3.5 text-sm text-white outline-none focus:border-[#e4d4b7]/50"
                />
              </label>

              <Button
                className="w-full rounded-xl bg-white text-xs font-semibold text-black hover:bg-zinc-200"
                onClick={() => toast.success("Đã lưu cấu hình Auto Chat")}
              >
                Lưu cấu hình
              </Button>
            </Card>

            {/* Right: Visual Safe Mode Gauge */}
            <Card className="space-y-4 border-white/[0.08] bg-[#0d0e13]/90 p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">Safe Mode &amp; Độ trễ</h3>
                <span className={cn("font-mono text-xs font-semibold", safeStatus.color)}>
                  {safeStatus.label}
                </span>
              </div>

              <div className="rounded-xl border border-white/[0.07] bg-black/45 p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-400">Delay giữa mỗi tin</span>
                  <span className="font-mono text-base font-bold text-white">{delay} giây</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={60}
                  value={delay}
                  onChange={(e) => setDelay(Number(e.target.value))}
                  className="mt-3 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/10 accent-[#e4d4b7]"
                />
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                  <div
                    className={cn("h-full rounded-full transition-all duration-300", safeStatus.bar)}
                    style={{ width: `${safeStatus.pct}%` }}
                  />
                </div>
              </div>

              {delay < 5 && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-200">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                  <span>
                    Cảnh báo: Gửi tin dưới 5 giây/lần dễ chạm giới hạn rate-limit của Discord. Nên đặt ≥ 15 giây.
                  </span>
                </div>
              )}
            </Card>
          </div>
        )}
      </div>
    </>
  )
}

// ─────────────────────────────────────────────────────────────────────────
// 4. PLACEHOLDER API — 68+ Variables with Search, Categories & Live Preview
// ─────────────────────────────────────────────────────────────────────────

export function SuperUtilsApiPage() {
  const [query, setQuery] = React.useState("")
  const [cat, setCat] = React.useState("all")
  const [copied, setCopied] = React.useState<string | null>(null)
  const [hovered, setHovered] = React.useState<{ token: string; label: string; preview: string }>({
    token: "{city} · {temp:c} · {time}",
    label: "Ví dụ ghép biến trong Rich Presence",
    preview: "Hồ Chí Minh · 29°C · " + resolveVariablesText("{time}"),
  })

  const totalVars = React.useMemo(
    () => VARIABLE_GROUPS.reduce((sum, g) => sum + g.items.length, 0),
    [],
  )

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    const base = cat === "all" ? VARIABLE_GROUPS : VARIABLE_GROUPS.filter((g) => g.id === cat)
    if (!q) return base
    return base
      .map((g) => ({
        ...g,
        items: g.items.filter(
          (i) => i.token.toLowerCase().includes(q) || i.label.toLowerCase().includes(q),
        ),
      }))
      .filter((g) => g.items.length > 0)
  }, [query, cat])

  return (
    <>
      <SiteHeader title="Placeholder API" />
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 p-4 md:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="su-champagne-pill inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase">
              <Code2 className="size-3" /> {totalVars} Dynamic Variables
            </span>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-white">
              Thư viện biến Placeholder &amp; Plan
            </h2>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-zinc-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm biến (plan, temp, voice, spotify...)"
              className="h-9 w-full rounded-xl border border-white/10 bg-[#0d0e13] pr-3 pl-9 text-xs text-white outline-none focus:border-[#e4d4b7]/50"
            />
          </div>
        </div>

        {/* Live Resolved Output Banner */}
        <Card className="su-champagne-card flex flex-wrap items-center justify-between gap-3 border bg-[#0d0e13]/95 px-4 py-3">
          <div className="min-w-0">
            <div className="font-mono text-[10px] text-zinc-500 uppercase">
              LIVE PREVIEW · {hovered.label}
            </div>
            <div className="mt-0.5 truncate font-mono text-xs text-[#e4d4b7]">
              {hovered.token}
            </div>
          </div>
          <div className="rounded-lg border border-white/10 bg-black/60 px-3 py-1.5 font-mono text-xs font-semibold text-emerald-400">
            → {hovered.preview}
          </div>
        </Card>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "all", label: `Tất cả (${totalVars})` },
            ...VARIABLE_GROUPS.map((g) => ({ id: g.id, label: g.label })),
          ].map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCat(c.id)}
              className={cn(
                "cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition-all",
                cat === c.id
                  ? "border-[#e4d4b7]/45 bg-[#e4d4b7]/15 text-[#e4d4b7]"
                  : "border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white",
              )}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="space-y-6">
          {filtered.map((group) => (
            <div key={group.id} className="space-y-2.5">
              <h3 className="font-mono text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                {group.label}
              </h3>
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {group.items.map((item) => {
                  const live = resolveVariablesText(item.token)
                  const displayPreview = live !== item.token ? live : item.example ?? "live"
                  const isCopied = copied === item.token
                  return (
                    <button
                      key={item.token}
                      type="button"
                      onMouseEnter={() =>
                        setHovered({
                          token: item.token,
                          label: item.label,
                          preview: displayPreview,
                        })
                      }
                      onClick={() => {
                        navigator.clipboard?.writeText(item.token).catch(() => {})
                        setCopied(item.token)
                        toast.success(`Đã sao chép ${item.token}`)
                        setTimeout(() => setCopied(null), 1300)
                      }}
                      className="group flex cursor-pointer flex-col items-start rounded-xl border border-white/[0.08] bg-[#0d0e13]/85 p-3.5 text-left transition-all hover:border-[#e4d4b7]/40 hover:bg-[#12141c]"
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <code className="su-champagne-chip truncate rounded-md px-2 py-0.5 text-xs">
                          {item.token}
                        </code>
                        <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] text-emerald-400">
                          {displayPreview}
                          {isCopied ? (
                            <Check className="size-3 text-emerald-400" />
                          ) : (
                            <Copy className="size-3 opacity-0 transition-opacity group-hover:opacity-100" />
                          )}
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-zinc-400">{item.label}</p>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
