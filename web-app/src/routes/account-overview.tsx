import * as React from "react"
import { Link } from "react-router-dom"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"

import { AddAccountDialog } from "@/components/add-account-dialog"
import { CaptchaDialog } from "@/components/presence/captcha-dialog"
import { DashboardSettingsCard } from "@/components/dashboard/settings-card"
import { DashboardUserCard } from "@/components/dashboard/user-card"
import {
    FeaturesGrid,
    type RecentVoice,
    type RichConfigOption,
    type QuestItem,
} from "@/components/dashboard/features-grid"
import { ActivityChart } from "@/components/dashboard/activity-chart"
import { SessionWarningDialog } from "@/components/session-warning-dialog"
import { SiteHeader } from "@/components/site-header"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { ApiError, apiErrorToast } from "@/lib/api/client"
import {
    accountsApi,
    type AccountStats,
    type AccountWithState,
} from "@/lib/api/auth"
import {
    presenceApi,
    type PresenceMode,
    type PresenceSettings,
} from "@/lib/api/presence"
import { voiceApi } from "@/lib/api/voice"
import { getRecentGuilds } from "@/lib/voice/recent-guilds"
import { questApi } from "@/lib/api/quest"
import {
    isSuppressed,
    suppress,
    SESSION_WARN_ACTION,
    SESSION_WARN_STATUS,
} from "@/lib/session-warning"
import { useAuth } from "@/lib/auth/context"
import { useScope } from "@/lib/scope/scope-context"

const AUTO_REFRESH_MS = 10 * 60 * 1000
const STATS_COOLDOWN_SEC = 60
const LOG_POLL_MS = 15 * 1000
const STATE_POLL_MS = 30 * 1000

export function AccountOverviewPage() {
    const { t } = useTranslation()
    const { user, accounts, accountsLoaded, accessToken } =
        useAuth()
    const scope = useScope()

    const activeAccount = React.useMemo(
        () => accounts.find((a) => a.id === scope.id) ?? null,
        [accounts, scope.id]
    )

    const [accountState, setAccountState] =
        React.useState<AccountWithState | null>(null)
    const [stats, setStats] = React.useState<AccountStats | null>(null)
    const [statsError, setStatsError] = React.useState<string | null>(null)
    const [refreshing, setRefreshing] = React.useState(false)
    // Bumped whenever background status reloads so the activity chart refetches in step.
    const [activityTick, setActivityTick] = React.useState(0)
    const [powerBusy, setPowerBusy] = React.useState(false)
    const [nowMs, setNowMs] = React.useState(() => Date.now())
    const [editTokenOpen, setEditTokenOpen] = React.useState(false)
    const [presenceSettings, setPresenceSettings] =
        React.useState<PresenceSettings | null>(null)
    const [richConfigs, setRichConfigs] = React.useState<RichConfigOption[]>([])
    const [presenceBusy, setPresenceBusy] = React.useState(false)
    const [recentVoices, setRecentVoices] = React.useState<RecentVoice[]>([])
    const [quests, setQuests] = React.useState<QuestItem[]>([])
    const [sessionWarnOpen, setSessionWarnOpen] = React.useState(false)
    const [captchaOpen, setCaptchaOpen] = React.useState(false)

    const loadAdditionalStates = React.useCallback(async () => {
        const token = accessToken()
        if (!token || !activeAccount) return
        try {
            const pSet = await presenceApi.getSettings(token, activeAccount.id)
            setPresenceSettings(pSet)
        } catch {
            /* swallow */
        }

        try {
            const rich = await presenceApi.list(token, activeAccount.id, "rich")
            setRichConfigs(
                rich.map((c) => ({ id: c.id, name: c.name, data: c.data }))
            )
        } catch {
        }

        try {
            const vGuilds = await voiceApi.guilds(token, activeAccount.id)
            const byId = new Map(vGuilds.map((g) => [g.id, g]))
            const recent = getRecentGuilds(activeAccount.id)
            const seen = new Set<string>()
            const list: RecentVoice[] = Object.entries(recent)
                .sort((a, b) => b[1].lastSeenAt - a[1].lastSeenAt)
                .map(([guildId]) => {
                    seen.add(guildId)
                    const g = byId.get(guildId)
                    return {
                        id: guildId,
                        name: g?.name ?? guildId,
                        icon_url: g?.icon_url ?? null,
                        camped: g?.in_voice ?? false,
                    }
                })
            for (const g of vGuilds) {
                if (g.in_voice && !seen.has(g.id)) {
                    list.unshift({
                        id: g.id,
                        name: g.name,
                        icon_url: g.icon_url ?? null,
                        camped: true,
                    })
                }
            }
            setRecentVoices(list)
        } catch {
            /* swallow */
        }

        try {
            const qList = await questApi.list(token, activeAccount.id)
            const active = new Set(qList.active ?? [])
            setQuests(
                qList.quests
                    .filter((q) => !q.completed && !q.claimed && !q.expired)
                    .map((q) => ({
                        id: q.id,
                        name: q.name,
                        seconds_done: q.seconds_done,
                        seconds_needed: q.seconds_needed,
                        active: active.has(q.id) || q.active,
                    }))
            )
        } catch {
            /* swallow */
        }
    }, [accessToken, activeAccount])

    const patchPresence = React.useCallback(
        async (patch: Parameters<typeof presenceApi.patchSettings>[2]) => {
            const token = accessToken()
            if (!token || !activeAccount) return
            setPresenceBusy(true)
            try {
                const next = await presenceApi.patchSettings(
                    token,
                    activeAccount.id,
                    patch
                )
                setPresenceSettings(next)
            } catch (e) {
                apiErrorToast(e)
            } finally {
                setPresenceBusy(false)
            }
        },
        [accessToken, activeAccount]
    )

    const handlePresenceMode = React.useCallback(
        (mode: PresenceMode) => {
            if (mode === "static") return
            void patchPresence({ presence_mode: mode })
        },
        [patchPresence]
    )

    const handleSelectStatic = React.useCallback(
        (configId: number) => {
            void patchPresence({
                presence_mode: "static",
                presence_static_id: configId,
            })
        },
        [patchPresence]
    )

    const reloadAccountState = React.useCallback(async () => {
        const token = accessToken()
        if (!token || !activeAccount) return
        try {
            const row = await accountsApi.state(token, activeAccount.id)
            setAccountState(row)
        } catch {
            /* swallow */
        }
    }, [accessToken, activeAccount])

    const reloadLog = React.useCallback(async () => {
        const token = accessToken()
        if (!token || !activeAccount) return
        try {
            const rows = await accountsApi.log(token, activeAccount.id)
            setActivityTick((n) => n + 1)
            if (
                rows.some(
                    (r) =>
                        r.action === SESSION_WARN_ACTION &&
                        r.status === SESSION_WARN_STATUS
                ) &&
                !isSuppressed(activeAccount.id)
            ) {
                setSessionWarnOpen(true)
            }
        } catch {
            /* swallow */
        }
    }, [accessToken, activeAccount])

    const loadStats = React.useCallback(
        async (force: boolean) => {
            if (!activeAccount) return
            const token = accessToken()
            if (!token) return
            setRefreshing(true)
            setStatsError(null)
            try {
                const s = await accountsApi.stats(
                    token,
                    activeAccount.id,
                    force
                )
                setStats(s)
            } catch (e) {
                if (e instanceof ApiError && e.code === "refresh_cooldown") {
                    return
                }
                setStatsError(
                    e instanceof Error
                        ? e.message
                        : t("dashboard.failedLoadStats")
                )
            } finally {
                setRefreshing(false)
            }
        },
        [activeAccount, accessToken, t]
    )

    React.useEffect(() => {
        if (!activeAccount) {
            setStats(null)
            setAccountState(null)
            setPresenceSettings(null)
            setRichConfigs([])
            setRecentVoices([])
            setQuests([])
            setSessionWarnOpen(false)
            return
        }
        void loadStats(false)
        void reloadAccountState()
        void reloadLog()
        void loadAdditionalStates()
        const tStats = setInterval(() => void loadStats(false), AUTO_REFRESH_MS)
        const tState = setInterval(() => {
            void reloadAccountState()
            void loadAdditionalStates()
        }, STATE_POLL_MS)
        const tLog = setInterval(() => void reloadLog(), LOG_POLL_MS)
        return () => {
            clearInterval(tStats)
            clearInterval(tState)
            clearInterval(tLog)
        }
    }, [
        activeAccount,
        loadStats,
        reloadAccountState,
        reloadLog,
        loadAdditionalStates,
    ])

    React.useEffect(() => {
        const t = setInterval(() => setNowMs(Date.now()), 1000)
        return () => clearInterval(t)
    }, [])

    const cooldownLeft = React.useMemo(() => {
        if (!stats?.updated_at) return 0
        const updated = new Date(stats.updated_at).getTime()
        const elapsed = Math.floor((nowMs - updated) / 1000)
        return Math.max(0, STATS_COOLDOWN_SEC - elapsed)
    }, [stats?.updated_at, nowMs])

    const runPower = React.useCallback(
        async (enabled: boolean, challengeToken?: string | null) => {
            const token = accessToken()
            if (!token || !activeAccount) return
            setPowerBusy(true)
            try {
                await accountsApi.power(
                    token,
                    activeAccount.id,
                    enabled ? "start" : "stop",
                    challengeToken
                )
                setAccountState((prev) =>
                    prev
                        ? {
                              ...prev,
                              running: enabled,
                              auto_start_enabled: enabled,
                              started_at: enabled ? new Date().toISOString() : null,
                          }
                        : prev
                )
                toast.success(
                    enabled
                        ? t("dashboard.selfbotStarted")
                        : t("dashboard.selfbotStopped")
                )
            } catch (e) {
                const msg =
                    e instanceof ApiError
                        ? e.message
                        : t("dashboard.powerActionFailed")
                toast.error(msg)
            } finally {
                setPowerBusy(false)
                void reloadAccountState()
                void reloadLog()
                void loadAdditionalStates()
            }
        },
        [accessToken, activeAccount, reloadAccountState, reloadLog, loadAdditionalStates, t]
    )

    const onTogglePower = React.useCallback(
        (enabled: boolean) => {
            if (enabled && __TURNSTILE_SITEKEY__) {
                setCaptchaOpen(true)
                return
            }
            void runPower(enabled)
        },
        [runPower]
    )

    const onCaptchaSuccess = React.useCallback(
        (challengeToken: string) => {
            void runPower(true, challengeToken)
        },
        [runPower]
    )

    const onEditTokenDialogChange = React.useCallback(
        (open: boolean) => {
            setEditTokenOpen(open)
            if (!open) {
                void reloadAccountState()
                void reloadLog()
            }
        },
        [reloadAccountState, reloadLog]
    )

    return (
        <>
            <SiteHeader />
            <div className="flex flex-1 flex-col">
                <div className="@container/main flex flex-1 flex-col gap-2">
                    <div className="flex flex-col gap-5 px-4 py-4 md:px-6 md:py-5">
                        {!accountsLoaded ? null : activeAccount ? (
                            <>
                                <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.08fr_0.92fr] lg:items-start">
                                    {/* Left Column: Profile + Selfbot Control */}
                                    <div className="flex flex-col gap-4">
                                        <DashboardUserCard
                                            account={{
                                                ...activeAccount,
                                                premium_type:
                                                    stats?.premium_type ??
                                                    activeAccount.premium_type,
                                                public_flags:
                                                    stats?.public_flags ?? 0,
                                                avatar_decoration_asset:
                                                    stats?.avatar_decoration_asset ??
                                                    null,
                                            }}
                                            serverCount={stats?.server_count ?? 0}
                                            plan={user?.plan ?? "free"}
                                            planExpiresAt={user?.plan_expires_at ?? null}
                                            running={accountState?.running ?? false}
                                            refreshing={refreshing}
                                            cooldownLeft={cooldownLeft}
                                            onRefresh={() => void loadStats(true)}
                                            onEditToken={() =>
                                                setEditTokenOpen(true)
                                            }
                                        />
                                        <DashboardSettingsCard
                                            running={accountState?.running ?? false}
                                            busy={powerBusy}
                                            invalidToken={
                                                accountState?.invalid_token ?? false
                                            }
                                            startedAt={
                                                accountState?.started_at ?? null
                                            }
                                            addedAt={activeAccount.created_at}
                                            selfbotEnabled={
                                                accountState?.auto_start_enabled ??
                                                false
                                            }
                                            onToggleSelfbot={onTogglePower}
                                            onEditToken={() =>
                                                setEditTokenOpen(true)
                                            }
                                        />
                                    </div>

                                    {/* Right Column: Activity Chart + Live Modules & Telemetry */}
                                    <div
                                        data-tour="activity-row"
                                        className="flex flex-col gap-4"
                                    >
                                        <ActivityChart
                                            accountId={activeAccount.id}
                                            refreshKey={activityTick}
                                        />
                                        <Card className="rounded-2xl border-border/70 bg-card/90 p-5">
                                            <div className="flex items-center justify-between gap-2">
                                                <div>
                                                    <div className="font-mono text-[10px] font-semibold tracking-widest text-muted-foreground uppercase">
                                                        Trạng thái Modules
                                                    </div>
                                                    <div className="mt-0.5 text-sm font-semibold">
                                                        Tổng quan nhanh &amp; Điều hướng
                                                    </div>
                                                </div>
                                                <span
                                                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                                                        accountState?.running
                                                            ? "bg-emerald-500/15 text-emerald-400"
                                                            : "bg-muted text-muted-foreground"
                                                    }`}
                                                >
                                                    <span
                                                        className={`size-1.5 rounded-full ${
                                                            accountState?.running
                                                                ? "bg-emerald-400"
                                                                : "bg-muted-foreground"
                                                        }`}
                                                    />
                                                    {accountState?.running
                                                        ? "Gateway Online"
                                                        : "Đang nghỉ"}
                                                </span>
                                            </div>
                                            <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                                                <Link
                                                    to="/voice"
                                                    className="flex flex-col gap-1 rounded-xl border border-border/60 bg-background/40 p-3 transition-colors hover:border-foreground/25 hover:bg-background/70"
                                                >
                                                    <span className="text-[11px] text-muted-foreground">
                                                        Voice Camping (Full Cam/Live)
                                                    </span>
                                                    <span className="font-semibold text-foreground">
                                                        {recentVoices.filter((v) => v.camped).length} phòng đang treo
                                                    </span>
                                                </Link>
                                                <Link
                                                    to="/presence"
                                                    className="flex flex-col gap-1 rounded-xl border border-border/60 bg-background/40 p-3 transition-colors hover:border-foreground/25 hover:bg-background/70"
                                                >
                                                    <span className="text-[11px] text-muted-foreground">
                                                        Rich Presence (RPC)
                                                    </span>
                                                    <span className="font-semibold text-foreground uppercase">
                                                        {presenceSettings?.presence_mode ?? "off"}
                                                    </span>
                                                </Link>
                                                <Link
                                                    to="/quests"
                                                    className="flex flex-col gap-1 rounded-xl border border-border/60 bg-background/40 p-3 transition-colors hover:border-foreground/25 hover:bg-background/70"
                                                >
                                                    <span className="text-[11px] text-muted-foreground">
                                                        Auto Quest
                                                    </span>
                                                    <span className="font-semibold text-foreground">
                                                        {quests.filter((q) => q.active).length} / {quests.length} nhiệm vụ
                                                    </span>
                                                </Link>
                                                <Link
                                                    to="/pricing"
                                                    className="flex flex-col gap-1 rounded-xl border border-border/60 bg-background/40 p-3 transition-colors hover:border-foreground/25 hover:bg-background/70"
                                                >
                                                    <span className="text-[11px] text-muted-foreground">
                                                        Gói &amp; Servers
                                                    </span>
                                                    <span className="font-semibold text-foreground">
                                                        {(user?.plan === "scale"
                                                            ? "Max"
                                                            : user?.plan ?? "free"
                                                        ).toUpperCase()}{" "}
                                                        · {stats?.server_count ?? 0} sv
                                                    </span>
                                                </Link>
                                            </div>
                                        </Card>
                                    </div>
                                </div>

                                <FeaturesGrid
                                    presenceMode={
                                        presenceSettings?.presence_mode ??
                                        "off"
                                    }
                                    presenceBusy={presenceBusy}
                                    richConfigs={richConfigs}
                                    presenceStaticId={
                                        presenceSettings?.presence_static_id ??
                                        null
                                    }
                                    onPresenceMode={handlePresenceMode}
                                    onSelectStatic={handleSelectStatic}
                                    recentVoices={recentVoices}
                                    quests={quests}
                                />

                                {statsError ? (
                                    <Card className="rounded-2xl">
                                        <div className="px-(--card-spacing) py-4 text-center text-sm text-destructive">
                                            {statsError}
                                        </div>
                                    </Card>
                                ) : null}
                                <AddAccountDialog
                                    open={editTokenOpen}
                                    onOpenChange={onEditTokenDialogChange}
                                    mode="edit"
                                    accountId={activeAccount.id}
                                />
                                <SessionWarningDialog
                                    open={sessionWarnOpen}
                                    onAcknowledge={() => {
                                        suppress(activeAccount.id)
                                        setSessionWarnOpen(false)
                                    }}
                                />
                                <CaptchaDialog
                                    open={captchaOpen}
                                    onOpenChange={setCaptchaOpen}
                                    onSuccess={onCaptchaSuccess}
                                    title={t("power.captcha.title", {
                                        defaultValue: "Verify to start",
                                    })}
                                    description={t("power.captcha.desc", {
                                        defaultValue:
                                            "Please complete the captcha challenge below to start the selfbot.",
                                    })}
                                />
                            </>
                        ) : (
                            <Card className="rounded-2xl">
                                <div className="flex flex-col items-center gap-3 px-(--card-spacing) py-10 text-center">
                                    <div className="text-base font-semibold">
                                        {t("dashboard.noTokenLinked")}
                                    </div>
                                    <p className="max-w-md text-sm text-muted-foreground">
                                        {t("dashboard.addTokenDescription")}
                                    </p>
                                    <Button asChild>
                                        <Link to="/select">
                                            {t("dashboard.addTokenBtn")}
                                        </Link>
                                    </Button>
                                </div>
                            </Card>
                        )}
                    </div>
                </div>
            </div>
        </>
    )
}

export default AccountOverviewPage
