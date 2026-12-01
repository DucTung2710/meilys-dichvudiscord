import * as React from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useAuth } from "@/lib/auth/context"
import {
  adminApi,
  type AdminTemplateEntry,
  type ModerationStatus,
} from "@/lib/api/admin"
import type { PresenceConfig } from "@/lib/api/presence"
import { RpcPreview } from "@/components/presence/rpc-preview"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { StatTile } from "@/components/admin/stat-tile"
import {
  Trash2Icon,
  SearchIcon,
  Loader2Icon,
  ChevronLeftIcon,
  ChevronRightIcon,
  EyeIcon,
  CheckIcon,
  EyeOffIcon,
  RefreshCwIcon,
} from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

// The 'pending' moderation state was retired — templates are approved (public)
// on upload and only ever toggle approved <-> flagged.
type StatusFilter = "all" | "approved" | "flagged"

const STATUS_FILTERS: StatusFilter[] = ["all", "approved", "flagged"]

/** Legacy 'pending' rows (if any survive) render as approved. */
function isFlagged(status: ModerationStatus): boolean {
  return status === "flagged"
}

function statusBadgeClass(status: ModerationStatus): string {
  return isFlagged(status)
    ? "bg-destructive/10 text-destructive border-destructive/20"
    : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
}

/** Display label — collapse legacy 'pending' into 'approved'. */
function statusLabel(status: ModerationStatus): string {
  return isFlagged(status) ? "flagged" : "approved"
}

// Custom-status preview for status-kind templates (rich uses RpcPreview). Same
// shape as the config-grid StatusPreview: emoji + state text.
function StatusPreview({ data }: { data: Record<string, unknown> }) {
  const emoji = typeof data.emoji === "string" ? data.emoji : ""
  const state = typeof data.state === "string" ? data.state : ""
  return (
    <div className="flex items-center gap-2 rounded-md bg-muted/40 p-3">
      {emoji && <span className="text-xl leading-none">{emoji}</span>}
      <span className="truncate text-sm">{state || "—"}</span>
    </div>
  )
}

// Seed a synthetic timestamp window onto the template's data so the preview
// timer / progress bar renders (mirrors the public gallery's seededConfig).
function previewConfig(template: AdminTemplateEntry): PresenceConfig {
  const data: Record<string, any> = { ...(template.data as Record<string, any>) }
  if (data.type === 2) {
    data.timestamps = { start: Date.now() - 45_000, end: Date.now() + 135_000 }
  } else if (data.type !== 1) {
    data.timestamps = { start: Date.now() - 300_000 }
  }
  return { id: -1, name: template.name, data, created_at: "" } as PresenceConfig
}

/** One template rendered as a gallery card: live preview on top, creator +
 *  status + moderation actions below. Mirrors the public /templates card. */
function AdminTemplateCard({
  template,
  selected,
  onToggleSelect,
  onApprove,
  onHide,
  onDelete,
  onZoom,
  formatDate,
}: {
  template: AdminTemplateEntry
  selected: boolean
  onToggleSelect: () => void
  onApprove: () => void
  onHide: () => void
  onDelete: () => void
  onZoom: () => void
  formatDate: (iso: string) => string
}) {
  const config = React.useMemo(() => previewConfig(template), [template])
  const flagged = isFlagged(template.moderation_status)

  return (
    <div
      className={cn(
        "group/card flex flex-col overflow-hidden rounded-2xl border bg-card transition-colors",
        selected ? "border-sky-500/50 ring-1 ring-sky-500/30" : "border-border hover:border-foreground/25",
      )}
    >
      {/* Preview — fixed height so all cards align; click to zoom. */}
      <button
        type="button"
        onClick={onZoom}
        title="Zoom preview"
        className="relative flex h-[240px] items-center justify-center overflow-hidden border-b border-border bg-muted/20 p-3"
      >
        <div className="pointer-events-none w-full">
          {template.kind === "rich" ? (
            <RpcPreview config={config} />
          ) : (
            <StatusPreview data={template.data} />
          )}
        </div>

        {/* Select checkbox overlay */}
        <span
          className="absolute left-3 top-3"
          onClick={(e) => {
            e.stopPropagation()
            onToggleSelect()
          }}
        >
          <Checkbox
            checked={selected}
            aria-label={`Select template ${template.id}`}
          />
        </span>

        {/* Status pill */}
        <div className="absolute right-3 top-3 flex items-center gap-1.5">
          <span
            className={cn(
              "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium capitalize backdrop-blur-sm",
              statusBadgeClass(template.moderation_status),
            )}
          >
            {statusLabel(template.moderation_status)}
          </span>
        </div>
      </button>

      {/* Info */}
      <div className="flex items-center justify-between gap-3 border-b border-border/60 px-4 py-3">
        <div className="min-w-0">
          <div className="truncate text-sm font-bold leading-tight">{template.name}</div>
          <div className="truncate text-xs text-muted-foreground">
            #{template.id} · @{template.creator_username}
          </div>
        </div>
        <span className="shrink-0 text-[10px] text-muted-foreground">
          {formatDate(template.created_at)}
        </span>
      </div>

      {/* Moderation actions */}
      <div className="flex items-center gap-1.5 px-4 py-2.5">
        {flagged ? (
          <Button
            size="xs"
            variant="outline"
            onClick={onApprove}
            className="h-7 gap-1 rounded-lg border-emerald-500/20 text-[11px] text-emerald-400 hover:bg-emerald-500/10"
          >
            <CheckIcon className="h-3 w-3" />
            Approve
          </Button>
        ) : (
          <Button
            size="xs"
            variant="outline"
            onClick={onHide}
            className="h-7 gap-1 rounded-lg border-amber-500/20 text-[11px] text-amber-400 hover:bg-amber-500/10"
          >
            <EyeOffIcon className="h-3 w-3" />
            Hide
          </Button>
        )}
        <Button
          size="xs"
          variant="ghost"
          onClick={onZoom}
          className="h-7 gap-1 rounded-lg text-[11px] text-muted-foreground hover:text-sky-400"
        >
          <EyeIcon className="h-3 w-3" />
          Preview
        </Button>
        <Button
          size="xs"
          variant="ghost"
          onClick={onDelete}
          className="ml-auto h-7 gap-1 rounded-lg text-[11px] text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2Icon className="h-3 w-3" />
          Delete
        </Button>
      </div>
    </div>
  )
}

export function TemplatesTable() {
  const { t } = useTranslation()
  const { accessToken } = useAuth()
  const [templates, setTemplates] = React.useState<AdminTemplateEntry[]>([])
  const [loading, setLoading] = React.useState(true)
  const [page, setPage] = React.useState(1)
  const [search, setSearch] = React.useState("")
  const [localSearch, setLocalSearch] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("all")
  const [total, setTotal] = React.useState(0)
  const [totalPages, setTotalPages] = React.useState(1)
  const [selected, setSelected] = React.useState<Set<number>>(new Set())
  const [bulkBusy, setBulkBusy] = React.useState(false)
  const [selectedTemplate, setSelectedTemplate] =
    React.useState<AdminTemplateEntry | null>(null)

  const fetchTemplates = React.useCallback(
    async (token: string, p: number, s: string, status: StatusFilter) => {
      setLoading(true)
      try {
        const data = await adminApi.listTemplates(token, { page: p, search: s, status })
        setTemplates(data.items)
        setTotal(data.total)
        setTotalPages(data.total_pages)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to load templates")
      } finally {
        setLoading(false)
      }
    },
    [],
  )

  React.useEffect(() => {
    const token = accessToken()
    if (!token) return
    void fetchTemplates(token, page, search, statusFilter)
  }, [accessToken, page, search, statusFilter, fetchTemplates])

  // Reset the selection whenever the visible set changes (page/filter/search).
  React.useEffect(() => {
    setSelected(new Set())
  }, [page, search, statusFilter])

  // Debounce search
  React.useEffect(() => {
    const handler = setTimeout(() => {
      setSearch(localSearch)
      setPage(1)
    }, 300)
    return () => clearTimeout(handler)
  }, [localSearch])

  const refresh = () => {
    const token = accessToken()
    if (token) void fetchTemplates(token, page, search, statusFilter)
  }

  const toggleOne = (id: number) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const allOnPageSelected =
    templates.length > 0 && templates.every((tpl) => selected.has(tpl.id))
  const toggleAll = () => {
    setSelected((prev) => {
      if (templates.every((tpl) => prev.has(tpl.id))) {
        const next = new Set(prev)
        templates.forEach((tpl) => next.delete(tpl.id))
        return next
      }
      const next = new Set(prev)
      templates.forEach((tpl) => next.add(tpl.id))
      return next
    })
  }

  const handleDeleteTemplate = async (id: number, name: string) => {
    if (!window.confirm(`Are you sure you want to delete template "${name}" (ID: ${id})?`)) {
      return
    }
    const token = accessToken()
    if (!token) return
    try {
      setLoading(true)
      await adminApi.deleteTemplate(token, id)
      toast.success(`Successfully deleted template "${name}"`)
      refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete template")
      setLoading(false)
    }
  }

  const handleApprove = async (id: number, name: string) => {
    const token = accessToken()
    if (!token) return
    try {
      await adminApi.approveTemplate(token, id)
      toast.success(`Approved "${name}" — visible to everyone`)
      refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to approve template")
    }
  }

  const handleHide = async (id: number, name: string) => {
    const token = accessToken()
    if (!token) return
    try {
      await adminApi.hideTemplate(token, id)
      toast.success(`Hidden "${name}" from the public library`)
      refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to hide template")
    }
  }

  // Run a single-item action over the whole selection, then report a summary.
  const runBulk = async (action: "approve" | "hide" | "delete") => {
    const token = accessToken()
    if (!token || selected.size === 0 || bulkBusy) return
    const ids = Array.from(selected)
    if (
      action === "delete" &&
      !window.confirm(t("admin.templates.bulkConfirm", { count: ids.length }))
    ) {
      return
    }
    setBulkBusy(true)
    const call = (id: number) =>
      action === "approve"
        ? adminApi.approveTemplate(token, id)
        : action === "hide"
          ? adminApi.hideTemplate(token, id)
          : adminApi.deleteTemplate(token, id)
    const results = await Promise.allSettled(ids.map(call))
    const ok = results.filter((r) => r.status === "fulfilled").length
    const failed = results.length - ok
    if (failed === 0) toast.success(t("admin.templates.bulkDone", { ok, failed }))
    else toast.error(t("admin.templates.bulkDone", { ok, failed }))
    setSelected(new Set())
    setBulkBusy(false)
    refresh()
  }

  const formatDate = (isoStr: string) => {
    try {
      return new Date(isoStr).toLocaleString()
    } catch {
      return isoStr
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Summary tile + status filter share the top row on wide screens. */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatTile
          label={t(`admin.templates.${statusFilter === "all" ? "results" : statusFilter}`)}
          value={total}
          sub={t("admin.templates.resultsSub")}
        />
      </div>

      <Card className="rounded-2xl border-none bg-card/40 backdrop-blur-md">
        <div className="flex flex-col gap-4 p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-base font-semibold">Community Templates</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {total} template{total === 1 ? "" : "s"} found
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative w-full sm:max-w-xs">
                <SearchIcon className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Search by name..."
                  value={localSearch}
                  onChange={(e) => setLocalSearch(e.target.value)}
                  className="h-9 rounded-xl border-border/40 bg-background/50 pl-9 focus-visible:ring-sky-500/30"
                />
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={refresh}
                disabled={loading}
                className="shrink-0 gap-1.5 rounded-xl"
              >
                <RefreshCwIcon
                  className={loading ? "h-4 w-4 animate-spin" : "h-4 w-4"}
                />
                {t("admin.refresh")}
              </Button>
            </div>
          </div>

          {/* Status filter */}
          <div className="flex flex-wrap items-center gap-1.5">
            {STATUS_FILTERS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setStatusFilter(s)
                  setPage(1)
                }}
                className={cn(
                  "rounded-lg px-3 py-1 text-xs font-medium capitalize transition-colors",
                  statusFilter === s
                    ? "bg-primary text-primary-foreground"
                    : "bg-background/50 text-muted-foreground hover:bg-muted/40 hover:text-foreground",
                )}
              >
                {s}
              </button>
            ))}
          </div>

          {/* Bulk action bar — only when at least one row is selected. */}
          {selected.size > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border/30 bg-muted/20 px-3 py-2">
              <span className="text-xs font-medium text-muted-foreground">
                {t("admin.templates.selected", { count: selected.size })}
              </span>
              <div className="ml-auto flex items-center gap-1.5">
                <Button
                  size="xs"
                  variant="outline"
                  disabled={bulkBusy}
                  onClick={() => void runBulk("approve")}
                  className="h-7 gap-1 rounded-lg border-emerald-500/20 text-[11px] text-emerald-400 hover:bg-emerald-500/10"
                >
                  <CheckIcon className="h-3 w-3" />
                  {t("admin.templates.approveSelected")}
                </Button>
                <Button
                  size="xs"
                  variant="outline"
                  disabled={bulkBusy}
                  onClick={() => void runBulk("hide")}
                  className="h-7 gap-1 rounded-lg border-amber-500/20 text-[11px] text-amber-400 hover:bg-amber-500/10"
                >
                  <EyeOffIcon className="h-3 w-3" />
                  {t("admin.templates.hideSelected")}
                </Button>
                <Button
                  size="xs"
                  variant="destructive"
                  disabled={bulkBusy}
                  onClick={() => void runBulk("delete")}
                  className="h-7 gap-1 rounded-lg text-[11px]"
                >
                  {bulkBusy ? (
                    <Loader2Icon className="h-3 w-3 animate-spin" />
                  ) : (
                    <Trash2Icon className="h-3 w-3" />
                  )}
                  {t("admin.templates.deleteSelected")}
                </Button>
              </div>
            </div>
          )}

          {/* Select-all — sits above the grid since cards have no table header. */}
          {templates.length > 0 && (
            <label className="flex w-fit cursor-pointer items-center gap-2 text-xs text-muted-foreground">
              <Checkbox
                checked={allOnPageSelected}
                onCheckedChange={toggleAll}
                aria-label={t("admin.templates.selectAll")}
              />
              {t("admin.templates.selectAll")}
            </label>
          )}

          {/* Card grid — mirrors the public /templates gallery so admins review
              the same live preview users see. */}
          {loading && templates.length === 0 ? (
            <div className="flex items-center justify-center py-16 text-muted-foreground">
              <Loader2Icon className="mr-2 h-5 w-5 animate-spin text-primary" />
              Loading templates...
            </div>
          ) : templates.length === 0 ? (
            <div className="py-16 text-center text-sm text-muted-foreground">
              No templates found.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {templates.map((template) => (
                <AdminTemplateCard
                  key={template.id}
                  template={template}
                  selected={selected.has(template.id)}
                  onToggleSelect={() => toggleOne(template.id)}
                  onApprove={() => handleApprove(template.id, template.name)}
                  onHide={() => handleHide(template.id, template.name)}
                  onDelete={() => handleDeleteTemplate(template.id, template.name)}
                  onZoom={() => setSelectedTemplate(template)}
                  formatDate={formatDate}
                />
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-2 flex items-center justify-between">
              <span className="text-xs text-muted-foreground">
                Page {page} of {totalPages}
              </span>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8 rounded-lg border-border/30 bg-background/50"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1 || loading}
                >
                  <ChevronLeftIcon className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8 rounded-lg border-border/30 bg-background/50"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages || loading}
                >
                  <ChevronRightIcon className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Preview + review dialog */}
        <Dialog
          open={selectedTemplate !== null}
          onOpenChange={(open) => !open && setSelectedTemplate(null)}
        >
          <DialogContent className="block rounded-2xl border border-border/30 bg-card p-6 shadow-2xl sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-xl font-bold">
                {selectedTemplate?.name}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                by {selectedTemplate?.creator_username} · {selectedTemplate?.kind}
              </DialogDescription>
            </DialogHeader>

            {selectedTemplate && (
              <div className="mt-4 flex flex-col gap-4">
                {/* Live preview — same framing as the public /templates gallery
                    card so admins review exactly what users see. */}
                <div className="relative flex min-h-[220px] items-center justify-center overflow-hidden rounded-2xl border border-border bg-muted/20 p-3">
                  <div className="pointer-events-none w-full">
                    {selectedTemplate.kind === "rich" ? (
                      <RpcPreview config={previewConfig(selectedTemplate)} />
                    ) : (
                      <StatusPreview data={selectedTemplate.data} />
                    )}
                  </div>
                </div>

                {/* Moderation actions */}
                <div className="flex items-center gap-2">
                  {selectedTemplate.moderation_status === "flagged" ? (
                    <Button
                      size="sm"
                      className="gap-1.5 bg-emerald-600 hover:bg-emerald-500"
                      onClick={() => {
                        void handleApprove(selectedTemplate.id, selectedTemplate.name)
                        setSelectedTemplate(null)
                      }}
                    >
                      <CheckIcon className="h-4 w-4" />
                      Approve
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      className="gap-1.5"
                      onClick={() => {
                        void handleHide(selectedTemplate.id, selectedTemplate.name)
                        setSelectedTemplate(null)
                      }}
                    >
                      <EyeOffIcon className="h-4 w-4" />
                      Hide
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="destructive"
                    className="gap-1.5"
                    onClick={() => {
                      void handleDeleteTemplate(selectedTemplate.id, selectedTemplate.name)
                      setSelectedTemplate(null)
                    }}
                  >
                    <Trash2Icon className="h-4 w-4" />
                    Delete
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </Card>
    </div>
  )
}
