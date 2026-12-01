import * as React from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import {
    Plus,
    Trash2,
    Inbox,
    Search,
    Link2,
    Star,
    Clock,
    ListFilter,
    X,
    ChevronLeft,
    ChevronRight,
    LayoutList,
    User,
} from "lucide-react"

import { SiteHeader } from "@/components/site-header"
import { RpcPreview } from "@/components/presence/rpc-preview"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Segmented } from "@/components/presence/segmented"
import { LoadingSpinner } from "@/components/loading-spinner"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import { avatarSrcPair } from "@/lib/discord-avatar"
import { useAuth } from "@/lib/auth/context"
import { type PresenceConfig } from "@/lib/api/presence"
import { presenceSourceForScope } from "@/lib/presence-source"
import { useScope as useUrlScope } from "@/lib/scope/scope-context"
import {
    templatesApi,
    type CommunityTemplate,
    type TemplatePage,
    type TemplateSort,
    type TemplateScope,
} from "@/lib/api/templates"
import { ApiError } from "@/lib/api/client"
import { CaptchaDialog } from "@/components/presence/captcha-dialog"

/* ---------- template shape ------------------------------------------------ */

// Card shape the gallery renders. Every entry is community-backed now — the
// old hardcoded preset row is gone in favour of the live library.
interface RpcTemplate {
    key: string
    id: number
    name: string
    data: {
        name: string
        type: number
        details?: string
        details_url?: string
        state?: string
        url?: string
        assets?: {
            large_image?: string
            large_text?: string
            small_image?: string
            small_text?: string
        }
        buttons?: string[]
        metadata?: { button_urls?: string[] }
        party?: { id: string; size: [number, number] }
        timestamps?: { start?: number; end?: number }
    }
    creatorUsername: string
    creatorAvatar: { src: string; fallbackSrc: string } | null
    mine: boolean
    useCount: number
    favouriteCount: number
    favourited: boolean
    moderationStatus: "pending" | "approved" | "flagged"
}

// Creator avatar src+fallback pair. Null only when the account is gone (no
// discord_id); otherwise a stale hash falls back to the default embed avatar.
function creatorAvatar(ct: CommunityTemplate): { src: string; fallbackSrc: string } | null {
    if (!ct.creator_discord_id) return null
    return avatarSrcPair(ct.creator_discord_id, ct.creator_avatar, undefined, 128)
}

function fromCommunity(ct: CommunityTemplate): RpcTemplate {
    return {
        key: `remote_${ct.id}`,
        id: ct.id,
        name: ct.name,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        data: ct.data as any,
        creatorUsername: ct.creator_username,
        creatorAvatar: creatorAvatar(ct),
        mine: ct.mine,
        useCount: ct.use_count,
        favouriteCount: ct.favourite_count,
        favourited: ct.favourited,
        moderationStatus: ct.moderation_status,
    }
}

/* ---------- community templates hook ------------------------------------- */

// Paginated + search/sort/scope-scoped community template hook. Exposes
// `patch` so per-card optimistic updates (favourite toggle, use bump) don't
// require a full refetch.
function useCommunityTemplates(
    page: number,
    search: string,
    sort: TemplateSort,
    scope: TemplateScope
) {
    const { accessToken } = useAuth()
    const [items, setItems] = React.useState<RpcTemplate[]>([])
    const [total, setTotal] = React.useState(0)
    const [totalPages, setTotalPages] = React.useState(1)
    const [loading, setLoading] = React.useState(true)
    const [error, setError] = React.useState<string | null>(null)
    const [nonce, setNonce] = React.useState(0)

    const refresh = React.useCallback(() => setNonce((n) => n + 1), [])

    React.useEffect(() => {
        const token = accessToken()
        if (!token) {
            setItems([])
            setTotal(0)
            setTotalPages(1)
            setLoading(false)
            return
        }
        let cancelled = false
        setLoading(true)
        setError(null)
        templatesApi
            .list(token, { page, search, sort, scope })
            .then((res: TemplatePage) => {
                if (cancelled) return
                setItems(
                    res.items
                        .filter((t) => t.kind === "rich")
                        .map(fromCommunity)
                )
                setTotal(res.total)
                setTotalPages(Math.max(1, res.total_pages))
            })
            .catch((err: unknown) => {
                if (cancelled) return
                setError(
                    err instanceof ApiError
                        ? err.message
                        : "Failed to load templates."
                )
                setItems([])
            })
            .finally(() => {
                if (!cancelled) setLoading(false)
            })
        return () => {
            cancelled = true
        }
    }, [accessToken, page, search, sort, scope, nonce])

    const create = React.useCallback(
        async (
            name: string,
            data: object,
            challengeToken?: string | null
        ): Promise<RpcTemplate> => {
            const token = accessToken()
            if (!token)
                throw new ApiError("unauthenticated", "Not authenticated.", 401)
            const created = await templatesApi.create(
                token,
                { kind: "rich", name, data },
                challengeToken
            )
            refresh()
            return fromCommunity(created)
        },
        [accessToken, refresh]
    )

    const remove = React.useCallback(
        async (id: number) => {
            const token = accessToken()
            if (!token)
                throw new ApiError("unauthenticated", "Not authenticated.", 401)
            await templatesApi.remove(token, id)
            refresh()
        },
        [accessToken, refresh]
    )

    // Shallow per-id merge into the currently-rendered slice.
    const patch = React.useCallback(
        (id: number, next: Partial<RpcTemplate>) => {
            setItems((prev) =>
                prev.map((t) => (t.id === id ? { ...t, ...next } : t))
            )
        },
        []
    )

    // Drop a row from the current slice without a refetch (favourites tab
    // un-star should make the card leave immediately).
    const drop = React.useCallback((id: number) => {
        setItems((prev) => prev.filter((t) => t.id !== id))
        setTotal((n) => Math.max(0, n - 1))
    }, [])

    return {
        items,
        total,
        totalPages,
        loading,
        error,
        create,
        remove,
        refresh,
        patch,
        drop,
    }
}

/* ---------- payload builders --------------------------------------------- */

function payloadFromSlot(slot: PresenceConfig): {
    name: string
    data: Record<string, any>
} {
    const data: Record<string, any> = { ...(slot.data as Record<string, any>) }
    delete data.timestamps
    return { name: slot.name || "Untitled", data }
}

function previewConfigFor(slot: PresenceConfig): PresenceConfig {
    const data: Record<string, any> = { ...(slot.data as Record<string, any>) }
    if (data.type === 2) {
        data.timestamps = {
            start: Date.now() - 45_000,
            end: Date.now() + 135_000,
        }
    } else if (data.type !== 1) {
        data.timestamps = { start: Date.now() - 300_000 }
    }
    return { ...slot, data }
}

// Elapsed offset (15 min – 3 h) for the template preview timer, so the counter
// looks organic instead of always reading a fixed 5:00. Seeded off the template
// id so a given template always shows the same offset — stable across mounts,
// reloads, and the card/zoom/apply views — while still differing per template.
function seededElapsedMs(seed: number): number {
    const min = 15 * 60_000 // 15 minutes
    const max = 3 * 3_600_000 // 3 hours
    // mulberry32 — one deterministic draw in [0,1) from the integer seed.
    let t = (seed >>> 0) + 0x6d2b79f5
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    const rand = ((t ^ (t >>> 14)) >>> 0) / 4294967296
    return Math.floor(min + rand * (max - min))
}

// A template's stored `data` seeded with a synthetic timestamp window so the
// preview timer / progress bar renders. Shared by the card preview, the
// zoom dialog, and apply.
function seededConfig(template: RpcTemplate): PresenceConfig {
    const data: Record<string, any> = { ...template.data }
    if (data.type === 2) {
        data.timestamps = {
            start: Date.now() - 45_000,
            end: Date.now() + 135_000,
        }
    } else if (data.type !== 1) {
        data.timestamps = { start: Date.now() - seededElapsedMs(template.id) }
    }
    return {
        id: -1,
        name: template.name,
        data,
        created_at: "",
    } as PresenceConfig
}

/* ---------- content-derived tags + labels -------------------------------- */

function activityLabel(type: number): string {
    switch (type) {
        case 0:
            return "playing"
        case 1:
            return "streaming"
        case 2:
            return "listening"
        case 3:
            return "watching"
        case 5:
            return "competing"
        default:
            return "activity"
    }
}

function initialsFrom(name: string): string {
    const trimmed = name.trim()
    if (!trimmed) return "?"
    const parts = trimmed.split(/\s+/)
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function formatCount(n: number): string {
    if (n >= 1_000_000)
        return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`
    if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}K`
    return String(n)
}

/* ---------- new-template dialog ------------------------------------------ */

function NewTemplateDialog({
    open,
    onOpenChange,
    onCreate,
}: {
    open: boolean
    onOpenChange: (open: boolean) => void
    onCreate: (
        payload: { name: string; data: Record<string, any> },
        challengeToken: string
    ) => Promise<void>
}) {
    const { t } = useTranslation()
    const { accessToken } = useAuth()
    const urlScope = useUrlScope()
    const src = React.useMemo(() => presenceSourceForScope(urlScope), [urlScope])
    const [slots, setSlots] = React.useState<PresenceConfig[] | null>(null)
    const [loading, setLoading] = React.useState(false)
    const [saving, setSaving] = React.useState(false)
    const [error, setError] = React.useState<string | null>(null)
    const [selectedId, setSelectedId] = React.useState<number | null>(null)
    const [captchaOpen, setCaptchaOpen] = React.useState(false)

    React.useEffect(() => {
        if (!open) {
            setSelectedId(null)
            return
        }
        const token = accessToken()
        if (!token) {
            setSlots([])
            return
        }
        let cancelled = false
        setLoading(true)
        setError(null)
        src
            .list(token, "rich")
            .then((list) => {
                if (cancelled) return
                setSlots(list)
                if (list.length > 0) setSelectedId(list[0].id)
            })
            .catch((err: unknown) => {
                if (cancelled) return
                setError(
                    err instanceof ApiError
                        ? err.message
                        : t("presence.templates.newTpl.loadFail", {
                              defaultValue: "Couldn't load your slots.",
                          })
                )
                setSlots([])
            })
            .finally(() => {
                if (!cancelled) setLoading(false)
            })
        return () => {
            cancelled = true
        }
    }, [open, src, accessToken, t])

    const selected = React.useMemo(
        () => slots?.find((s) => s.id === selectedId) ?? null,
        [slots, selectedId]
    )

    const handleSave = () => {
        if (!selected || saving) return
        setCaptchaOpen(true)
    }

    const executeSave = async (challengeToken: string) => {
        if (!selected) return
        setSaving(true)
        try {
            await onCreate(payloadFromSlot(selected), challengeToken)
            onOpenChange(false)
        } catch (err) {
            let message: string
            if (err instanceof ApiError) {
                switch (err.code) {
                    case "duplicate_template":
                        message = t("presence.templates.newTpl.errDuplicate", {
                            defaultValue:
                                "That template already exists in the community pool — pick a different slot or tweak this one first.",
                        })
                        break
                    case "limit_reached":
                        message = t("presence.templates.newTpl.errLimit", {
                            defaultValue:
                                "You've hit the max of 5 templates. Delete one before adding another.",
                        })
                        break
                    default:
                        message = err.message
                }
            } else {
                message = t("presence.templates.newTpl.errGeneric", {
                    defaultValue: "Couldn't save the template.",
                })
            }
            setError(message)
        } finally {
            setSaving(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="border border-border bg-card p-6 sm:max-w-4xl max-h-[90dvh] flex flex-col">
                <DialogHeader className="gap-1.5 text-left">
                    <DialogTitle className="text-xl font-bold">
                        {t("presence.templates.newTpl.title", {
                            defaultValue: "Create a new template",
                        })}
                    </DialogTitle>
                    <DialogDescription className="text-sm text-muted-foreground">
                        {t("presence.templates.newTpl.desc", {
                            defaultValue:
                                "Pick one of your Rich Presence slots — it'll be shared to the community library so anyone can apply it.",
                        })}
                    </DialogDescription>
                </DialogHeader>

                <div className="mt-2 grid min-h-0 flex-1 grid-cols-1 gap-6 overflow-y-auto sm:grid-cols-[minmax(0,1fr)_minmax(0,340px)]">
                    <div className="flex min-h-[180px] flex-col gap-2 sm:min-h-[260px]">
                        <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                            {t("presence.templates.newTpl.slotsLabel", {
                                defaultValue: "Your slots",
                            })}
                        </span>

                        {loading && (
                            <div className="flex flex-1 items-center justify-center rounded-lg border border-border text-xs text-muted-foreground/60">
                                {t("presence.templates.newTpl.loading", {
                                    defaultValue: "Loading slots…",
                                })}
                            </div>
                        )}

                        {!loading && error && (
                            <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                                {error}
                            </div>
                        )}

                        {!loading && !error && slots && slots.length === 0 && (
                            <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-muted/30 p-6 text-center">
                                <Inbox className="size-6 text-muted-foreground/40" />
                                <p className="text-sm text-muted-foreground">
                                    {t("presence.templates.newTpl.empty", {
                                        defaultValue:
                                            "You haven't created any Rich Presence slots yet.",
                                    })}
                                </p>
                                <p className="text-xs text-muted-foreground/60">
                                    {t("presence.templates.newTpl.emptyHint", {
                                        defaultValue:
                                            "Head over to Rich Presence to create your first one.",
                                    })}
                                </p>
                            </div>
                        )}

                        {!loading && !error && slots && slots.length > 0 && (
                            <div className="max-h-[200px] overflow-y-auto rounded-lg border border-border bg-muted/20 sm:max-h-[320px]">
                                {slots.map((slot) => {
                                    const isActive = selectedId === slot.id
                                    const data = slot.data as Record<
                                        string,
                                        any
                                    >
                                    const subtitle =
                                        (data.details as string | undefined) ??
                                        (data.state as string | undefined) ??
                                        ""
                                    return (
                                        <button
                                            key={slot.id}
                                            type="button"
                                            onClick={() =>
                                                setSelectedId(slot.id)
                                            }
                                            className={cn(
                                                "group/slot relative flex w-full cursor-pointer items-center gap-3 border-b border-border/60 py-3 pr-3 pl-4 text-left transition-colors last:border-b-0",
                                                isActive
                                                    ? "bg-primary/10"
                                                    : "hover:bg-muted/40"
                                            )}
                                        >
                                            <span
                                                aria-hidden
                                                className={cn(
                                                    "absolute top-0 left-0 h-full w-[2px] bg-primary transition-opacity",
                                                    isActive
                                                        ? "opacity-100"
                                                        : "opacity-0"
                                                )}
                                            />
                                            <span
                                                className={cn(
                                                    "w-[72px] shrink-0 font-mono text-[10px] tracking-[0.18em] uppercase transition-colors",
                                                    isActive
                                                        ? "text-foreground"
                                                        : "text-muted-foreground/60"
                                                )}
                                            >
                                                {activityLabel(
                                                    typeof data.type ===
                                                        "number"
                                                        ? data.type
                                                        : 0
                                                )}
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <div
                                                    className={cn(
                                                        "truncate text-sm font-medium transition-colors",
                                                        isActive
                                                            ? "text-foreground"
                                                            : "text-muted-foreground group-hover/slot:text-foreground"
                                                    )}
                                                >
                                                    {slot.name}
                                                </div>
                                                {subtitle && (
                                                    <div className="mt-0.5 truncate text-[11px] text-muted-foreground/60">
                                                        {subtitle}
                                                    </div>
                                                )}
                                            </div>
                                        </button>
                                    )
                                })}
                            </div>
                        )}

                        {!loading && !error && !slots && (
                            <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-border text-xs text-muted-foreground/50">
                                {t("presence.templates.newTpl.loading", {
                                    defaultValue: "Loading slots…",
                                })}
                            </div>
                        )}
                    </div>

                    <div className="flex flex-col gap-2">
                        <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                            {t("presence.templates.newTpl.previewLabel", {
                                defaultValue: "Preview",
                            })}
                        </span>
                        <div className="flex min-h-[180px] items-center justify-center rounded-2xl border border-border bg-muted/30 p-4 sm:min-h-[260px]">
                            {selected ? (
                                <div className="w-full">
                                    <RpcPreview
                                        config={previewConfigFor(selected)}
                                    />
                                </div>
                            ) : (
                                <p className="text-center text-xs text-muted-foreground/60">
                                    {t(
                                        "presence.templates.newTpl.previewEmpty",
                                        {
                                            defaultValue:
                                                "Pick a slot to preview it here.",
                                        }
                                    )}
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                <DialogFooter className="mt-4 gap-2 sm:gap-2">
                    <Button
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                        disabled={saving}
                    >
                        {t("presence.editor.cancel", {
                            defaultValue: "Cancel",
                        })}
                    </Button>
                    <Button onClick={handleSave} disabled={!selected || saving}>
                        {saving
                            ? t("presence.templates.newTpl.saving", {
                                  defaultValue: "Saving…",
                              })
                            : t("presence.templates.newTpl.save", {
                                  defaultValue: "Save as template",
                              })}
                    </Button>
                </DialogFooter>
            </DialogContent>
            <CaptchaDialog
                open={captchaOpen}
                onOpenChange={setCaptchaOpen}
                onSuccess={executeSave}
            />
        </Dialog>
    )
}

/* ---------- zoom preview dialog ------------------------------------------ */

function PreviewDialog({
    template,
    open,
    applying,
    onApply,
    onOpenChange,
}: {
    template: RpcTemplate | null
    open: boolean
    applying: boolean
    onApply: () => void
    onOpenChange: (open: boolean) => void
}) {
    const { t } = useTranslation()
    const config = React.useMemo(
        () => (template ? seededConfig(template) : null),
        [template]
    )

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="border border-border bg-card p-6 sm:max-w-md">
                <DialogHeader className="gap-1 text-left">
                    <DialogTitle className="truncate text-lg font-bold">
                        {template?.name ??
                            t("presence.templates.previewHeader", {
                                defaultValue: "Preview",
                            })}
                    </DialogTitle>
                    {template && (
                        <DialogDescription className="text-xs text-muted-foreground">
                            {t("presence.templates.byUser", {
                                user: template.creatorUsername,
                                defaultValue: `by ${template.creatorUsername}`,
                            })}
                        </DialogDescription>
                    )}
                </DialogHeader>
                <div className="mt-2">
                    {config && <RpcPreview config={config} />}
                </div>
                <DialogFooter className="mt-4 gap-2 sm:gap-2">
                    <Button
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                        disabled={applying}
                    >
                        {t("presence.editor.cancel", {
                            defaultValue: "Cancel",
                        })}
                    </Button>
                    <Button onClick={onApply} disabled={applying}>
                        {applying
                            ? t("presence.templates.saving", {
                                  defaultValue: "Saving…",
                              })
                            : t("presence.templates.applyCta", {
                                  defaultValue: "Use Template",
                              })}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

/* ---------- template card ------------------------------------------------ */

function TemplateCard({
    template,
    applying,
    onApply,
    onShare,
    onToggleFavourite,
    onDelete,
}: {
    template: RpcTemplate
    applying: boolean
    onApply: () => void
    onShare: () => void
    onToggleFavourite: () => void
    onDelete?: () => void
}) {
    const { t } = useTranslation()
    const config = React.useMemo(() => seededConfig(template), [template])

    return (
        <div className="group/card flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition-colors hover:border-foreground/25">
            {/* Preview — fixed height so all cards align */}
            <div className="relative flex h-[260px] items-center justify-center overflow-hidden border-b border-border bg-muted/20 p-3">
                <div className="pointer-events-none w-full">
                    <RpcPreview config={config} />
                </div>

                {template.moderationStatus === "flagged" && (
                    <span className="absolute top-4 left-4 inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-400/15 px-2 py-0.5 text-[11px] font-medium text-amber-400 backdrop-blur-sm">
                        {t("presence.templates.underReview", {
                            defaultValue: "Under review",
                        })}
                    </span>
                )}
            </div>

            {/* Info — creator + stats */}
            <div className="flex items-center gap-3 border-b border-border/60 px-4 py-3">
                <Avatar size="lg">
                    {template.creatorAvatar && (
                        <AvatarImage
                            {...template.creatorAvatar}
                            alt={template.creatorUsername}
                        />
                    )}
                    <AvatarFallback>
                        {initialsFrom(template.creatorUsername)}
                    </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                        <div className="truncate text-sm leading-tight font-bold">
                            {template.name}
                        </div>
                        <div className="truncate text-xs text-muted-foreground">
                            @{template.creatorUsername}
                        </div>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                            <Clock className="size-3" />
                            <span className="tabular-nums">
                                {formatCount(template.useCount)}
                            </span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                            <Star className="size-3" />
                            <span className="tabular-nums">
                                {formatCount(template.favouriteCount)}
                            </span>
                        </span>
                    </div>
                </div>
                {onDelete && (
                    <button
                        type="button"
                        onClick={onDelete}
                        title={t("presence.templates.delete", {
                            defaultValue: "Delete",
                        })}
                        aria-label={t("presence.templates.delete", {
                            defaultValue: "Delete",
                        })}
                        className="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground/80 transition-all hover:bg-destructive/10 hover:text-destructive"
                    >
                        <Trash2 className="size-4" />
                    </button>
                )}
            </div>

            {/* Footer — actions */}
            <div className="flex items-center gap-1.5 px-4 py-3">
                <Button
                    size="sm"
                    onClick={onApply}
                    disabled={applying}
                    className="flex-1"
                >
                    {applying
                        ? t("presence.templates.saving", {
                              defaultValue: "Saving…",
                          })
                        : t("presence.templates.applyCta", {
                              defaultValue: "Use Template",
                          })}
                </Button>
                <Button
                    variant="outline"
                    size="icon"
                    className="size-8 shrink-0"
                    onClick={onShare}
                    title={t("presence.templates.share.button", {
                        defaultValue: "Copy share link",
                    })}
                    aria-label={t("presence.templates.share.button", {
                        defaultValue: "Copy share link",
                    })}
                >
                    <Link2 className="size-3.5" />
                </Button>
                <Button
                    variant="outline"
                    size="icon"
                    className={cn(
                        "size-8 shrink-0",
                        template.favourited && "text-amber-400"
                    )}
                    onClick={onToggleFavourite}
                    aria-pressed={template.favourited}
                    title={
                        template.favourited
                            ? t("presence.templates.unfavourite", {
                                  defaultValue: "Remove from favourites",
                              })
                            : t("presence.templates.favourite", {
                                  defaultValue: "Add to favourites",
                              })
                    }
                    aria-label={
                        template.favourited
                            ? t("presence.templates.unfavourite", {
                                  defaultValue: "Remove from favourites",
                              })
                            : t("presence.templates.favourite", {
                                  defaultValue: "Add to favourites",
                              })
                    }
                >
                    <Star
                        className={cn(
                            "size-3.5",
                            template.favourited && "fill-current"
                        )}
                    />
                </Button>
            </div>
        </div>
    )
}

/* ---------- shared-template query param ---------------------------------- */

function useSharedTemplateParam(): [
    number | null,
    (id: number | null) => void,
] {
    const readInitial = (): number | null => {
        if (typeof window === "undefined") return null
        const raw = new URLSearchParams(window.location.search).get("template")
        if (!raw) return null
        const n = Number(raw)
        return Number.isFinite(n) && n > 0 ? Math.trunc(n) : null
    }
    const [id, setIdState] = React.useState<number | null>(readInitial)

    const setId = React.useCallback((next: number | null) => {
        setIdState(next)
        if (typeof window === "undefined") return
        const url = new URL(window.location.href)
        if (next === null) url.searchParams.delete("template")
        else url.searchParams.set("template", String(next))
        window.history.replaceState({}, "", url.toString())
    }, [])

    return [id, setId]
}

/* ---------- page --------------------------------------------------------- */

const SORT_OPTIONS: TemplateSort[] = [
    "most_used",
    "most_starred",
    "newest",
    "oldest",
    "name",
]

export function TemplatesPage() {
    const { t } = useTranslation()
    const { accessToken } = useAuth()
    const urlScope = useUrlScope()
    const presenceSrc = React.useMemo(
        () => presenceSourceForScope(urlScope),
        [urlScope],
    )
    const [applyingKey, setApplyingKey] = React.useState<string | null>(null)
    const [dialogOpen, setDialogOpen] = React.useState(false)
    const [previewTpl, setPreviewTpl] = React.useState<RpcTemplate | null>(null)
    const [deleteTpl, setDeleteTpl] = React.useState<RpcTemplate | null>(null)

    const [searchInput, setSearchInput] = React.useState("")
    const [search, setSearch] = React.useState("")
    const [sort, setSort] = React.useState<TemplateSort>("most_used")
    const [scope, setScope] = React.useState<TemplateScope>("all")
    const [page, setPage] = React.useState(1)

    React.useEffect(() => {
        const handle = window.setTimeout(
            () => setSearch(searchInput.trim()),
            300
        )
        return () => window.clearTimeout(handle)
    }, [searchInput])

    // Any filter change resets to page 1.
    React.useEffect(() => {
        setPage(1)
    }, [search, sort, scope])

    const {
        items,
        totalPages,
        loading,
        error,
        create,
        remove,
        patch,
        drop,
    } = useCommunityTemplates(page, search, sort, scope)

    // Shared-link handling: fetch the referenced template and pop the preview
    // dialog. Cleared once shown so the URL doesn't stay pinned.
    const [sharedId, setSharedId] = useSharedTemplateParam()
    React.useEffect(() => {
        if (sharedId === null) return
        const token = accessToken()
        if (!token) return
        let cancelled = false
        templatesApi
            .get(token, sharedId)
            .then((ct) => {
                if (cancelled) return
                if (ct.kind !== "rich") {
                    setSharedId(null)
                    return
                }
                setPreviewTpl(fromCommunity(ct))
                setSharedId(null)
            })
            .catch((err: unknown) => {
                if (cancelled) return
                setSharedId(null)
                if (err instanceof ApiError && err.status === 404) {
                    toast.error(
                        t("presence.templates.shared.missing", {
                            defaultValue:
                                "That shared template is no longer available.",
                        })
                    )
                }
            })
        return () => {
            cancelled = true
        }
    }, [sharedId, accessToken, setSharedId, t])

    const mineCount = React.useMemo(
        () => items.filter((x) => x.mine).length,
        [items]
    )

    const handleShare = React.useCallback(
        async (id: number) => {
            const url = `${window.location.origin}${window.location.pathname}?template=${id}`
            try {
                await navigator.clipboard.writeText(url)
                toast.success(
                    t("presence.templates.share.copied", {
                        defaultValue: "Share link copied to clipboard.",
                    })
                )
            } catch {
                toast.info(url)
            }
        },
        [t]
    )

    const handleToggleFavourite = React.useCallback(
        async (tpl: RpcTemplate) => {
            const token = accessToken()
            if (!token) return
            const next = !tpl.favourited
            // Optimistic flip.
            patch(tpl.id, {
                favourited: next,
                favouriteCount: Math.max(
                    0,
                    tpl.favouriteCount + (next ? 1 : -1)
                ),
            })
            try {
                const res = next
                    ? await templatesApi.favourite(token, tpl.id)
                    : await templatesApi.unfavourite(token, tpl.id)
                // On the favourites tab, un-starring should remove the card.
                if (!next && scope === "favourites") {
                    drop(tpl.id)
                    return
                }
                patch(tpl.id, {
                    favourited: res.favourited,
                    favouriteCount: res.favourite_count,
                })
            } catch (err) {
                // Roll back the optimistic flip.
                patch(tpl.id, {
                    favourited: tpl.favourited,
                    favouriteCount: tpl.favouriteCount,
                })
                toast.error(
                    err instanceof ApiError
                        ? err.message
                        : t("presence.templates.favouriteFail", {
                              defaultValue: "Couldn't update favourite.",
                          })
                )
            }
        },
        [accessToken, patch, drop, scope, t]
    )

    const handleApply = React.useCallback(
        async (tpl: RpcTemplate): Promise<boolean> => {
            const token = accessToken()
            if (!token) return false
            setApplyingKey(tpl.key)
            const finalData = { ...tpl.data } as Record<string, any>
            delete finalData.timestamps
            try {
                await presenceSrc.create(token, {
                    kind: "rich",
                    name: tpl.name,
                    data: finalData,
                })
                // Best-effort use bump — a failure here shouldn't shadow the success.
                templatesApi
                    .markUsed(token, tpl.id)
                    .then((res) => patch(tpl.id, { useCount: res.use_count }))
                    .catch(() => {})
                toast.success(
                    t("presence.grid.toasts.templateAdded", {
                        defaultValue: "Saved to your slots.",
                    })
                )
                return true
            } catch (err) {
                const msg =
                    err instanceof ApiError
                        ? err.message
                        : t("presence.grid.toasts.templateFailed", {
                              defaultValue: "Couldn't save that template.",
                          })
                toast.error(msg)
                return false
            } finally {
                setApplyingKey(null)
            }
        },
        [accessToken, presenceSrc, patch, t]
    )

    const handleDelete = React.useCallback(
        async (tpl: RpcTemplate) => {
            try {
                await remove(tpl.id)
                toast.success(
                    t("presence.templates.deleted", {
                        defaultValue: "Template removed.",
                    })
                )
            } catch (err) {
                toast.error(
                    err instanceof ApiError
                        ? err.message
                        : t("presence.templates.deleteFail", {
                              defaultValue: "Couldn't delete template.",
                          })
                )
            }
        },
        [remove, t]
    )

    const showEmpty = !loading && !error && items.length === 0

    return (
        <>
            <SiteHeader title={t("presence.templates.title")} />
            <div className="flex flex-1 flex-col">
                <div className="@container/main flex flex-1 flex-col gap-4 px-4 py-4 md:gap-6 md:px-6 md:py-6">
                    {/* Toolbar — search + sort + create */}
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground/50" />
                            <Input
                                type="search"
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                placeholder={t(
                                    "presence.templates.searchPlaceholder",
                                    {
                                        defaultValue: "Search templates…",
                                    }
                                )}
                                className="h-11 pr-10 pl-10 text-sm"
                            />
                            {searchInput && (
                                <button
                                    type="button"
                                    onClick={() => setSearchInput("")}
                                    aria-label={t(
                                        "presence.templates.searchClear",
                                        { defaultValue: "Clear search" }
                                    )}
                                    className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 place-items-center rounded-md text-muted-foreground/60 transition-colors hover:bg-muted hover:text-foreground"
                                >
                                    <X className="size-4" />
                                </button>
                            )}
                        </div>

                        <Select
                            value={sort}
                            onValueChange={(v) => setSort(v as TemplateSort)}
                        >
                            <SelectTrigger className="h-11 w-full gap-2 data-[size=default]:h-11 sm:w-[190px]">
                                <ListFilter className="size-4 text-muted-foreground" />
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {SORT_OPTIONS.map((opt) => (
                                    <SelectItem key={opt} value={opt}>
                                        {t(`presence.templates.sort.${opt}`, {
                                            defaultValue: opt,
                                        })}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <Button
                            onClick={() => setDialogOpen(true)}
                            disabled={mineCount >= 5 && scope === "mine"}
                            className="h-11 gap-1.5"
                        >
                            <Plus className="size-4" />
                            {t("presence.templates.newTpl.button", {
                                defaultValue: "Create Template",
                            })}
                        </Button>
                    </div>

                    {/* Panel — tabs + grid */}
                    <div className="flex flex-col gap-5 rounded-2xl border border-border bg-card/40 p-4 md:p-5">
                        <Segmented
                            value={scope}
                            onChange={(v) => setScope(v as TemplateScope)}
                            className="h-11 p-1"
                            options={[
                                {
                                    value: "all",
                                    label: t("presence.templates.tabs.all", {
                                        defaultValue: "All Templates",
                                    }),
                                    icon: LayoutList,
                                },
                                {
                                    value: "mine",
                                    label: t("presence.templates.tabs.mine", {
                                        defaultValue: "My Templates",
                                    }),
                                    icon: User,
                                },
                                {
                                    value: "favourites",
                                    label: t(
                                        "presence.templates.tabs.favourites",
                                        { defaultValue: "Favourite" },
                                    ),
                                    icon: Star,
                                },
                            ]}
                        />

                        {loading && (
                            <div className="flex items-center justify-center py-24">
                                <LoadingSpinner size={48} />
                            </div>
                        )}

                        {!loading && error && (
                            <div className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                                {error}
                            </div>
                        )}

                        {showEmpty && (
                            <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border py-16 text-center">
                                <Inbox className="size-8 text-muted-foreground/40" />
                                <p className="text-sm text-muted-foreground">
                                    {scope === "favourites"
                                        ? t("presence.templates.emptyFav", {
                                              defaultValue:
                                                  "You haven't favourited any templates yet.",
                                          })
                                        : scope === "mine"
                                          ? t("presence.templates.emptyMine", {
                                                defaultValue:
                                                    "You haven't created any templates yet.",
                                            })
                                          : search
                                            ? t(
                                                  "presence.templates.noMatches",
                                                  {
                                                      query: search,
                                                      defaultValue: `No templates matching "${search}".`,
                                                  }
                                              )
                                            : t("presence.templates.emptyAll", {
                                                  defaultValue:
                                                      "No templates in the library yet.",
                                              })}
                                </p>
                                {scope !== "favourites" && (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setDialogOpen(true)}
                                    >
                                        <Plus className="size-4" />
                                        {t("presence.templates.newTpl.button", {
                                            defaultValue: "Create Template",
                                        })}
                                    </Button>
                                )}
                            </div>
                        )}

                        {!loading && !error && items.length > 0 && (
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                                {items.map((tpl) => (
                                    <TemplateCard
                                        key={tpl.key}
                                        template={tpl}
                                        applying={applyingKey === tpl.key}
                                        onApply={() => handleApply(tpl)}
                                        onShare={() => handleShare(tpl.id)}
                                        onToggleFavourite={() =>
                                            handleToggleFavourite(tpl)
                                        }
                                        onDelete={
                                            tpl.mine && scope === "mine"
                                                ? () => setDeleteTpl(tpl)
                                                : undefined
                                        }
                                    />
                                ))}
                            </div>
                        )}

                        {/* Pagination */}
                        {totalPages > 1 && (
                            <div className="flex items-center justify-between gap-2 pt-1">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setPage((p) => Math.max(1, p - 1))
                                    }
                                    disabled={page <= 1 || loading}
                                    className={cn(
                                        "flex h-9 items-center gap-1 rounded-md border border-border bg-card px-3 text-sm transition-colors",
                                        "hover:border-foreground/30 hover:bg-muted",
                                        "disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-border disabled:hover:bg-card"
                                    )}
                                >
                                    <ChevronLeft className="size-4" />
                                    {t("presence.templates.prev", {
                                        defaultValue: "Prev",
                                    })}
                                </button>
                                <span className="text-xs text-muted-foreground tabular-nums">
                                    {t("presence.templates.pageOf", {
                                        page,
                                        total: totalPages,
                                        defaultValue: `Page ${page} of ${totalPages}`,
                                    })}
                                </span>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setPage((p) =>
                                            Math.min(totalPages, p + 1)
                                        )
                                    }
                                    disabled={page >= totalPages || loading}
                                    className={cn(
                                        "flex h-9 items-center gap-1 rounded-md border border-border bg-card px-3 text-sm transition-colors",
                                        "hover:border-foreground/30 hover:bg-muted",
                                        "disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-border disabled:hover:bg-card"
                                    )}
                                >
                                    {t("presence.templates.next", {
                                        defaultValue: "Next",
                                    })}
                                    <ChevronRight className="size-4" />
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <NewTemplateDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                onCreate={async ({ name, data }, challengeToken) => {
                    await create(name, data, challengeToken)
                    toast.success(
                        t("presence.templates.created", {
                            defaultValue: "Template shared with the community.",
                        })
                    )
                }}
            />

            <PreviewDialog
                template={previewTpl}
                open={previewTpl !== null}
                applying={previewTpl !== null && applyingKey === previewTpl.key}
                onApply={() => {
                    if (!previewTpl) return
                    void handleApply(previewTpl).then((ok) => {
                        if (ok) setPreviewTpl(null)
                    })
                }}
                onOpenChange={(o) => {
                    if (!o) setPreviewTpl(null)
                }}
            />

            <Dialog
                open={deleteTpl !== null}
                onOpenChange={(o) => !o && setDeleteTpl(null)}
            >
                <DialogContent className="border border-border bg-card p-6 sm:max-w-md">
                    <DialogHeader className="gap-1.5 text-left">
                        <DialogTitle className="text-xl font-bold">
                            {t("presence.templates.deleteConfirm.title", {
                                defaultValue: "Delete this template?",
                            })}
                        </DialogTitle>
                        <DialogDescription className="text-sm text-muted-foreground">
                            {t("presence.templates.deleteConfirm.desc", {
                                name: deleteTpl?.name ?? "",
                                defaultValue:
                                    "This removes it from the community library for everyone. This action cannot be undone.",
                            })}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="mt-4 gap-2 sm:gap-2">
                        <Button
                            variant="outline"
                            onClick={() => setDeleteTpl(null)}
                        >
                            {t("presence.editor.cancel", {
                                defaultValue: "Cancel",
                            })}
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={() => {
                                if (deleteTpl) {
                                    void handleDelete(deleteTpl)
                                    setDeleteTpl(null)
                                }
                            }}
                        >
                            {t("presence.templates.delete", {
                                defaultValue: "Delete",
                            })}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    )
}

export default TemplatesPage
