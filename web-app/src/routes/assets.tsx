import * as React from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { Copy, ImagePlus, Loader2, Trash2 } from "lucide-react"

import { SiteHeader } from "@/components/site-header"
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog"
import { ImageUploadCropDialog } from "@/components/presence/image-upload-crop-dialog"
import { cn } from "@/lib/utils"
import { useAuth } from "@/lib/auth/context"
import { assetsApi, type UserAsset } from "@/lib/api/assets"
import { ApiError } from "@/lib/api/client"
import {
    planAssetStorageBytes,
    planAssetMaxFileBytes,
    type PlanId,
} from "@/lib/pricing/data"

const ALLOWED_EXTS = ["png", "jpg", "jpeg", "webp", "gif"] as const

/* ---------- formatters --------------------------------------------------- */

function prettyBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function relativeTime(
    iso: string,
    now: number,
    t: (k: string, o?: Record<string, unknown>) => string
): string {
    const timeMs = new Date(iso).getTime()
    if (!Number.isFinite(timeMs)) return ""
    const diff = Math.max(0, now - timeMs)
    const s = Math.floor(diff / 1000)
    if (s < 60)
        return t("assets.time.seconds", { count: s, defaultValue: `${s}s ago` })
    const m = Math.floor(s / 60)
    if (m < 60)
        return t("assets.time.minutes", { count: m, defaultValue: `${m}m ago` })
    const h = Math.floor(m / 60)
    if (h < 24)
        return t("assets.time.hours", { count: h, defaultValue: `${h}h ago` })
    const d = Math.floor(h / 24)
    return t("assets.time.days", { count: d, defaultValue: `${d}d ago` })
}

/* ---------- error → friendly toast --------------------------------------- */

function toastForError(
    err: unknown,
    t: (k: string, o?: Record<string, unknown>) => string
) {
    if (err instanceof ApiError) {
        switch (err.code) {
            case "limit_reached":
                return toast.error(
                    t("assets.errors.limitReached", {
                        defaultValue:
                            "Storage full — delete an asset to free up space.",
                    })
                )
            case "invalid_image":
                return toast.error(
                    t("assets.errors.invalidImage", {
                        defaultValue:
                            "Only PNG, JPEG, WebP, or GIF images are allowed.",
                    })
                )
            case "payload_too_large":
                return toast.error(
                    t("assets.errors.tooLarge", {
                        defaultValue: "Image too large for your plan.",
                    })
                )
            case "empty_upload":
            case "missing_file":
            case "invalid_upload":
                return toast.error(
                    t("assets.errors.invalidUpload", {
                        defaultValue:
                            "Couldn't read the upload — try a different file.",
                    })
                )
            case "upstream_storage":
                return toast.error(
                    t("assets.errors.storage", {
                        defaultValue:
                            "Storage service is down. Try again in a minute.",
                    })
                )
            default:
                return toast.error(
                    err.message ||
                        t("assets.errors.generic", {
                            defaultValue: "Something went wrong.",
                        })
                )
        }
    }
    toast.error(
        t("assets.errors.generic", { defaultValue: "Something went wrong." })
    )
}

/* ---------- page --------------------------------------------------------- */

export default function AssetsPage() {
    const { t } = useTranslation()
    const { accessToken, user } = useAuth()

    const [items, setItems] = React.useState<UserAsset[]>([])
    const [loading, setLoading] = React.useState(true)
    const [error, setError] = React.useState<string | null>(null)
    const [dragging, setDragging] = React.useState(false)
    const inputRef = React.useRef<HTMLInputElement | null>(null)

    const [cropFile, setCropFile] = React.useState<File | null>(null)
    const [cropDialogOpen, setCropDialogOpen] = React.useState(false)
    const [deleteItemId, setDeleteItemId] = React.useState<number | null>(null)

    // Refresh clock for relative timestamps — repaint every 30s so "3m ago"
    // ticks over without needing state on every card.
    const [now, setNow] = React.useState(() => Date.now())
    React.useEffect(() => {
        const h = window.setInterval(() => setNow(Date.now()), 30_000)
        return () => window.clearInterval(h)
    }, [])

    React.useEffect(() => {
        const token = accessToken()
        if (!token) {
            setItems([])
            setLoading(false)
            return
        }
        let cancelled = false
        setLoading(true)
        setError(null)
        assetsApi
            .list(token)
            .then((rows) => {
                if (!cancelled) setItems(rows)
            })
            .catch((err) => {
                if (cancelled) return
                setError(err instanceof Error ? err.message : String(err))
                setItems([])
            })
            .finally(() => {
                if (!cancelled) setLoading(false)
            })
        return () => {
            cancelled = true
        }
    }, [accessToken])

    const plan: PlanId = user?.plan ?? "free"
    const quota = planAssetStorageBytes(plan)
    const maxFile = planAssetMaxFileBytes(plan)
    const usedBytes = items.reduce((sum, a) => sum + a.bytes, 0)
    const canUpload = usedBytes < quota

    const validateFile = (file: File): boolean => {
        if (file.size > maxFile) {
            toast.error(
                t("assets.errors.tooLarge", {
                    max: prettyBytes(maxFile),
                    defaultValue: `Image too large. Max ${prettyBytes(maxFile)}.`,
                })
            )
            return false
        }
        if (!file.type.startsWith("image/")) {
            toast.error(
                t("assets.errors.invalidImage", {
                    defaultValue:
                        "Only PNG, JPEG, WebP, or GIF images are allowed.",
                })
            )
            return false
        }
        if (usedBytes + file.size > quota) {
            toast.error(
                t("assets.errors.limitReached", {
                    defaultValue:
                        "Storage full — delete an asset to free up space.",
                })
            )
            return false
        }
        return true
    }

    const handleFilesFromInput = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (file && validateFile(file)) {
            setCropFile(file)
            setCropDialogOpen(true)
        }
        // Reset so the same file can be re-selected after a failure.
        e.target.value = ""
    }

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault()
        setDragging(false)
        if (!canUpload) return
        const file = e.dataTransfer.files?.[0]
        if (file && validateFile(file)) {
            setCropFile(file)
            setCropDialogOpen(true)
        }
    }

    const handleCropSuccess = (_url: string, asset?: UserAsset) => {
        if (asset) {
            setItems((prev) => {
                if (prev.some((a) => a.id === asset.id)) return prev
                return [asset, ...prev]
            })
        }
    }

    const handleCopy = async (url: string) => {
        try {
            await navigator.clipboard.writeText(url)
            toast.success(
                t("assets.toast.copied", { defaultValue: "URL copied." })
            )
        } catch {
            toast.info(t("assets.toast.copyFailed", { defaultValue: url }))
        }
    }

    const handleDelete = async (id: number) => {
        const token = accessToken()
        if (!token) return
        // Optimistic remove — reinstate on failure.
        const prev = items
        setItems((list) => list.filter((a) => a.id !== id))
        try {
            await assetsApi.remove(token, id)
            toast.success(
                t("assets.toast.deleted", { defaultValue: "Deleted." })
            )
        } catch (err) {
            setItems(prev)
            toastForError(err, t)
        }
    }

    return (
        <>
            <SiteHeader title={t("assets.title", { defaultValue: "Assets" })} />
            <div className="flex flex-1 flex-col">
                <div className="@container/main flex flex-1 flex-col gap-4 px-4 py-4 md:gap-6 md:px-6 md:py-6">
                    {/* Header ------------------------------------------------------ */}
                    <div className="flex flex-col gap-2">
                        <h1 className="text-3xl font-bold">
                            {t("assets.title", { defaultValue: "Assets" })}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            {t("assets.subtitle", {
                                defaultValue:
                                    "Your own image assets, hosted on our CDN. Use them in rich presence templates or anywhere else.",
                            })}
                        </p>
                    </div>

                    {/* Upload zone ------------------------------------------------- */}
                    <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-baseline gap-2">
                                <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                                    {t("assets.upload.header", {
                                        defaultValue: "Upload",
                                    })}
                                </h2>
                                <span className="text-xs text-muted-foreground tabular-nums">
                                    {t("assets.usage", {
                                        used: prettyBytes(usedBytes),
                                        max: prettyBytes(quota),
                                        defaultValue: `${prettyBytes(usedBytes)} / ${prettyBytes(quota)} used`,
                                    })}
                                </span>
                            </div>
                        </div>

                        <input
                            ref={inputRef}
                            type="file"
                            accept={
                                ALLOWED_EXTS.map((e) => `.${e}`).join(",") +
                                ",image/png,image/jpeg,image/webp,image/gif"
                            }
                            onChange={handleFilesFromInput}
                            className="hidden"
                        />

                        <div
                            role="button"
                            tabIndex={canUpload ? 0 : -1}
                            aria-disabled={!canUpload}
                            onClick={() =>
                                canUpload && inputRef.current?.click()
                            }
                            onKeyDown={(e) => {
                                if (
                                    (e.key === "Enter" || e.key === " ") &&
                                    canUpload
                                ) {
                                    e.preventDefault()
                                    inputRef.current?.click()
                                }
                            }}
                            onDragEnter={(e) => {
                                e.preventDefault()
                                if (canUpload) setDragging(true)
                            }}
                            onDragOver={(e) => {
                                e.preventDefault()
                                if (canUpload) setDragging(true)
                            }}
                            onDragLeave={() => setDragging(false)}
                            onDrop={handleDrop}
                            className={cn(
                                "flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-8 text-center transition-colors",
                                canUpload
                                    ? "cursor-pointer border-white/15 hover:border-white/30 hover:bg-white/[0.02]"
                                    : "cursor-not-allowed border-white/5 opacity-50",
                                dragging && "border-white/40 bg-white/[0.03]"
                            )}
                        >
                            <ImagePlus className="size-6 text-muted-foreground/70" />
                            <div className="text-sm">
                                {!canUpload ? (
                                    <span className="text-muted-foreground">
                                        {t("assets.upload.full", {
                                            defaultValue:
                                                "Storage full. Delete an existing asset to upload a new one.",
                                        })}
                                    </span>
                                ) : (
                                    <>
                                        <span className="font-medium">
                                            {t("assets.upload.dropTitle", {
                                                defaultValue:
                                                    "Drop an image here",
                                            })}
                                        </span>
                                        <span className="text-muted-foreground">
                                            {" "}
                                            {t("assets.upload.dropHint", {
                                                defaultValue:
                                                    "or click to browse",
                                            })}
                                        </span>
                                    </>
                                )}
                            </div>
                            <p className="text-[11px] text-muted-foreground/70">
                                {t("assets.upload.limits", {
                                    max: prettyBytes(maxFile),
                                    defaultValue: `PNG, JPEG, WebP, or GIF. Up to ${prettyBytes(maxFile)}.`,
                                })}
                            </p>
                        </div>
                    </div>

                    {/* Grid -------------------------------------------------------- */}
                    <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                        <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                            {t("assets.libraryHeader", {
                                defaultValue: "Your library",
                            })}
                        </h2>

                        {loading ? (
                            <div className="grid place-items-center py-16 text-sm text-muted-foreground">
                                <Loader2 className="size-5 animate-spin" />
                            </div>
                        ) : error ? (
                            <div className="grid place-items-center py-16 text-sm text-red-400/80">
                                {t("assets.errors.load", {
                                    defaultValue: "Could not load your assets.",
                                })}
                            </div>
                        ) : items.length === 0 ? (
                            <div className="grid place-items-center gap-2 py-16 text-center">
                                <div className="text-sm text-muted-foreground">
                                    {t("assets.empty.title", {
                                        defaultValue: "Nothing here yet.",
                                    })}
                                </div>
                                <div className="text-xs text-muted-foreground/70">
                                    {t("assets.empty.hint", {
                                        defaultValue:
                                            "Upload an image above to get started.",
                                    })}
                                </div>
                            </div>
                        ) : (
                            <div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-3">
                                {items.map((asset) => (
                                    <AssetCard
                                        key={asset.id}
                                        asset={asset}
                                        now={now}
                                        onCopy={() => handleCopy(asset.url)}
                                        onDelete={() =>
                                            setDeleteItemId(asset.id)
                                        }
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <ImageUploadCropDialog
                open={cropDialogOpen}
                onOpenChange={setCropDialogOpen}
                file={cropFile}
                onSuccess={handleCropSuccess}
            />

            <Dialog
                open={deleteItemId !== null}
                onOpenChange={(v) => !v && setDeleteItemId(null)}
            >
                <DialogContent className="rounded-2xl border border-border/30 bg-card p-6 shadow-2xl sm:max-w-md">
                    <DialogHeader className="gap-1.5 text-left">
                        <DialogTitle className="flex items-center gap-2 text-xl font-bold">
                            {t("assets.deleteConfirm.title", {
                                defaultValue: "Confirm Deletion",
                            })}
                        </DialogTitle>
                        <DialogDescription>
                            {t("assets.deleteConfirm.desc", {
                                defaultValue:
                                    "Are you sure you want to delete this asset? This action cannot be undone.",
                            })}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="mt-4 gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setDeleteItemId(null)}
                        >
                            {t("common.cancel", { defaultValue: "Cancel" })}
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={() => {
                                if (deleteItemId !== null) {
                                    void handleDelete(deleteItemId)
                                    setDeleteItemId(null)
                                }
                            }}
                        >
                            {t("common.delete", { defaultValue: "Delete" })}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    )
}

/* ---------- asset card --------------------------------------------------- */

function AssetCard({
    asset,
    now,
    onCopy,
    onDelete,
}: {
    asset: UserAsset
    now: number
    onCopy: () => void
    onDelete: () => void
}) {
    const { t } = useTranslation()
    const [confirming, setConfirming] = React.useState(false)

    // Auto-cancel the confirm state after 3s so an idle "Delete" button doesn't
    // get pressed accidentally later.
    React.useEffect(() => {
        if (!confirming) return
        const h = window.setTimeout(() => setConfirming(false), 3000)
        return () => window.clearTimeout(h)
    }, [confirming])

    const shortHash = asset.sha256.slice(0, 8)

    return (
        <div className="group/card overflow-hidden rounded-xl border border-white/10 bg-white/[0.015]">
            <div className="relative aspect-square w-full overflow-hidden bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.04),transparent_60%)]">
                <img
                    src={asset.url}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-contain"
                />
            </div>
            <div className="flex flex-col gap-1 p-2.5">
                <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-mono text-[11px] text-foreground/80">
                        {shortHash}.{asset.ext}
                    </span>
                    <span className="shrink-0 text-[10px] text-muted-foreground tabular-nums">
                        {prettyBytes(asset.bytes)}
                    </span>
                </div>
                <div className="text-[10px] text-muted-foreground/60">
                    {relativeTime(asset.created_at, now, t)}
                </div>
                <div className="mt-1 flex items-center gap-1">
                    <button
                        type="button"
                        onClick={onCopy}
                        title={t("assets.card.copy", {
                            defaultValue: "Copy URL",
                        })}
                        aria-label={t("assets.card.copy", {
                            defaultValue: "Copy URL",
                        })}
                        className="flex flex-1 items-center justify-center gap-1 rounded-md border border-white/10 py-1 text-[11px] text-muted-foreground transition-colors hover:bg-white/[0.05] hover:text-foreground"
                    >
                        <Copy className="size-3" />
                        {t("assets.card.copyShort", { defaultValue: "Copy" })}
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            if (!confirming) {
                                setConfirming(true)
                                return
                            }
                            setConfirming(false)
                            onDelete()
                        }}
                        title={t("assets.card.delete", {
                            defaultValue: "Delete",
                        })}
                        aria-label={t("assets.card.delete", {
                            defaultValue: "Delete",
                        })}
                        className={cn(
                            "grid size-7 place-items-center rounded-md border border-white/10 text-muted-foreground/70 transition-colors",
                            confirming
                                ? "border-red-500/40 bg-red-500/10 text-red-400"
                                : "hover:bg-red-500/10 hover:text-red-400"
                        )}
                    >
                        <Trash2 className="size-3" />
                    </button>
                </div>
            </div>
        </div>
    )
}
