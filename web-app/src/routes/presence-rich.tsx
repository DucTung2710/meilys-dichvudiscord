import * as React from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { ShareImportDialog } from "@/components/presence/share-import-dialog"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"

import { SiteHeader } from "@/components/site-header"
import { RpcTour } from "@/components/onboarding/rpc-tour"
import { ConfigGrid } from "@/components/presence/config-grid"
import { GeneralOptions } from "@/components/presence/general-options"
import {
    ScheduleBuilder,
    activeScheduleConfigId,
} from "@/components/presence/schedule-builder"
import {
    PresenceEditor,
    type EditorSelection,
} from "@/components/presence/presence-editor"
import { RpcPreview } from "@/components/presence/rpc-preview"
import { RpcStudioModal } from "@/components/presence/rpc-studio-modal"
import { StatusRotatorPanel } from "@/components/presence/status-rotator-panel"
import { richToDict, sanitizeConfig } from "@/components/presence/serializers"
import type { RichFormValue } from "@/components/presence/rich-form"
import { Link } from "react-router-dom"

import { Button } from "@/components/ui/button"
import { ApiError } from "@/lib/api/client"
import {
    type PresenceConfig,
    type PresenceKind,
    type PresenceSettings,
    type PresenceMode,
} from "@/lib/api/presence"
import {
    presenceSourceForScope,
    type PresenceSource,
} from "@/lib/presence-source"
import { settingsApi } from "@/lib/api/settings"
import { useAuth } from "@/lib/auth/context"
import { useScope } from "@/lib/scope/scope-context"
import {
    planPresencePerKind,
    planGroupPresencePerKind,
    planPresenceRotateMinSecs,
} from "@/lib/pricing/data"

const DEFAULT_SETTINGS: PresenceSettings = {
    presence_mode: "random",
    presence_reload_seconds: 60,
    presence_static_id: null,
    presence_schedule: [],
    status_mode: "random",
    status_reload_seconds: 60,
    status_static_id: null,
    status_schedule: [],
    online_as_vr: false,
}

export function RichPresencePage({
    source,
    header,
    warningHref,
}: {
    /** Where configs are read/written. Defaults to the current URL scope. */
    source?: PresenceSource
    /** Optional custom header element. When omitted the standard `SiteHeader`
     *  is used (both account and group render inside the sidebar layout now). */
    header?: React.ReactNode
    /** Where the "selfbot is off" banner CTA links. Defaults to the current
     *  scope's overview page. */
    warningHref?: string
} = {}) {
    const { t } = useTranslation()
    const { accessToken, user } = useAuth()
    const scope = useScope()
    // Per-kind presence cap for the current plan + scope. Account and group
    // scopes have separate limits; the grid shows a fold above 4.
    const maxSlots = React.useMemo(() => {
        const plan = user?.plan ?? "free"
        return scope.kind === "group"
            ? planGroupPresencePerKind(plan)
            : planPresencePerKind(plan)
    }, [user, scope.kind])
    const src = React.useMemo<PresenceSource>(
        () => source ?? presenceSourceForScope(scope),
        [source, scope],
    )
    const resolvedWarningHref =
        warningHref ?? `/${scope.kind}/${scope.id}/overview`
    const [rich, setRich] = React.useState<PresenceConfig[]>([])
    const [statusConfigs, setStatusConfigs] = React.useState<PresenceConfig[]>(
        []
    )
    const [settings, setSettings] =
        React.useState<PresenceSettings>(DEFAULT_SETTINGS)
    const [selection, setSelection] = React.useState<EditorSelection>(null)
    const [liveRichForm, setLiveRichForm] =
        React.useState<RichFormValue | null>(null)
    const editorRef = React.useRef<HTMLDivElement | null>(null)
    const [sharePayload, setSharePayload] = React.useState<{
        kind: "rich" | "status"
        name: string
        data: any
    } | null>(null)
    const [isShareImportOpen, setIsShareImportOpen] = React.useState(false)

    React.useEffect(() => {
        if (!selection) return
        if (window.matchMedia("(min-width: 1024px)").matches) return
        editorRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
        })
    }, [selection])
    const [selfbotRunning, setSelfbotRunning] = React.useState<boolean | null>(
        null
    )
    const [saving, setSaving] = React.useState(false)
    const [loading, setLoading] = React.useState(true)
    // Owner timezone drives the schedule builder's "now" marker + active-slot
    // highlight (cosmetic — the worker is the source of truth for switching).
    const [ownerTz, setOwnerTz] = React.useState<string | null>(null)
    React.useEffect(() => {
        const token = accessToken()
        if (!token) return
        settingsApi
            .get(token)
            .then((s) => setOwnerTz(s.timezone ?? null))
            .catch(() => setOwnerTz(null))
    }, [accessToken])
    const handleTimezoneChange = React.useCallback(
        async (tz: string) => {
            const token = accessToken()
            if (!token) return
            const prev = ownerTz
            setOwnerTz(tz) // optimistic
            try {
                await settingsApi.patch(token, { timezone: tz })
            } catch (err) {
                setOwnerTz(prev)
                const msg =
                    err instanceof ApiError
                        ? err.message
                        : t("presence.grid.toasts.updateSettingsFailed")
                toast.error(msg)
            }
        },
        [accessToken, ownerTz, t]
    )

    const fetchAll = React.useCallback(async () => {
        const token = accessToken()
        if (!token || !src) return
        setLoading(true)
        try {
            const [r, s, st, running] = await Promise.all([
                src.list(token, "rich"),
                src.list(token, "status"),
                src.getSettings(token),
                src.fetchRunning(token).catch(() => null),
            ])
            setRich(r)
            setStatusConfigs(s)
            setSettings(st)
            setSelfbotRunning(running)
        } catch (err) {
            const msg =
                err instanceof ApiError
                    ? err.message
                    : t("presence.grid.toasts.loadFailed")
            toast.error(msg)
        } finally {
            setLoading(false)
        }
    }, [accessToken, src, t])

    React.useEffect(() => {
        void fetchAll()
    }, [fetchAll])

    const patchSettings = React.useCallback(
        async (patch: Partial<PresenceSettings>) => {
            const token = accessToken()
            if (!token || !src) return
            const prev = settings
            setSettings({ ...settings, ...patch })
            try {
                const next = await src.patchSettings(token, patch)
                setSettings(next)
            } catch (err) {
                setSettings(prev)
                const msg =
                    err instanceof ApiError
                        ? err.message
                        : t("presence.grid.toasts.updateSettingsFailed")
                toast.error(msg)
            }
        },
        [accessToken, src, settings, t]
    )

    const handleSave = React.useCallback(
        async (
            kind: PresenceKind,
            name: string,
            data: object,
            configId: number | null
        ) => {
            const token = accessToken()
            if (!token || !src) return
            setSaving(true)
            try {
                if (configId === null) {
                    const created = await src.create(token, { kind, name, data })
                    if (kind === "rich") setRich((p) => [...p, created])
                    else setStatusConfigs((p) => [...p, created])
                    setSelection({ kind, mode: "edit", config: created })
                    toast.success(t("presence.grid.toasts.created"))
                } else {
                    const updated = await src.update(token, configId, { name, data })
                    if (kind === "rich") {
                        setRich((p) =>
                            p.map((c) => (c.id === updated.id ? updated : c))
                        )
                    } else {
                        setStatusConfigs((p) =>
                            p.map((c) => (c.id === updated.id ? updated : c))
                        )
                    }
                    setSelection({ kind, mode: "edit", config: updated })
                    toast.success(t("presence.grid.toasts.saved"))
                }
                try {
                    setSelfbotRunning(await src.fetchRunning(token))
                } catch {
                    /* swallow */
                }
            } catch (err) {
                const msg =
                    err instanceof ApiError
                        ? err.message
                        : t("presence.grid.toasts.saveFailed")
                toast.error(msg)
            } finally {
                setSaving(false)
            }
        },
        [accessToken, src, t]
    )

    const handleImport = React.useCallback(
        async (kind: PresenceKind, name: string, data: object) => {
            const token = accessToken()
            if (!token || !src) return
            setSaving(true)
            try {
                const created = await src.create(token, { kind, name, data })
                if (kind === "rich") setRich((p) => [...p, created])
                else setStatusConfigs((p) => [...p, created])
                toast.success(t("presence.grid.toasts.imported"))
                try {
                    setSelfbotRunning(await src.fetchRunning(token))
                } catch {
                    /* swallow */
                }
            } catch (err) {
                const msg =
                    err instanceof ApiError
                        ? err.message
                        : t("presence.grid.toasts.importFailed")
                toast.error(msg)
                throw err
            } finally {
                setSaving(false)
            }
        },
        [accessToken, src, t]
    )

    React.useEffect(() => {
        const params = new URLSearchParams(window.location.search)
        const share = params.get("share")
        if (share) {
            try {
                const decoded = JSON.parse(
                    decodeURIComponent(escape(atob(share)))
                )
                if (
                    decoded &&
                    (decoded.kind === "rich" || decoded.kind === "status") &&
                    decoded.name &&
                    decoded.data
                ) {
                    const sanitized = sanitizeConfig(
                        decoded.kind,
                        decoded.name,
                        decoded.data
                    )
                    if (sanitized) {
                        setSharePayload({
                            kind: decoded.kind,
                            name: sanitized.name,
                            data: sanitized.data,
                        })
                        setIsShareImportOpen(true)
                    } else {
                        toast.error(
                            t("presence.grid.toasts.shareInvalid", {
                                defaultValue:
                                    "Invalid or corrupted share link.",
                            })
                        )
                    }
                } else {
                    toast.error(
                        t("presence.grid.toasts.shareInvalid", {
                            defaultValue: "Invalid or corrupted share link.",
                        })
                    )
                }
            } catch (e) {
                toast.error(
                    t("presence.grid.toasts.shareInvalid", {
                        defaultValue: "Invalid or corrupted share link.",
                    })
                )
            }
        }
    }, [t])

    const handleConfirmShareImport = React.useCallback(async () => {
        if (!sharePayload) return
        setIsShareImportOpen(false)
        try {
            await handleImport(
                sharePayload.kind,
                sharePayload.name,
                sharePayload.data
            )
        } catch (err) {
            // already handled
        } finally {
            const url = new URL(window.location.href)
            url.searchParams.delete("share")
            window.history.replaceState({}, "", url.pathname)
            setSharePayload(null)
        }
    }, [sharePayload, handleImport])

    const handleCancelShareImport = React.useCallback(() => {
        setIsShareImportOpen(false)
        const url = new URL(window.location.href)
        url.searchParams.delete("share")
        window.history.replaceState({}, "", url.pathname)
        setSharePayload(null)
    }, [])

    const [pendingDelete, setPendingDelete] = React.useState<{
        kind: PresenceKind
        configId: number
    } | null>(null)

    const performDelete = React.useCallback(
        async (kind: PresenceKind, configId: number) => {
            const token = accessToken()
            if (!token || !src) return
            setSaving(true)
            try {
                await src.remove(token, configId)
                if (kind === "rich")
                    setRich((p) => p.filter((c) => c.id !== configId))
                else setStatusConfigs((p) => p.filter((c) => c.id !== configId))
                setSelection(null)
                if (
                    (kind === "rich" &&
                        settings.presence_static_id === configId) ||
                    (kind === "status" &&
                        settings.status_static_id === configId)
                ) {
                    setSettings((s) => ({
                        ...s,
                        ...(kind === "rich"
                            ? { presence_static_id: null }
                            : { status_static_id: null }),
                    }))
                }
                toast.success(t("presence.grid.toasts.deleted"))
            } catch (err) {
                const msg =
                    err instanceof ApiError
                        ? err.message
                        : t("presence.grid.toasts.deleteFailed")
                toast.error(msg)
            } finally {
                setSaving(false)
                setPendingDelete(null)
            }
        },
        [accessToken, src, settings, t]
    )

    const handleDelete = React.useCallback(
        (kind: PresenceKind, configId: number) => {
            setPendingDelete({ kind, configId })
        },
        []
    )

    const handleSetStatic = React.useCallback(
        (kind: PresenceKind, configId: number) => {
            void patchSettings(
                kind === "rich"
                    ? { presence_static_id: configId, presence_mode: "static" }
                    : { status_static_id: configId, status_mode: "static" }
            )
        },
        [patchSettings]
    )

    const handleModeChange = React.useCallback(
        (kind: PresenceKind, mode: PresenceMode) => {
            if (mode === "static") {
                if (selection?.kind === kind && selection.mode === "edit") {
                    const configId = selection.config.id
                    void patchSettings(
                        kind === "rich"
                            ? {
                                  presence_mode: mode,
                                  presence_static_id: configId,
                              }
                            : { status_mode: mode, status_static_id: configId }
                    )
                    return
                }

                const list = kind === "rich" ? rich : statusConfigs
                if (list.length > 0) {
                    const configId = list[0].id
                    void patchSettings(
                        kind === "rich"
                            ? {
                                  presence_mode: mode,
                                  presence_static_id: configId,
                              }
                            : { status_mode: mode, status_static_id: configId }
                    )
                    return
                }
            }

            void patchSettings(
                kind === "rich"
                    ? { presence_mode: mode }
                    : { status_mode: mode }
            )
        },
        [patchSettings, selection, rich, statusConfigs]
    )

    const handleReorder = React.useCallback(
        async (kind: PresenceKind, startIndex: number, endIndex: number) => {
            const list = kind === "rich" ? rich : statusConfigs
            if (
                startIndex < 0 ||
                startIndex >= list.length ||
                endIndex < 0 ||
                endIndex >= list.length
            )
                return

            const token = accessToken()
            if (!token || !src) return

            setSaving(true)
            try {
                const configA = list[startIndex]
                const configB = list[endIndex]

                await Promise.all([
                    src.update(token, configA.id, {
                        name: configB.name,
                        data: configB.data,
                    }),
                    src.update(token, configB.id, {
                        name: configA.name,
                        data: configA.data,
                    }),
                ])

                const staticKey =
                    kind === "rich" ? "presence_static_id" : "status_static_id"
                const currentStaticId = settings[staticKey]
                if (currentStaticId === configA.id) {
                    await patchSettings({ [staticKey]: configB.id })
                } else if (currentStaticId === configB.id) {
                    await patchSettings({ [staticKey]: configA.id })
                }

                await fetchAll()
                toast.success(t("presence.grid.toasts.orderUpdated"))
            } catch (err) {
                const msg =
                    err instanceof ApiError
                        ? err.message
                        : t("presence.grid.toasts.reorderFailed")
                toast.error(msg)
            } finally {
                setSaving(false)
            }
        },
        [
            accessToken,
            src,
            rich,
            statusConfigs,
            settings,
            patchSettings,
            fetchAll,
            t,
        ]
    )

    const pickedKind = selection?.kind ?? null
    const pickedId = selection?.mode === "edit" ? selection.config.id : null
    const editorStaticActive =
        selection?.mode === "edit"
            ? selection.kind === "rich"
                ? settings.presence_mode === "static" &&
                  settings.presence_static_id === selection.config.id
                : settings.status_mode === "static" &&
                  settings.status_static_id === selection.config.id
            : false

    // In schedule mode, the profile showing right now — used to highlight the
    // active card and drive the preview when nothing is being edited.
    const activeRichScheduleId = React.useMemo(
        () =>
            settings.presence_mode === "schedule"
                ? activeScheduleConfigId(settings.presence_schedule ?? [], ownerTz)
                : null,
        [settings.presence_mode, settings.presence_schedule, ownerTz]
    )
    const activeStatusScheduleId = React.useMemo(
        () =>
            settings.status_mode === "schedule"
                ? activeScheduleConfigId(settings.status_schedule ?? [], ownerTz)
                : null,
        [settings.status_mode, settings.status_schedule, ownerTz]
    )

    // Tour demo: on the editor step, drop a read-only sample config into the
    // editor so the user sees a populated form. Never saved; the selection
    // that was active before the tour is restored on exit.
    const preTourSelection = React.useRef<EditorSelection>(null)
    const seedTourDemo = React.useCallback(() => {
        preTourSelection.current = selection
        setSelection({
            kind: "rich",
            mode: "edit",
            config: {
                id: -1,
                kind: "rich",
                name: "dichvudiscord.xyz",
                data: {
                    assets: {
                        large_image:
                            "/assets/meilys.png",
                        large_text: "own your presence, command the night.",
                    },
                    details: "Meilys",
                    name: "Meilys",
                    type: 1,
                },
                created_at: "",
                updated_at: "",
            },
        })
    }, [selection])
    const clearTourDemo = React.useCallback(() => {
        setSelection((cur) =>
            cur?.mode === "edit" && cur.config.id === -1
                ? preTourSelection.current
                : cur,
        )
    }, [])

    const [showAdvanced, setShowAdvanced] = React.useState(false)

    return (
        <>
            <RpcTour onSeedDemo={seedTourDemo} onExit={clearTourDemo} />
            {header ?? <SiteHeader title={t("presence.title")} />}
            <div className="flex flex-1 flex-col">
                <div className="@container/main flex flex-1 flex-col gap-4 px-4 py-4 md:gap-6 md:px-6 md:py-6">
                    {scope.kind !== "account" && (
                        <div className="flex flex-col gap-2">
                            <h1 className="text-3xl font-bold">
                                {t("presence.title")}
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                {t("presence.subtitle")}
                            </p>
                        </div>
                    )}
                    {selfbotRunning === false && (
                        <div className="flex flex-col gap-3 rounded-2xl border border-white/30 bg-white/5 p-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-start gap-3">
                                <div className="flex flex-col gap-0.5">
                                    <p className="text-sm font-medium text-white">
                                        {t("presence.selfbotWarning.title")}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {t(
                                            "presence.selfbotWarning.description"
                                        )}
                                    </p>
                                </div>
                            </div>
                            <Button
                                asChild
                                size="sm"
                                className="w-fit shrink-0 border-transparent bg-white/10 text-white hover:bg-white/20"
                            >
                                <Link to={resolvedWarningHref}>
                                    {t("presence.selfbotWarning.cta")}
                                </Link>
                            </Button>
                        </div>
                    )}
                    {scope.kind === "account" && (
                        <StatusRotatorPanel
                            accountId={scope.id}
                            richConfigs={rich}
                            onEditRich={(configId) => {
                                const c =
                                    configId != null
                                        ? rich.find((x) => x.id === configId)
                                        : rich[0]
                                if (c) {
                                    setSelection({
                                        kind: "rich",
                                        mode: "edit",
                                        config: c,
                                    })
                                } else {
                                    setSelection({ kind: "rich", mode: "create" })
                                }
                                setShowAdvanced(true)
                            }}
                            previewConfig={
                                liveRichForm && selection?.kind === "rich"
                                    ? ({
                                          id: -1,
                                          kind: "rich",
                                          name: liveRichForm.name || "Live",
                                          data: richToDict(liveRichForm),
                                          created_at: "",
                                          updated_at: "",
                                      } as PresenceConfig)
                                    : (rich.find(
                                          (c) =>
                                              c.id ===
                                              settings.presence_static_id
                                      ) ??
                                      rich[0] ??
                                      null)
                            }
                        />
                    )}
                    {scope.kind === "account" && (
                        <RpcStudioModal
                            open={showAdvanced}
                            onOpenChange={setShowAdvanced}
                            initialConfig={
                                selection?.mode === "create"
                                    ? null
                                    : selection?.mode === "edit" && selection.kind === "rich"
                                      ? selection.config
                                      : (rich[0] ?? null)
                            }
                            saving={saving}
                            onSave={async ({ id, name, data }) => {
                                await handleSave("rich", name, data, id ?? null)
                                setShowAdvanced(false)
                            }}
                        />
                    )}
                    {scope.kind !== "account" && (
                    <div className="grid gap-6 lg:grid-cols-[1fr_minmax(0,420px)] lg:items-start">
                        <div className="flex flex-col gap-4">
                            <div data-tour="rpc-general">
                                <GeneralOptions
                                    settings={settings}
                                    onPatch={patchSettings}
                                    minReloadSeconds={
                                        scope.kind === "group"
                                            ? 30
                                            : planPresenceRotateMinSecs(
                                                  user?.plan ?? "free",
                                              )
                                    }
                                />
                            </div>
                            <div data-tour="rpc-rich-grid">
                            <ConfigGrid
                                kind="rich"
                                title={t("presence.headers.presences")}
                                subtitle={t("presence.slots.rich", {
                                    count: rich.length,
                                    max: maxSlots,
                                })}
                                configs={rich}
                                maxSlots={maxSlots}
                                staticId={settings.presence_static_id}
                                activeId={
                                    pickedKind === "rich"
                                        ? pickedId
                                        : activeRichScheduleId
                                }
                                mode={settings.presence_mode}
                                onModeChange={(v) =>
                                    handleModeChange("rich", v)
                                }
                                onPick={(id) => {
                                    const c = rich.find((x) => x.id === id)
                                    if (c)
                                        setSelection({
                                            kind: "rich",
                                            mode: "edit",
                                            config: c,
                                        })
                                }}
                                onAdd={() =>
                                    setSelection({
                                        kind: "rich",
                                        mode: "create",
                                    })
                                }
                                onDelete={(id) => handleDelete("rich", id)}
                                onSetStatic={(id) =>
                                    handleSetStatic("rich", id)
                                }
                                onImport={(name, data) =>
                                    handleImport("rich", name, data)
                                }
                                onReorder={handleReorder}
                            />
                            </div>
                            {settings.presence_mode === "schedule" && (
                                <ScheduleBuilder
                                    kind="rich"
                                    configs={rich}
                                    entries={settings.presence_schedule ?? []}
                                    onChange={(e) =>
                                        void patchSettings({
                                            presence_schedule: e,
                                        })
                                    }
                                    timezone={ownerTz}
                                    onTimezoneChange={handleTimezoneChange}
                                />
                            )}
                            <ConfigGrid
                                kind="status"
                                title={t("presence.headers.statuses")}
                                subtitle={t("presence.slots.status", {
                                    count: statusConfigs.length,
                                    max: maxSlots,
                                })}
                                configs={statusConfigs}
                                maxSlots={maxSlots}
                                staticId={settings.status_static_id}
                                activeId={
                                    pickedKind === "status"
                                        ? pickedId
                                        : activeStatusScheduleId
                                }
                                mode={settings.status_mode}
                                onModeChange={(v) =>
                                    handleModeChange("status", v)
                                }
                                onPick={(id) => {
                                    const c = statusConfigs.find(
                                        (x) => x.id === id
                                    )
                                    if (c)
                                        setSelection({
                                            kind: "status",
                                            mode: "edit",
                                            config: c,
                                        })
                                }}
                                onAdd={() =>
                                    setSelection({
                                        kind: "status",
                                        mode: "create",
                                    })
                                }
                                onDelete={(id) => handleDelete("status", id)}
                                onSetStatic={(id) =>
                                    handleSetStatic("status", id)
                                }
                                onImport={(name, data) =>
                                    handleImport("status", name, data)
                                }
                                onReorder={handleReorder}
                            />
                            {settings.status_mode === "schedule" && (
                                <ScheduleBuilder
                                    kind="status"
                                    configs={statusConfigs}
                                    entries={settings.status_schedule ?? []}
                                    onChange={(e) =>
                                        void patchSettings({
                                            status_schedule: e,
                                        })
                                    }
                                    timezone={ownerTz}
                                    onTimezoneChange={handleTimezoneChange}
                                />
                            )}
                            <div
                                data-tour="rpc-preview"
                                className="flex flex-col gap-2 pt-2"
                            >
                                <h2 className="text-sm font-semibold text-muted-foreground">
                                    {t("presence.headers.preview")}
                                </h2>
                                <RpcPreview
                                    config={(() => {
                                        if (
                                            liveRichForm &&
                                            selection?.kind === "rich"
                                        ) {
                                            return {
                                                id: -1,
                                                name:
                                                    liveRichForm.name ||
                                                    t(
                                                        "presence.preview.livePreview"
                                                    ),
                                                data: richToDict(liveRichForm),
                                                created_at: "",
                                            } as PresenceConfig
                                        }
                                        const fallback =
                                            (activeRichScheduleId != null
                                                ? rich.find(
                                                      (c) =>
                                                          c.id ===
                                                          activeRichScheduleId
                                                  )
                                                : undefined) ??
                                            rich.find(
                                                (c) =>
                                                    c.id ===
                                                    settings.presence_static_id
                                            ) ??
                                            rich[0] ??
                                            null
                                        return fallback
                                    })()}
                                />
                            </div>
                        </div>
                        <div
                            ref={editorRef}
                            data-tour="rpc-editor"
                            className="scroll-mt-[calc(var(--header-height)+1rem)] lg:sticky lg:top-[calc(var(--header-height)+1.5rem)] lg:h-[calc(100vh-var(--header-height)-3rem)]"
                        >
                            <PresenceEditor
                                selection={selection}
                                saving={saving}
                                onSave={handleSave}
                                onDelete={handleDelete}
                                onCancel={() => setSelection(null)}
                                onSetStatic={handleSetStatic}
                                isStatic={editorStaticActive}
                                onRichFormChange={setLiveRichForm}
                            />
                        </div>
                    </div>
                    )}
                    {loading && (
                        <p className="text-xs text-muted-foreground">
                            {t("presence.loading")}
                        </p>
                    )}
                </div>
            </div>
            <ShareImportDialog
                isOpen={isShareImportOpen}
                onClose={handleCancelShareImport}
                payload={sharePayload}
                onConfirm={handleConfirmShareImport}
            />
            <ConfirmDialog
                open={pendingDelete !== null}
                onOpenChange={(open) => !open && setPendingDelete(null)}
                destructive
                busy={saving}
                title={t("presence.grid.toasts.deleteConfirm")}
                confirmLabel={t("presence.editor.delete", {
                    defaultValue: "Delete",
                })}
                onConfirm={() => {
                    if (pendingDelete)
                        void performDelete(
                            pendingDelete.kind,
                            pendingDelete.configId
                        )
                }}
            />
        </>
    )
}

export default RichPresencePage
