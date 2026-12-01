import * as React from "react"
import { Link } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { Play, RefreshCw, Search, Sparkles, Square } from "lucide-react"
import { Switch } from "@/components/ui/switch"

import { SiteHeader } from "@/components/site-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { LoadingSpinner } from "@/components/loading-spinner"
import { ApiError, apiErrorToast } from "@/lib/api/client"
import { useAuth } from "@/lib/auth/context"
import { useScope } from "@/lib/scope/scope-context"
import {
    questApi,
    type QuestCard as QuestCardData,
    type QuestSettings,
} from "@/lib/api/quest"
import { QuestCard } from "@/components/quest/quest-card"
import { QuestSettingsBar } from "@/components/quest/quest-settings-bar"

type PageState =
    | { kind: "loading" }
    | { kind: "bot_offline" }
    | { kind: "error"; message: string }
    | { kind: "ready" }

export function AutoQuestPage() {
    const { t } = useTranslation()
    const { accounts, accessToken } = useAuth()
    const scope = useScope()
    const activeAccountId = scope.id

    const [state, setState] = React.useState<PageState>({ kind: "loading" })
    const [quests, setQuests] = React.useState<QuestCardData[]>([])
    const [busyId, setBusyId] = React.useState<string | null>(null)
    const [settings, setSettings] = React.useState<QuestSettings | null>(null)
    const [settingsBusy, setSettingsBusy] = React.useState(false)
    const [selectMode, setSelectMode] = React.useState(false)
    const [selectedIds, setSelectedIds] = React.useState<Set<string>>(
        () => new Set()
    )
    // Batch "Start selected" is a QUEUE, not a fire-all. Selecting more than the
    // concurrency cap enqueues the extras; the drain effect below starts up to
    // `cap` at a time and pulls the next queued quest whenever a slot frees
    // (a running quest completes). `inflightRef` counts starts whose request is
    // in flight so we never overshoot the cap between click and server reply.
    const [queuedIds, setQueuedIds] = React.useState<Set<string>>(
        () => new Set()
    )
    const [drainTick, setDrainTick] = React.useState(0)
    const inflightRef = React.useRef<Set<string>>(new Set())
    // Quests finished this session. Kept out of the list even after a refetch,
    // since the worker's cached /quests/@me can still report them as incomplete.
    const [completedIds, setCompletedIds] = React.useState<Set<string>>(
        () => new Set()
    )
    const [filterTab, setFilterTab] = React.useState<"all" | "running" | "orbs">("all")
    const [searchQuery, setSearchQuery] = React.useState("")

    // Orb rewards are boosted for accounts with Discord Nitro (premium_type 2),
    // so the premium orb count applies to the *selfbot account*, not the
    // meilys subscription.
    const activeAccount = React.useMemo(
        () => accounts.find((a) => a.id === activeAccountId) ?? null,
        [accounts, activeAccountId]
    )
    const hasNitro = activeAccount?.premium_type === 2

    const loadQuests = React.useCallback(
        async (showSpinner: boolean) => {
            if (activeAccountId == null) return
            const token = accessToken()
            if (!token) return
            if (showSpinner) setState({ kind: "loading" })
            try {
                const data = await questApi.list(token, activeAccountId)
                setQuests(data.quests)
                setState({ kind: "ready" })
            } catch (e) {
                if (e instanceof ApiError && e.code === "bot_offline") {
                    setState({ kind: "bot_offline" })
                } else {
                    setState({
                        kind: "error",
                        message: e instanceof Error ? e.message : String(e),
                    })
                }
            }
        },
        [activeAccountId, accessToken]
    )

    // Quest settings are a pure DB read (no bot required), so they load
    // independently of the quest list — the settings bar renders even when the
    // bot is offline.
    const loadSettings = React.useCallback(async () => {
        if (activeAccountId == null) return
        const token = accessToken()
        if (!token) return
        try {
            setSettings(await questApi.getSettings(token, activeAccountId))
        } catch {
            /* swallow — the bar just stays in its default disabled state */
        }
    }, [activeAccountId, accessToken])

    // Load once when the page mounts / active account changes. Discord's
    // /quests/@me is heavily rate-limited, so we do NOT poll — start/stop
    // refresh the list on demand instead.
    React.useEffect(() => {
        void loadQuests(true)
        void loadSettings()
    }, [loadQuests, loadSettings])

    const onStart = React.useCallback(
        async (questId: string) => {
            if (activeAccountId == null) return
            const token = accessToken()
            if (!token) return
            setBusyId(questId)
            try {
                // The start response is the now-active card (enrolled synchronously
                // worker-side), so we splice it straight into the list and let the card
                // show its progress bar immediately — no slow /quests/@me refetch.
                const card = await questApi.start(
                    token,
                    activeAccountId,
                    questId
                )
                setQuests((prev) =>
                    prev.map((q) =>
                        q.id === card.id ? { ...q, ...card, active: true } : q
                    )
                )
            } catch (e) {
                if (e instanceof ApiError && e.code === "bot_offline") {
                    setState({ kind: "bot_offline" })
                } else {
                    apiErrorToast(e)
                }
            } finally {
                setBusyId(null)
            }
        },
        [activeAccountId, accessToken, loadQuests]
    )

    const patchSettings = React.useCallback(
        async (patch: Parameters<typeof questApi.patchSettings>[2]) => {
            if (activeAccountId == null) return
            const token = accessToken()
            if (!token) return
            const prev = settings
            // Optimistic: reflect the change immediately, roll back on error.
            setSettings((s) => (s ? { ...s, ...patch } : s))
            setSettingsBusy(true)
            try {
                const next = await questApi.patchSettings(
                    token,
                    activeAccountId,
                    patch
                )
                setSettings(next)
            } catch (e) {
                setSettings(prev)
                apiErrorToast(e)
            } finally {
                setSettingsBusy(false)
            }
        },
        [activeAccountId, accessToken, settings]
    )

    const toggleSelect = React.useCallback((questId: string) => {
        setSelectedIds((prev) => {
            const next = new Set(prev)
            if (next.has(questId)) next.delete(questId)
            else next.add(questId)
            return next
        })
    }, [])

    const toggleSelectMode = React.useCallback(() => {
        setSelectMode((m) => !m)
        setSelectedIds(new Set())
    }, [])

    // Start a single quest, splicing the returned active card into the list.
    // Returns true on success. `quest_limit_reached` means the account is
    // already at its cap — the caller keeps the id queued and retries when a
    // slot frees. Any other error drops the id (surfaced as a toast).
    const startOne = React.useCallback(
        async (questId: string): Promise<boolean> => {
            if (activeAccountId == null) return false
            const token = accessToken()
            if (!token) return false
            try {
                const card = await questApi.start(
                    token,
                    activeAccountId,
                    questId
                )
                setQuests((prev) =>
                    prev.map((q) =>
                        q.id === card.id ? { ...q, ...card, active: true } : q
                    )
                )
                return true
            } catch (e) {
                if (
                    e instanceof ApiError &&
                    e.code === "quest_limit_reached"
                ) {
                    // Expected under contention: stay queued, retry on next drain.
                    return false
                }
                if (e instanceof ApiError && e.code === "bot_offline") {
                    setState({ kind: "bot_offline" })
                } else {
                    apiErrorToast(e)
                }
                // Non-retryable — drop from the queue so it doesn't spin forever.
                setQueuedIds((prev) => {
                    if (!prev.has(questId)) return prev
                    const next = new Set(prev)
                    next.delete(questId)
                    return next
                })
                return false
            }
        },
        [activeAccountId, accessToken]
    )

    // Enqueue every selected quest. The drain effect starts them respecting the
    // concurrency cap; extras wait in the queue and start as running quests
    // finish — a real queue, not a fire-all that rejects the overflow.
    const onStartSelected = React.useCallback(() => {
        const ids = Array.from(selectedIds)
        if (ids.length === 0) return
        setQueuedIds((prev) => {
            const next = new Set(prev)
            for (const id of ids) next.add(id)
            return next
        })
        setSelectMode(false)
        setSelectedIds(new Set())
    }, [selectedIds])

    // Toast is fired exactly once per quest id, guarded by a ref. The ref (not
    // `completedIds`) is the guard because the toast is a side effect: React
    // double-invokes state updaters under StrictMode, so a `toast()` inside
    // `setCompletedIds` would fire twice.
    const toastedIds = React.useRef<Set<string>>(new Set())

    // When a card's live countdown hits the target, mark it completed and toast.
    // We do NOT refetch: the worker's cached /quests/@me may still show it as
    // in-progress, which would make it reappear. It stays filtered out this
    // session; a fresh page load (cache expired) reflects the true state.
    const onComplete = React.useCallback(
        (quest: QuestCardData) => {
            if (!toastedIds.current.has(quest.id)) {
                toastedIds.current.add(quest.id)
                toast.success(
                    t("autoQuest.toast.completed", { name: quest.name }),
                    {
                        classNames: { title: "!text-foreground" },
                    }
                )
            }
            setCompletedIds((prev) => {
                if (prev.has(quest.id)) return prev
                const next = new Set(prev)
                next.add(quest.id)
                return next
            })
            // A slot just freed — poke the drainer to pull the next queued quest.
            setDrainTick((n) => n + 1)
        },
        [t]
    )

    const available = React.useMemo(
        () =>
            quests.filter(
                (q) =>
                    q.supported &&
                    !q.expired &&
                    !q.completed &&
                    !q.claimed &&
                    !completedIds.has(q.id)
            ),
        [quests, completedIds]
    )

    // How many quests are running right now (concurrency cap applies here).
    const activeCount = React.useMemo(
        () => available.filter((q) => q.active).length,
        [available]
    )

    const cap = settings?.concurrency ?? 1

    // Queue drainer: whenever a slot is free (running + in-flight < cap) and the
    // queue is non-empty, start the next queued quest. Re-runs on completion
    // (drainTick), on queue changes, and when the cap/list changes.
    React.useEffect(() => {
        if (queuedIds.size === 0) return
        const free = cap - activeCount - inflightRef.current.size
        if (free <= 0) return
        // Only queue ids that are still startable (present & idle in the list).
        const startable = Array.from(queuedIds).filter((id) =>
            available.some((q) => q.id === id && !q.active)
        )
        for (const id of startable.slice(0, free)) {
            if (inflightRef.current.has(id)) continue
            inflightRef.current.add(id)
            void startOne(id).then((ok) => {
                inflightRef.current.delete(id)
                if (ok) {
                    // Started — drop from the queue and poke in case there's more
                    // room for the next queued quest.
                    setQueuedIds((prev) => {
                        if (!prev.has(id)) return prev
                        const next = new Set(prev)
                        next.delete(id)
                        return next
                    })
                    setDrainTick((n) => n + 1)
                }
                // A retryable failure (server already at cap — it may count
                // quests we don't see) deliberately does NOT re-poke; the id
                // stays queued and retries on the next real completion. This
                // avoids a tight retry loop when our local count under-counts.
            })
        }
    }, [queuedIds, cap, activeCount, available, drainTick, startOne])

    // Prune queued ids that vanished from the available list (completed/expired
    // elsewhere) so the "queued" count and badges stay honest.
    React.useEffect(() => {
        setQueuedIds((prev) => {
            if (prev.size === 0) return prev
            let changed = false
            const next = new Set(prev)
            for (const id of prev) {
                if (!available.some((q) => q.id === id) && !inflightRef.current.has(id)) {
                    next.delete(id)
                    changed = true
                }
            }
            return changed ? next : prev
        })
    }, [available])

    const queuedCount = queuedIds.size

    // Start buttons lock once the running count hits the cap (all slots busy).
    const atCapacity = activeCount >= cap

    const idleAvailable = React.useMemo(
        () => available.filter((q) => !q.active && !queuedIds.has(q.id)),
        [available, queuedIds]
    )

    const totalOrbsAvailable = React.useMemo(
        () =>
            available.reduce((sum, q) => {
                const v = hasNitro ? (q.premium_orb_quantity ?? q.orb_quantity) : q.orb_quantity
                return sum + (typeof v === "number" && v > 0 ? v : 0)
            }, 0),
        [available, hasNitro]
    )

    const filteredQuests = React.useMemo(() => {
        const qLower = searchQuery.trim().toLowerCase()
        return available.filter((q) => {
            if (filterTab === "running" && !q.active) return false
            if (filterTab === "orbs") {
                const v = hasNitro ? (q.premium_orb_quantity ?? q.orb_quantity) : q.orb_quantity
                if (!(typeof v === "number" && v > 0)) return false
            }
            if (qLower) {
                const hay = `${q.name} ${q.publisher ?? ""}`.toLowerCase()
                if (!hay.includes(qLower)) return false
            }
            return true
        })
    }, [available, filterTab, searchQuery, hasNitro])

    const onStartAll = React.useCallback(() => {
        const ids = idleAvailable.map((q) => q.id)
        if (ids.length === 0) return
        setQueuedIds((prev) => {
            const next = new Set(prev)
            for (const id of ids) next.add(id)
            return next
        })
        toast.success(`Đã xếp ${ids.length} quest vào hàng đợi tự động`)
    }, [idleAvailable])

    const onStop = React.useCallback(
        async (questId: string) => {
            if (activeAccountId == null) return
            const token = accessToken()
            if (!token) return
            setBusyId(questId)
            try {
                await questApi.stop(token, activeAccountId, questId)
                setQuests((prev) =>
                    prev.map((q) => (q.id === questId ? { ...q, active: false } : q))
                )
                toast.info("Đã dừng Quest")
            } catch (e) {
                apiErrorToast(e)
            } finally {
                setBusyId(null)
            }
        },
        [activeAccountId, accessToken]
    )

    const [featuredId, setFeaturedId] = React.useState<string | null>(null)

    const featuredQuest = React.useMemo(
        () =>
            filteredQuests.find((q) => q.id === featuredId) ??
            filteredQuests.find((q) => q.active) ??
            filteredQuests[0] ??
            null,
        [filteredQuests, featuredId]
    )

    const galleryQuests = React.useMemo(
        () =>
            featuredQuest
                ? filteredQuests.filter((q) => q.id !== featuredQuest.id)
                : filteredQuests,
        [filteredQuests, featuredQuest]
    )

    const formatMMSS = (sec: number) => {
        const s = Math.max(0, Math.floor(sec))
        return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`
    }

    return (
        <>
            <SiteHeader title={t("autoQuest.title")} />
            <div className="flex min-w-0 flex-1 flex-col">
                <div className="@container/main mx-auto flex w-full max-w-6xl min-w-0 flex-1 flex-col gap-5 px-4 py-5 pb-12 md:px-6">
                    {/* 1. Minimal Borderless Top HUD Strip */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] pb-4">
                        <div className="flex flex-wrap items-center gap-2.5">
                            <h1 className="text-2xl font-bold tracking-tight text-white">
                                {t("autoQuest.title")}
                            </h1>
                            {state.kind === "ready" && (
                                <span className="su-champagne-pill rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums">
                                    +{totalOrbsAvailable.toLocaleString()} Orbs
                                </span>
                            )}
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                            {settings && (
                                <>
                                    <label className="flex cursor-pointer items-center gap-2 text-xs text-zinc-300">
                                        <span>Auto 24h</span>
                                        <Switch
                                            checked={settings.autocheck_enabled}
                                            disabled={settingsBusy}
                                            onCheckedChange={(v) =>
                                                void patchSettings({ autocheck_enabled: Boolean(v) })
                                            }
                                            className="su-selfbot-switch data-[state=checked]:bg-white"
                                        />
                                    </label>
                                    <div className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-xs text-zinc-400">
                                        <span>Song song</span>
                                        <button
                                            type="button"
                                            disabled={settingsBusy}
                                            onClick={() =>
                                                void patchSettings({
                                                    concurrency:
                                                        settings.concurrency >= settings.max_concurrency
                                                            ? 1
                                                            : settings.concurrency + 1,
                                                })
                                            }
                                            className="cursor-pointer font-mono font-semibold text-[#e4d4b7] hover:text-white"
                                            title="Bấm để đổi số Quest chạy song song"
                                        >
                                            {settings.concurrency}/{settings.max_concurrency}
                                        </button>
                                    </div>
                                </>
                            )}

                            {idleAvailable.length > 0 && (
                                <Button
                                    type="button"
                                    size="sm"
                                    onClick={onStartAll}
                                    className="h-8 rounded-full bg-white px-3.5 text-xs font-semibold text-black hover:bg-zinc-200"
                                >
                                    <Sparkles className="mr-1.5 size-3.5" />
                                    Chạy tất cả ({idleAvailable.length})
                                </Button>
                            )}

                            {/* Meilys runs every available quest in one pass; the list fills in after a run. */}
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={async () => {
                                    await onStart("all")
                                    void loadQuests(true)
                                }}
                                disabled={busyId !== null}
                                className="h-8 rounded-full border-white/12 bg-white/[0.03] px-3 text-xs"
                            >
                                <Play className="mr-1.5 size-3.5" />
                                Chạy ngay
                            </Button>

                            <Button
                                type="button"
                                size="icon"
                                variant="outline"
                                onClick={() => void loadQuests(true)}
                                disabled={state.kind === "loading"}
                                title="Làm mới danh sách"
                                className="size-8 rounded-full border-white/12 bg-white/[0.03]"
                            >
                                <RefreshCw className={`size-3.5 ${state.kind === "loading" ? "animate-spin" : ""}`} />
                            </Button>
                        </div>
                    </div>

                    {state.kind === "loading" ? (
                        <div className="flex justify-center py-16">
                            <LoadingSpinner size={48} />
                        </div>
                    ) : state.kind === "bot_offline" ? (
                        <BotOfflineNotice href={`/account/${activeAccountId}/overview`} />
                    ) : state.kind === "error" ? (
                        <div className="rounded-2xl border border-destructive/40 bg-destructive/10 p-6 text-center text-sm text-destructive">
                            {state.message}
                        </div>
                    ) : filteredQuests.length === 0 ? (
                        <div className="rounded-2xl border border-white/10 bg-[#0d0e13]/75 p-10 text-center text-sm text-muted-foreground">
                            {available.length === 0
                                ? t("autoQuest.empty")
                                : "Không tìm thấy Quest phù hợp với bộ lọc hiện tại."}
                        </div>
                    ) : (
                        <>
                            {/* 2. Active Cinema Stage (62% Full-Bleed Video/Artwork | 38% 3-Tier Telemetry with SVG Ring) */}
                            {featuredQuest && (() => {
                                const q = featuredQuest
                                const pct = q.seconds_needed > 0
                                    ? Math.min(100, Math.round((q.seconds_done / q.seconds_needed) * 100))
                                    : 0
                                const remaining = Math.max(0, q.seconds_needed - q.seconds_done)
                                const orbReward = hasNitro
                                    ? (q.premium_orb_quantity ?? q.orb_quantity)
                                    : q.orb_quantity
                                const poster = q.hero_url || q.tile_url || "/assets/pin-1.jpg"
                                const ringR = 34
                                const ringCirc = 2 * Math.PI * ringR
                                const ringOffset = ringCirc * (1 - pct / 100)
                                return (
                                    <div
                                        key={q.id}
                                        data-slot="card"
                                        className="su-tab-enter grid overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0d0e13]/92 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_24px_60px_rgba(0,0,0,0.6)] lg:grid-cols-[1.6fr_1fr]"
                                    >
                                        {/* Left 62%: Full-bleed Quest Video or Artwork */}
                                        <div className="relative aspect-video w-full overflow-hidden bg-black lg:aspect-auto lg:min-h-[290px]">
                                            {q.video_url ? (
                                                <video
                                                    src={q.video_url}
                                                    poster={poster}
                                                    autoPlay
                                                    muted
                                                    loop
                                                    playsInline
                                                    className="size-full object-cover"
                                                />
                                            ) : (
                                                <img
                                                    src={poster}
                                                    alt={q.name}
                                                    className="size-full object-cover transition-transform duration-700 hover:scale-[1.03]"
                                                />
                                            )}
                                            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-black/35" />

                                            <div className="absolute top-3.5 left-3.5 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/65 px-3 py-1 font-mono text-[10.5px] font-semibold text-white backdrop-blur-md">
                                                <span
                                                    className={`size-1.5 rounded-full ${
                                                        q.active ? "bg-emerald-400" : "bg-zinc-400"
                                                    }`}
                                                />
                                                {q.active ? "ĐANG CHẠY" : "SẴN SÀNG"}
                                            </div>

                                            {q.expires_at && (
                                                <div className="absolute top-3.5 right-3.5 rounded-full border border-white/12 bg-black/65 px-2.5 py-1 font-mono text-[10.5px] text-zinc-300 backdrop-blur-md">
                                                    Kết thúc {new Date(q.expires_at).toLocaleDateString("vi-VN")}
                                                </div>
                                            )}

                                            <div className="absolute inset-x-4 bottom-4">
                                                <div className="font-mono text-[10.5px] tracking-wider text-zinc-300/80 uppercase">
                                                    {q.publisher ?? "Discord Quest"}
                                                </div>
                                                <h2 className="mt-0.5 text-xl font-bold tracking-tight text-white sm:text-2xl">
                                                    {q.name}
                                                </h2>
                                            </div>
                                        </div>

                                        {/* Right 38%: 3-Tier Telemetry Panel */}
                                        <div className="flex flex-col justify-between gap-5 border-t border-white/[0.07] p-5 sm:p-6 lg:border-t-0 lg:border-l">
                                            {/* Tier 1: Reward Card */}
                                            <div className="su-champagne-card flex items-center justify-between rounded-xl border bg-black/45 px-4 py-3">
                                                <div>
                                                    <div className="font-mono text-[10px] text-zinc-400 uppercase">
                                                        Phần thưởng Quest
                                                    </div>
                                                    <div className="mt-0.5 font-mono text-sm font-bold text-[#e4d4b7]">
                                                        {orbReward
                                                            ? `+${orbReward.toLocaleString()} Discord Orbs`
                                                            : "Avatar Decoration"}
                                                    </div>
                                                </div>
                                                <span className="rounded-full bg-[#e4d4b7]/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#e4d4b7]">
                                                    AUTO-CLAIM
                                                </span>
                                            </div>

                                            {/* Tier 2: SVG Circular Progress Ring + Countdown */}
                                            <div className="flex items-center gap-4">
                                                <div className="relative flex size-20 shrink-0 items-center justify-center">
                                                    <svg className="size-20 -rotate-90" viewBox="0 0 80 80">
                                                        <circle
                                                            cx="40"
                                                            cy="40"
                                                            r={ringR}
                                                            fill="none"
                                                            stroke="rgba(255,255,255,0.08)"
                                                            strokeWidth="5"
                                                        />
                                                        <circle
                                                            cx="40"
                                                            cy="40"
                                                            r={ringR}
                                                            fill="none"
                                                            stroke="#e4d4b7"
                                                            strokeWidth="5"
                                                            strokeDasharray={ringCirc}
                                                            strokeDashoffset={ringOffset}
                                                            strokeLinecap="round"
                                                            className="transition-all duration-700 ease-out"
                                                        />
                                                    </svg>
                                                    <span className="absolute font-mono text-sm font-bold text-white tabular-nums">
                                                        {pct}%
                                                    </span>
                                                </div>

                                                <div className="min-w-0 flex-1 space-y-1">
                                                    <div className="font-mono text-sm font-semibold text-white tabular-nums">
                                                        Còn {formatMMSS(remaining)}
                                                    </div>
                                                    <div className="text-xs text-zinc-400">
                                                        {q.active ? "Cloud Worker đang tự chạy" : "Bấm Bắt đầu để đưa lên Cloud"}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Tier 3: Action Button + Quest Switcher Dots */}
                                            <div className="space-y-3">
                                                {q.active ? (
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        disabled={busyId === q.id}
                                                        onClick={() => void onStop(q.id)}
                                                        className="h-10 w-full rounded-xl border-white/15 bg-white/[0.04] text-xs font-semibold text-white hover:bg-white/[0.1]"
                                                    >
                                                        <Square className="mr-1.5 size-3.5" /> Dừng Quest
                                                    </Button>
                                                ) : (
                                                    <Button
                                                        type="button"
                                                        disabled={busyId === q.id}
                                                        onClick={() => void onStart(q.id)}
                                                        className="h-10 w-full rounded-xl bg-white text-xs font-semibold text-black hover:bg-zinc-200"
                                                    >
                                                        <Play className="mr-1.5 size-3.5" /> Bắt đầu Quest
                                                    </Button>
                                                )}

                                                {filteredQuests.length > 1 && (
                                                    <div className="flex items-center justify-center gap-1.5">
                                                        {filteredQuests.map((item) => (
                                                            <button
                                                                key={item.id}
                                                                type="button"
                                                                onClick={() => setFeaturedId(item.id)}
                                                                title={item.name}
                                                                className={`h-1.5 cursor-pointer rounded-full transition-all ${
                                                                    item.id === q.id
                                                                        ? "w-5 bg-[#e4d4b7]"
                                                                        : "w-1.5 bg-white/20 hover:bg-white/45"
                                                                }`}
                                                            />
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )
                            })()}

                            {/* 3. Filter Row + Available Quests Media Gallery */}
                            {state.kind === "ready" && available.length > 0 && (
                                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        {[
                                            { id: "all", label: `Tất cả (${available.length})` },
                                            { id: "running", label: `Đang chạy (${activeCount})` },
                                            { id: "orbs", label: "Nhận Orbs" },
                                        ].map((tab) => (
                                            <button
                                                key={tab.id}
                                                type="button"
                                                onClick={() => setFilterTab(tab.id as typeof filterTab)}
                                                className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all ${
                                                    filterTab === tab.id
                                                        ? "border-white/30 bg-white text-black"
                                                        : "border-white/10 bg-white/[0.03] text-neutral-300 hover:bg-white/[0.08] hover:text-white"
                                                }`}
                                            >
                                                {tab.label}
                                            </button>
                                        ))}
                                    </div>
                                    <div className="relative w-full sm:w-64">
                                        <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-neutral-400" />
                                        <Input
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            placeholder="Tìm tên quest hoặc game..."
                                            className="h-9 rounded-xl border-white/10 bg-[#0d0e13] pl-8 text-xs"
                                        />
                                    </div>
                                </div>
                            )}

                            {galleryQuests.length > 0 && (
                                <div key={`gallery-${filterTab}`} className="su-tab-enter grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                                    {galleryQuests.map((q) => (
                                        <div
                                            key={q.id}
                                            onClick={() => setFeaturedId(q.id)}
                                            className="cursor-pointer"
                                            title="Bấm để đưa lên Sân khấu Cinema phía trên"
                                        >
                                            <QuestCard
                                                quest={q}
                                                hasNitro={hasNitro}
                                                busy={busyId === q.id}
                                                locked={atCapacity && !q.active}
                                                queued={queuedIds.has(q.id) && !q.active}
                                                onStart={onStart}
                                                onComplete={onComplete}
                                                selectMode={selectMode}
                                                selected={selectedIds.has(q.id)}
                                                onToggleSelect={toggleSelect}
                                            />
                                        </div>
                                    ))}
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>
        </>
    )
}

function BotOfflineNotice({ href }: { href: string }) {
    const { t } = useTranslation()
    return (
        <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-10 text-center">
            <div className="mx-auto flex max-w-md flex-col items-center gap-3">
                <div className="text-lg font-semibold">
                    {t("autoQuest.botOffline.title")}
                </div>
                <p className="text-sm text-muted-foreground">
                    {t("autoQuest.botOffline.body")}
                </p>
                <Button asChild>
                    <Link to={href}>{t("autoQuest.botOffline.cta")}</Link>
                </Button>
            </div>
        </div>
    )
}

export default AutoQuestPage
