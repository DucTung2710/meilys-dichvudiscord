import * as React from "react"
import { Link, useSearchParams } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"

import { SiteHeader } from "@/components/site-header"
import { Button } from "@/components/ui/button"
import { LoadingSpinner } from "@/components/loading-spinner"
import { ApiError, apiErrorToast } from "@/lib/api/client"
import type { VoiceJoinStatus } from "@/lib/api/group"
import { useAuth } from "@/lib/auth/context"
import {
    planCanCamera,
    planCanLive,
    planCanToggleDeafen,
    planVoiceSimultaneous,
} from "@/lib/pricing/data"
import {
    type VoiceChannel,
    type VoiceGuild,
    type VoiceSnapshot,
} from "@/lib/api/voice"
import { voiceSourceForScope, type VoiceSource } from "@/lib/voice-source"
import { useScope } from "@/lib/scope/scope-context"
import {
    VOICE_CAMERA,
    VOICE_CONNECT,
    VOICE_DEAFEN,
    VOICE_LIVE,
    VOICE_MUTE,
    hasFlag,
    setFlag,
} from "@/lib/voice/flags"
import {
    bumpRecentGuild,
    getRecentGuilds,
    type RecentEntry,
} from "@/lib/voice/recent-guilds"

import {
    ServerSelectorCompact,
    ServerSelectorFull,
} from "@/components/voice/server-selector"
import { VoiceChannelView } from "@/components/voice/voice-channel-view"
import { ChannelPicker } from "@/components/voice/channel-picker"
import { ActionBar } from "@/components/voice/action-bar"
import { SwitchChannelDialog } from "@/components/voice/switch-channel-dialog"
import { CampLimitDialog } from "@/components/voice/camp-limit-dialog"

type PageState =
    | { kind: "loading" }
    | { kind: "bot_offline" }
    | { kind: "error"; message: string }
    | { kind: "ready" }

export function VoiceCampingPage({
    source,
    header,
    offlineNotice,
}: {
    /** Where voice is read/written. Defaults to the current URL scope. */
    source?: VoiceSource
    /** Optional custom header. When omitted the standard `SiteHeader` is used. */
    header?: React.ReactNode
    /** Optional replacement for the bot-offline notice (group pages point at
     *  the group overview, not the account overview). */
    offlineNotice?: React.ReactNode
} = {}) {
    const { t } = useTranslation()
    const { user, accessToken } = useAuth()
    const scope = useScope()
    const src = React.useMemo<VoiceSource>(
        () => source ?? voiceSourceForScope(scope),
        [source, scope],
    )
    const recentKey = src.recentKey

    // Deep-link: the dashboard "recent voice" quick actions link here with
    // `?guild=<id>` to jump straight into that server once guilds load.
    const [searchParams, setSearchParams] = useSearchParams()
    const requestedGuild = searchParams.get("guild")

    const [state, setState] = React.useState<PageState>({ kind: "loading" })
    const [guilds, setGuilds] = React.useState<VoiceGuild[]>([])
    const [activeGuildId, setActiveGuildId] = React.useState<string | null>(
        null
    )
    const [channels, setChannels] = React.useState<VoiceChannel[] | null>(null)
    const [channelsLoading, setChannelsLoading] = React.useState(false)
    const [snapshot, setSnapshot] = React.useState<VoiceSnapshot | null>(null)
    // Desired mute/deafen state chosen BEFORE joining a voice channel (like
    // Discord's bottom-left mute/deafen). Applied on connect. Default: a camping
    // account joins muted + deafened (not listening).
    const [presetFlags, setPresetFlags] = React.useState<number>(
        () => VOICE_MUTE | VOICE_DEAFEN
    )
    const [busy, setBusy] = React.useState(false)
    // Per-member join progress (group WS only), keyed by discord_id.
    const [joinProgress, setJoinProgress] = React.useState<
        Record<string, VoiceJoinStatus>
    >({})
    const [pendingChannel, setPendingChannel] = React.useState<string | null>(
        null
    )
    // A join rejected with `camp_limit_reached`, held so the user can free a
    // camped server in the dialog and we retry it.
    const [pendingLimitJoin, setPendingLimitJoin] = React.useState<{
        guildId: string
        channelId: string
        flags: number
    } | null>(null)
    const [recentGuilds, setRecentGuilds] = React.useState<
        Record<string, RecentEntry>
    >(() => getRecentGuilds(recentKey))

    const activeGuild = React.useMemo(
        () => guilds.find((g) => g.id === activeGuildId) ?? null,
        [guilds, activeGuildId]
    )
    const canCamera = planCanCamera(user?.plan ?? "free")
    const canLive = planCanLive(user?.plan ?? "free")
    const canToggleDeafen = planCanToggleDeafen(user?.plan ?? "free")
    const connected = Boolean(
        snapshot &&
        snapshot.channel_id &&
        hasFlag(snapshot.flags, VOICE_CONNECT)
    )

    const currentChannelName = React.useMemo(() => {
        if (!snapshot?.channel_id) return null
        const found = channels?.find((c) => c.id === snapshot.channel_id)
        return snapshot.channel_name ?? found?.name ?? null
    }, [snapshot, channels])

    const loadGuilds = React.useCallback(async () => {
        if (!src) return
        const token = accessToken()
        if (!token) return
        setState({ kind: "loading" })
        try {
            const list = await src.guilds(token)
            setGuilds(list)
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
    }, [src, accessToken])

    const loadChannels = React.useCallback(async () => {
        if (!src || !activeGuildId) return
        const token = accessToken()
        if (!token) return
        setChannelsLoading(true)
        try {
            const list = await src.channels(token, activeGuildId)
            setChannels(list)
        } catch (e) {
            apiErrorToast(e)
        } finally {
            setChannelsLoading(false)
        }
    }, [src, activeGuildId, accessToken])

    const loadSnapshot = React.useCallback(async () => {
        if (!src || !activeGuildId) return
        const token = accessToken()
        if (!token) return
        try {
            const s = await src.snapshot(token, activeGuildId)
            setSnapshot(s)
        } catch (e) {
            if (e instanceof ApiError && e.code === "bot_offline") {
                setState({ kind: "bot_offline" })
            }
        }
    }, [src, activeGuildId, accessToken])

    const showPicked = activeGuildId !== null

    React.useEffect(() => {
        void loadGuilds()
        setActiveGuildId(null)
        setChannels(null)
        setSnapshot(null)
        setRecentGuilds(getRecentGuilds(recentKey))
    }, [loadGuilds, recentKey])

    // Only poll the snapshot while actually in voice — an idle guild has nothing
    // to refresh. Refresh every 30s to avoid hammering the worker.
    React.useEffect(() => {
        if (!showPicked || state.kind !== "ready" || !connected) return
        const id = window.setInterval(() => {
            void loadSnapshot()
        }, 30000)
        return () => window.clearInterval(id)
    }, [showPicked, state.kind, connected, loadSnapshot])

    // After a target is applied, reflect the guild's in_voice + bump the recent
    // list. `connecting` is the requested CONNECT bit.
    const afterApply = React.useCallback(
        (guildId: string, connecting: boolean) => {
            setGuilds((prev) =>
                prev.map((g) =>
                    g.id === guildId ? { ...g, in_voice: connecting } : g
                )
            )
            if (connecting && recentKey !== null) {
                bumpRecentGuild(recentKey, guildId)
                setRecentGuilds(getRecentGuilds(recentKey))
            }
        },
        [recentKey]
    )

    const applyState = React.useCallback(
        async (
            nextChannelId: string | null,
            nextFlags: number,
            // Target guild override. Defaults to the picked guild; the
            // camp-limit dialog passes an explicit id to disconnect a DIFFERENT
            // camped server than the one currently open.
            targetGuildId?: string,
        ) => {
            const guildId = targetGuildId ?? activeGuildId
            if (!src || !guildId) return
            const token = accessToken()
            if (!token) return
            const connecting = hasFlag(nextFlags, VOICE_CONNECT)
            const body = {
                guild_id: guildId,
                channel_id: nextChannelId,
                flags: nextFlags,
            }

            // Group: stream per-member progress over the WS (many tokens would
            // time out one HTTP request). Account: plain HTTP promise.
            if (src.stateStream) {
                setBusy(true)
                setJoinProgress({})
                let ok = 0
                let failed = 0
                src.stateStream(token, body, {
                    onMember: (m) =>
                        setJoinProgress((prev) => ({
                            ...prev,
                            [m.discord_id]: m.status,
                        })),
                    onDone: (d) => {
                        ok = d.ok
                        failed = d.failed
                    },
                    onError: (e) => {
                        setBusy(false)
                        setJoinProgress({})
                        if (e.code === "bot_offline") {
                            setState({ kind: "bot_offline" })
                        } else if (
                            e.code === "camp_limit_reached" &&
                            connecting &&
                            nextChannelId
                        ) {
                            setPendingLimitJoin({
                                guildId,
                                channelId: nextChannelId,
                                flags: nextFlags,
                            })
                        } else {
                            toast.error(e.message)
                        }
                    },
                    onClose: () => {
                        setBusy(false)
                        setJoinProgress({})
                        if (connecting) {
                            if (failed > 0) {
                                toast.warning(
                                    t("voiceCamping.join.partial", { ok, failed })
                                )
                            } else {
                                toast.success(
                                    t("voiceCamping.join.connectedN", { count: ok })
                                )
                            }
                        }
                        afterApply(guildId, connecting)
                        void loadSnapshot()
                    },
                })
                return
            }

            setBusy(true)
            try {
                const snap = await src.state(token, body)
                setSnapshot(snap)
                afterApply(guildId, hasFlag(snap.flags, VOICE_CONNECT))
            } catch (e) {
                if (e instanceof ApiError && e.code === "bot_offline") {
                    setState({ kind: "bot_offline" })
                } else if (
                    e instanceof ApiError &&
                    e.code === "camp_limit_reached" &&
                    connecting &&
                    nextChannelId
                ) {
                    // Cap hit on a fresh join — hold it and let the user free a
                    // camped server via the dialog instead of a dead-end toast.
                    setPendingLimitJoin({
                        guildId,
                        channelId: nextChannelId,
                        flags: nextFlags,
                    })
                } else {
                    apiErrorToast(e)
                }
            } finally {
                setBusy(false)
            }
        },
        [src, activeGuildId, accessToken, afterApply, loadSnapshot, t]
    )

    const pickGuild = React.useCallback(
        (g: VoiceGuild) => {
            setActiveGuildId(g.id)
            setChannels(null)
            setSnapshot(null)
            if (g.in_voice && src) {
                const token = accessToken()
                if (token) {
                    void src
                        .snapshot(token, g.id)
                        .then(setSnapshot)
                        .catch(() => {})
                }
            }
        },
        [accessToken, src]
    )

    const backToPicker = React.useCallback(() => {
        setActiveGuildId(null)
        setChannels(null)
        setSnapshot(null)
    }, [])

    // Consume the `?guild=` deep-link once guilds are loaded: open that server
    // and strip the param so a later "back" doesn't re-trigger the jump.
    const consumedGuildRef = React.useRef<string | null>(null)
    React.useEffect(() => {
        if (!requestedGuild || state.kind !== "ready") return
        if (consumedGuildRef.current === requestedGuild) return
        const g = guilds.find((x) => x.id === requestedGuild)
        if (!g) return
        consumedGuildRef.current = requestedGuild
        pickGuild(g)
        setSearchParams(
            (prev) => {
                const next = new URLSearchParams(prev)
                next.delete("guild")
                return next
            },
            { replace: true },
        )
    }, [requestedGuild, state.kind, guilds, pickGuild, setSearchParams])

    // Normalize outgoing flags to mirror backend `normalize_flags`, so buttons
    // reflect the plan without an extra RTT. Two independent gates: a tier that
    // can't toggle deafen (Free) is force-deafened; a tier without camera/live
    // (Free + Lite) has those bits stripped.
    const normalizeOutgoing = React.useCallback(
        (flags: number): number => {
            let out = flags
            if (!canToggleDeafen) out |= VOICE_DEAFEN
            if (!canCamera) out &= ~VOICE_CAMERA
            if (!canLive) out &= ~VOICE_LIVE
            return out
        },
        [canToggleDeafen, canCamera, canLive]
    )

    const connectToChannel = React.useCallback(
        (channelId: string) => {
            const wasInAnotherChannel =
                connected &&
                snapshot?.channel_id &&
                snapshot.channel_id !== channelId
            if (wasInAnotherChannel) {
                setPendingChannel(channelId)
                return
            }
            // Fresh connect (was not in voice) → use the mute/deafen state the
            // user pre-selected in the action bar (defaults to muted+deafened —
            // a camping account isn't listening). When already connected and
            // switching channel, preserve whatever mute/deafen state they chose.
            const baseFlags = connected ? (snapshot?.flags ?? 0) : presetFlags
            const nextFlags = setFlag(baseFlags, VOICE_CONNECT, true)
            void applyState(channelId, normalizeOutgoing(nextFlags))
        },
        [applyState, connected, snapshot, presetFlags, normalizeOutgoing]
    )

    const confirmSwitch = React.useCallback(() => {
        if (!pendingChannel) return
        const preservedFlags = snapshot?.flags ?? 0
        const nextFlags = setFlag(preservedFlags, VOICE_CONNECT, true)
        const cid = pendingChannel
        setPendingChannel(null)
        void applyState(cid, normalizeOutgoing(nextFlags))
    }, [pendingChannel, snapshot, applyState, normalizeOutgoing])

    // Group voice caps at group_voice_simultaneous (1 channel across all
    // tokens); account voice caps at planVoiceSimultaneous.
    const campLimit =
        scope.kind === "group"
            ? 1
            : planVoiceSimultaneous(user?.plan ?? "free")
    // Camped servers the user could free to make room (exclude the target).
    const campedGuilds = React.useMemo(
        () =>
            guilds.filter(
                (g) => g.in_voice && g.id !== pendingLimitJoin?.guildId
            ),
        [guilds, pendingLimitJoin]
    )
    // The one we'd disconnect to make room (first camped server). Null when a
    // stale/deleted camp holds the slot but is no longer visible.
    const guildToLeave = campedGuilds[0] ?? null

    // Cap-hit escape hatch: disconnect the camped server, then retry the held
    // join once it's freed. Sequential so the retry sees the freed slot.
    const switchCampedGuild = React.useCallback(async () => {
        const join = pendingLimitJoin
        if (!join || !guildToLeave) return
        setBusy(true)
        try {
            await applyState(null, 0, guildToLeave.id)
            setPendingLimitJoin(null)
            await applyState(join.channelId, join.flags, join.guildId)
        } finally {
            setBusy(false)
        }
    }, [pendingLimitJoin, guildToLeave, applyState])

    const toggleBit = React.useCallback(
        (bit: number) => {
            // Not in voice yet → toggle the pre-connect preset (mute/deafen
            // only; camera/live are meaningless before joining and the action
            // bar keeps them disabled). Persists nothing until connect.
            if (!connected) {
                setPresetFlags((prev) => setFlag(prev, bit, !hasFlag(prev, bit)))
                return
            }
            if (!snapshot) return
            const nextFlags = setFlag(
                snapshot.flags,
                bit,
                !hasFlag(snapshot.flags, bit)
            )
            void applyState(snapshot.channel_id, normalizeOutgoing(nextFlags))
        },
        [connected, snapshot, applyState, normalizeOutgoing]
    )

    const disconnect = React.useCallback(() => {
        if (!snapshot?.channel_id) return
        void applyState(null, 0)
    }, [snapshot, applyState])

    return (
        <>
            {header ?? <SiteHeader title={t("voiceCamping.title")} />}
            <div className="flex min-w-0 flex-1 flex-col">
                <div className="@container/main flex min-w-0 flex-1 flex-col">
                    <div className="flex flex-col gap-2 px-4 py-4 md:gap-2 md:px-6 md:py-6">
                        <h1 className="text-3xl font-bold">
                            {t("voiceCamping.title")}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            {t("voiceCamping.subtitle")}
                        </p>
                    </div>

                    <div className="flex min-w-0 flex-col gap-6 px-4 pb-12 md:px-6">
                        {state.kind === "loading" ? (
                            <div className="flex justify-center py-16">
                                <LoadingSpinner size={48} />
                            </div>
                        ) : state.kind === "bot_offline" ? (
                            offlineNotice ?? <BotOfflineNotice />
                        ) : state.kind === "error" ? (
                            <div className="rounded-2xl border border-destructive/40 bg-destructive/10 p-6 text-center text-sm text-destructive">
                                {state.message}
                            </div>
                        ) : showPicked && activeGuild ? (
                            <>
                                <div
                                    className="transition-all duration-300"
                                    style={{ filter: "blur(0px)", opacity: 1 }}
                                >
                                    <ServerSelectorCompact
                                        guilds={guilds}
                                        activeGuildId={activeGuildId}
                                        onPick={pickGuild}
                                        onBack={backToPicker}
                                    />
                                </div>
                                <PickedPanels
                                    guild={activeGuild}
                                    snapshot={snapshot}
                                    presetFlags={presetFlags}
                                    channels={channels}
                                    channelsLoading={channelsLoading}
                                    currentChannelName={currentChannelName}
                                    connected={connected}
                                    canToggleDeafen={canToggleDeafen}
                                    canCamera={canCamera}
                                    canLive={canLive}
                                    busy={busy}
                                    joinProgress={joinProgress}
                                    onOpenChannelPicker={() => {
                                        if (!channels) void loadChannels()
                                    }}
                                    onConnect={connectToChannel}
                                    onToggleBit={toggleBit}
                                    onDisconnect={disconnect}
                                    onRefreshSnapshot={loadSnapshot}
                                />
                            </>
                        ) : (
                            <div
                                className="transition-all duration-300"
                                style={{ filter: "blur(0px)", opacity: 1 }}
                            >
                                <ServerSelectorFull
                                    guilds={guilds}
                                    onPick={pickGuild}
                                    recent={recentGuilds}
                                />
                            </div>
                        )}
                    </div>
                </div>
            </div>
            <SwitchChannelDialog
                open={pendingChannel !== null}
                onOpenChange={(open) => {
                    if (!open) setPendingChannel(null)
                }}
                guildName={activeGuild?.name ?? ""}
                currentChannel={currentChannelName ?? ""}
                targetChannel={
                    channels?.find((c) => c.id === pendingChannel)?.name ??
                    pendingChannel ??
                    ""
                }
                onConfirm={confirmSwitch}
            />
            <CampLimitDialog
                open={pendingLimitJoin !== null}
                onOpenChange={(open) => {
                    if (!open) setPendingLimitJoin(null)
                }}
                limit={campLimit}
                targetGuildName={
                    guilds.find((g) => g.id === pendingLimitJoin?.guildId)
                        ?.name ??
                    activeGuild?.name ??
                    ""
                }
                leaveGuildName={guildToLeave?.name ?? null}
                onConfirm={switchCampedGuild}
                busy={busy}
            />
        </>
    )
}

function BotOfflineNotice() {
    const { t } = useTranslation()
    return (
        <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-10 text-center">
            <div className="mx-auto flex max-w-md flex-col items-center gap-3">
                <div className="text-lg font-semibold">
                    {t("voiceCamping.botOffline.title")}
                </div>
                <p className="text-sm text-muted-foreground">
                    {t("voiceCamping.botOffline.body")}
                </p>
                <Button asChild>
                    <Link to="/dashboard">
                        {t("voiceCamping.botOffline.cta")}
                    </Link>
                </Button>
            </div>
        </div>
    )
}

type PickedPanelsProps = {
    guild: VoiceGuild
    snapshot: VoiceSnapshot | null
    /** Pre-connect mute/deafen selection, shown on the action bar while idle. */
    presetFlags: number
    channels: VoiceChannel[] | null
    channelsLoading: boolean
    currentChannelName: string | null
    connected: boolean
    canToggleDeafen: boolean
    canCamera: boolean
    canLive: boolean
    busy: boolean
    joinProgress: Record<string, VoiceJoinStatus>
    onOpenChannelPicker: () => void
    onConnect: (channelId: string) => void
    onToggleBit: (bit: number) => void
    onDisconnect: () => void
    onRefreshSnapshot: () => void
}

function PickedPanels({
    guild,
    snapshot,
    presetFlags,
    channels,
    channelsLoading,
    currentChannelName,
    connected,
    canToggleDeafen,
    canCamera,
    canLive,
    busy,
    joinProgress,
    onOpenChannelPicker,
    onConnect,
    onToggleBit,
    onDisconnect,
}: PickedPanelsProps) {
    return (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_370px] lg:items-start">
            {/* Left Workspace: Guild Summary + Channel Switcher + Media Controls + Anti-AFK Telemetry */}
            <div className="flex flex-col gap-4">
                <section className="relative min-w-0 overflow-hidden rounded-2xl border border-white/[0.09] bg-[#0d0e13]/90 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.07)]">
                    <div
                        className={
                            busy
                                ? "pointer-events-none flex flex-col gap-5 blur-sm select-none"
                                : "flex flex-col gap-5"
                        }
                    >
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
                            <div className="flex min-w-0 items-center gap-3">
                                {guild.icon_url ? (
                                    <img
                                        src={guild.icon_url}
                                        alt=""
                                        className="size-11 rounded-full object-cover ring-1 ring-white/15"
                                    />
                                ) : (
                                    <span className="flex size-11 items-center justify-center rounded-full bg-white/10 text-sm font-semibold">
                                        {guild.name.charAt(0).toUpperCase()}
                                    </span>
                                )}
                                <div className="min-w-0">
                                    <div className="truncate text-base font-bold text-white">
                                        {guild.name}
                                    </div>
                                    <div className="truncate font-mono text-[11px] text-neutral-400">
                                        ID: {guild.id}
                                    </div>
                                </div>
                            </div>

                            <span
                                className={
                                    connected
                                        ? "inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-3 py-1 font-mono text-[11px] font-semibold text-emerald-300"
                                        : "inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[11px] text-neutral-400"
                                }
                            >
                                <span
                                    className={
                                        connected
                                            ? "size-1.5 animate-pulse rounded-full bg-emerald-400"
                                            : "size-1.5 rounded-full bg-neutral-500"
                                    }
                                />
                                {connected
                                    ? `Đang treo: #${currentChannelName ?? "Voice"}`
                                    : "Chưa kết nối kênh thoại"}
                            </span>
                        </div>

                        <div className="space-y-2">
                            <label className="text-[11px] font-semibold tracking-wider text-neutral-400 uppercase">
                                Kênh Thoại Mục Tiêu
                            </label>
                            <ChannelPicker
                                channels={channels}
                                loading={channelsLoading}
                                disabled={busy}
                                onOpen={onOpenChannelPicker}
                                onConnect={onConnect}
                                currentChannelId={snapshot?.channel_id ?? null}
                            />
                        </div>

                        <div className="space-y-2 border-t border-white/[0.06] pt-4">
                            <label className="text-[11px] font-semibold tracking-wider text-neutral-400 uppercase">
                                Thiết Bị &amp; Trạng Thái Treo
                            </label>
                            <ActionBar
                                flags={connected ? (snapshot?.flags ?? 0) : presetFlags}
                                connected={connected}
                                canToggleDeafen={canToggleDeafen}
                                canCamera={canCamera}
                                canLive={canLive}
                                onToggle={onToggleBit}
                                onDisconnect={onDisconnect}
                                disabled={busy}
                            />
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3.5 py-2.5 text-[11px] text-neutral-400">
                            <span>
                                Hệ thống tự giữ nhịp Gateway Voice v10 liên tục 24/7 và tự kết nối lại nếu bị mất mạng.
                            </span>
                            <span className="font-mono text-emerald-400">Anti-AFK Active</span>
                        </div>
                    </div>
                    {busy ? (
                        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-background/40 backdrop-blur-sm">
                            <LoadingSpinner size={48} />
                            <JoinProgressList progress={joinProgress} />
                        </div>
                    ) : null}
                </section>
            </div>

            {/* Right Sticky Column: Live Discord Voice Channel Preview */}
            <aside className="rounded-2xl border border-white/[0.09] bg-[#0d0e13]/95 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.07)] lg:sticky lg:top-20">
                <div className="mb-3 flex items-center justify-between border-b border-white/[0.06] pb-2.5">
                    <span className="font-mono text-[10px] font-semibold tracking-[0.16em] text-neutral-400 uppercase">
                        LIVE DISCORD VOICE
                    </span>
                    <span className="font-mono text-[10px] text-neutral-400">
                        {connected ? "Connected" : "Standby"}
                    </span>
                </div>
                <VoiceChannelView
                    connected={connected}
                    channelName={currentChannelName}
                    joinedAt={snapshot?.connected_at ?? null}
                    members={snapshot?.members ?? []}
                />
            </aside>
        </div>
    )
}

/** Compact per-member join tally shown under the spinner while a group voice
 *  command streams. Empty for the account path (no `stateStream`). */
function JoinProgressList({
    progress,
}: {
    progress: Record<string, VoiceJoinStatus>
}) {
    const { t } = useTranslation()
    const entries = Object.values(progress)
    if (entries.length === 0) return null
    const count = (s: VoiceJoinStatus) => entries.filter((v) => v === s).length
    const connected = count("connected")
    const failed = count("failed") + count("offline")
    const pending = count("pending")
    return (
        <div className="flex flex-col items-center gap-1 text-xs text-muted-foreground">
            <span>
                {t("voiceCamping.join.progress", {
                    connected,
                    total: entries.length,
                })}
            </span>
            {failed > 0 || pending > 0 ? (
                <span className="flex items-center gap-2">
                    {pending > 0 ? (
                        <span className="text-amber-500">
                            {t("voiceCamping.join.pendingN", { count: pending })}
                        </span>
                    ) : null}
                    {failed > 0 ? (
                        <span className="text-destructive">
                            {t("voiceCamping.join.failedN", { count: failed })}
                        </span>
                    ) : null}
                </span>
            ) : null}
        </div>
    )
}

export default VoiceCampingPage
