import * as React from "react"
import { ArrowLeft, ArrowRight, ChevronDown, ChevronUp, Download, MoreHorizontal, Pencil, Pin, PinOff, PlusIcon, Trash2, Upload } from "lucide-react"
import { useTranslation } from "react-i18next"

import { cn } from "@/lib/utils"
import type { PresenceConfig, PresenceKind, PresenceMode } from "@/lib/api/presence"
import { Segmented } from "@/components/presence/segmented"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { toast } from "sonner"
import { TemplateSelectorDialog } from "@/components/presence/template-selector"
import { sanitizeConfig } from "@/components/presence/serializers"
import { activityHeader } from "@/components/presence/rpc-preview"
import type { ActivityType } from "@/components/presence/rich-form"
import { useAuth } from "@/lib/auth/context"
import { useScope } from "@/lib/scope/scope-context"
import { planCanSchedule } from "@/lib/pricing/data"
import { templatesApi } from "@/lib/api/templates"
import { ApiError } from "@/lib/api/client"
import { CaptchaDialog } from "@/components/presence/captcha-dialog"


// Slots shown before the "show more" fold. The plan's real cap (`maxSlots`)
// can be well above this (plus 8 / scale 16); we render one collapsed row and
// let the user expand to reveal the rest.
const COLLAPSED_SLOTS = 4

interface Props {
  kind: PresenceKind
  title: string
  subtitle: string
  configs: PresenceConfig[]
  /** Plan cap for this kind (rich/status). Caps how many configs can exist and
   *  how many the "add" slot allows; ≥ COLLAPSED_SLOTS gates the expand button. */
  maxSlots: number
  staticId: number | null
  activeId: number | null
  mode: PresenceMode
  onModeChange: (mode: PresenceMode) => void
  onPick: (configId: number) => void
  onAdd: () => void
  onDelete: (configId: number) => void
  onSetStatic: (configId: number) => void
  onImport: (name: string, data: object) => Promise<void> | void
  onReorder: (kind: PresenceKind, startIndex: number, endIndex: number) => Promise<void> | void
}


export function ConfigGrid({
  kind,
  title,
  subtitle,
  configs,
  maxSlots,
  staticId,
  activeId,
  mode,
  onModeChange,
  onPick,
  onAdd,
  onDelete,
  onSetStatic,
  onImport,
  onReorder,
}: Props) {
  const { t } = useTranslation()
  const { accessToken, user } = useAuth()
  const scope = useScope()
  // Scheduled rotation is Plus/Scale only, and account-scope only for now
  // (group schedules are a follow-up — the group backend doesn't persist them).
  const canSchedule =
    planCanSchedule(user?.plan ?? "free") && scope.kind !== "group"
  const [isReordering, setIsReordering] = React.useState(false)
  const [expanded, setExpanded] = React.useState(false)
  const [isTemplateOpen, setIsTemplateOpen] = React.useState(false)
  const [captchaOpen, setCaptchaOpen] = React.useState(false)
  const [pendingUploadConfig, setPendingUploadConfig] = React.useState<PresenceConfig | null>(null)
  const fileInputRef = React.useRef<HTMLInputElement | null>(null)

  const modeOptions = React.useMemo(() => [
    { value: "off" as PresenceMode, label: t("presence.modes.off") },
    { value: "random" as PresenceMode, label: t("presence.modes.random") },
    { value: "loop" as PresenceMode, label: t("presence.modes.loop") },
    { value: "static" as PresenceMode, label: t("presence.modes.static") },
    { value: "schedule" as PresenceMode, label: t("presence.modes.schedule") },
  ], [t])

  const triggerImport = () => {
    fileInputRef.current?.click()
  }

  const processImportFile = async (file: File) => {
    // Anti-vuln 1: Limit file size to prevent Out-Of-Memory / Denial of Service
    const MAX_FILE_SIZE = 50 * 1024 // 50 KB
    if (file.size > MAX_FILE_SIZE) {
      toast.error(t("presence.grid.toasts.fileTooLarge"))
      return
    }

    try {
      const text = await file.text()

      // Anti-vuln 2: Prevent prototype pollution in JSON parsing
      if (text.includes('"__proto__"') || text.includes('"constructor"') || text.includes('"prototype"')) {
        toast.error(t("presence.grid.toasts.maliciousJson"))
        return
      }

      const configData = JSON.parse(text)

      if (!configData || typeof configData !== "object") {
        toast.error(t("presence.grid.toasts.invalidFormat"))
        return
      }

      if (!configData.name || typeof configData.name !== "string" || !configData.data || typeof configData.data !== "object") {
        toast.error(t("presence.grid.toasts.invalidFile"))
        return
      }

      const sanitized = sanitizeConfig(kind, configData.name, configData.data)
      if (!sanitized) {
        toast.error(t("presence.grid.toasts.invalidFormat"))
        return
      }

      await onImport(sanitized.name, sanitized.data)
    } catch (err) {
      toast.error(t("presence.grid.toasts.invalidFormat"))
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) void processImportFile(file)
  }

  const [isDragging, setIsDragging] = React.useState(false)

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = () => {
    setIsDragging(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) {
      void processImportFile(file)
    }
  }

  const handleExport = async (c: PresenceConfig) => {
    try {
      const cleanConfig = {
        name: c.name,
        data: c.data,
      }
      const plaintext = JSON.stringify(cleanConfig, null, 2)

      const blob = new Blob([plaintext], { type: "application/json" })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `${c.name || t("presence.grid.untitled")}-rpc-config.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      toast.success(t("presence.grid.toasts.exportSuccess"))
    } catch (err) {
      console.error(err)
      toast.error(t("presence.grid.toasts.exportFailed"))
    }
  }

  // Ship this slot to the public template library. Timestamps are runtime
  // state, so we strip them before upload — matches what
  // `NewTemplateDialog::payloadFromSlot` does on the templates page.
  const handleUploadAsTemplate = (c: PresenceConfig) => {
    const token = accessToken()
    if (!token) {
      toast.error(t("presence.grid.toasts.uploadTemplateAuth", { defaultValue: "Sign in first." }))
      return
    }
    setPendingUploadConfig(c)
    setCaptchaOpen(true)
  }

  const executeUploadAsTemplate = async (c: PresenceConfig, challengeToken: string) => {
    const token = accessToken()
    if (!token) return
    const data: Record<string, unknown> = { ...(c.data as Record<string, unknown>) }
    delete data.timestamps
    try {
      await templatesApi.create(token, {
        kind: "rich",
        name: c.name || t("presence.grid.untitled"),
        data,
      }, challengeToken)
      toast.success(
        t("presence.grid.toasts.uploadTemplateOk", {
          defaultValue: "Uploaded to the community templates.",
        }),
      )
    } catch (err) {
      // Surface friendly copy for the two conflicts the server can raise;
      // everything else falls back to the API message.
      let message: string
      if (err instanceof ApiError) {
        switch (err.code) {
          case "duplicate_template":
            message = t("presence.grid.toasts.uploadTemplateDuplicate", {
              defaultValue:
                "That template already exists in the community pool — tweak this slot first.",
            })
            break
          case "limit_reached":
            message = t("presence.grid.toasts.uploadTemplateLimit", {
              defaultValue: "You've hit the max of 5 templates. Delete one first.",
            })
            break
          default:
            message = err.message
        }
      } else {
        message = t("presence.grid.toasts.uploadTemplateFail", {
          defaultValue: "Couldn't upload template.",
        })
      }
      toast.error(message)
    }
  }


  // Never render more than the plan allows. Reordering forces the full view
  // (moving a card past a hidden fold would be confusing).
  const capped = configs.slice(0, maxSlots)
  // Only offer the fold when there are actually configs hidden behind it —
  // i.e. the user has created more than COLLAPSED_SLOTS. A high plan cap alone
  // (e.g. 16) must not surface "Show all" over a grid of empty tiles.
  const canExpand = capped.length > COLLAPSED_SLOTS
  const showAll = expanded || isReordering

  // Config cards actually shown: everything when expanded, the first
  // COLLAPSED_SLOTS (bounded by the cap) when collapsed.
  const visibleCount = showAll ? maxSlots : Math.min(maxSlots, COLLAPSED_SLOTS)
  const filled = capped.slice(0, visibleCount)
  const firstEmptyIdx = filled.length
  const canAddMore = capped.length < maxSlots

  // Total tiles (cards + add + empties) so the 4-column grid stays aligned.
  // Round up to a full row, but never overshoot the plan cap — groups whose
  // cap is 1–2 must not sprout phantom empty tiles.
  const rowPad = (n: number) => Math.ceil(n / COLLAPSED_SLOTS) * COLLAPSED_SLOTS
  const renderedSlots = showAll
    ? Math.min(
        Math.max(rowPad(filled.length + (canAddMore ? 1 : 0)), COLLAPSED_SLOTS),
        Math.max(maxSlots, filled.length + (canAddMore ? 1 : 0)),
      )
    : Math.min(COLLAPSED_SLOTS, Math.max(maxSlots, filled.length))

  // Configs hidden behind the fold — surfaced in the expand label.
  const hiddenCount = Math.max(0, capped.length - filled.length)
  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={cn(
        "relative flex flex-col gap-3 rounded-xl border bg-card/40 p-4 transition-all duration-200",
        isDragging && "border-primary bg-primary/5 ring-2 ring-primary/20 scale-[1.01]"
      )}
    >
      {isDragging && (
        <div className="pointer-events-none absolute inset-0 z-50 flex items-center justify-center rounded-xl bg-background/90 text-sm font-medium text-primary">
          {t("presence.grid.dropJson")}
        </div>
      )}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept=".json"
        className="hidden"
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            {title}
          </h2>
          <span className="text-xs text-muted-foreground">{subtitle}</span>
          {!isReordering ? (
            <>
              <button
                type="button"
                onClick={triggerImport}
                className="ml-2 rounded border border-muted-foreground/30 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground transition hover:bg-accent hover:text-foreground"
              >
                {t("presence.grid.import")}
              </button>
              {filled.length > 1 && (
                <button
                  type="button"
                  onClick={() => setIsReordering(true)}
                  className="ml-1 rounded border border-muted-foreground/30 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground transition hover:bg-accent hover:text-foreground"
                >
                  {t("presence.grid.reorder")}
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={() => setIsReordering(false)}
              className="ml-2 rounded border border-primary/40 bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary transition hover:bg-primary/20"
            >
              {t("presence.grid.doneReordering")}
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">{t(`presence.grid.mode.${kind}`)}</span>
          <Segmented
            className="w-auto"
            options={modeOptions}
            value={mode}
            onChange={onModeChange}
            gatedValues={canSchedule ? undefined : (["schedule"] as PresenceMode[])}
            onGated={() =>
              toast(
                t("presence.schedule.planHint", {
                  defaultValue:
                    "Scheduled rotation is a Plus feature — upgrade to use it.",
                }),
              )
            }
            gatedHint={t("presence.schedule.planHint", {
              defaultValue:
                "Scheduled rotation is a Plus feature — upgrade to use it.",
            })}
          />
        </div>
      </div>
      <div className="grid grid-cols-2 items-start gap-3 lg:grid-cols-4">
        {filled.map((c, index) => (
          <ConfigCard
            key={c.id}
            kind={kind}
            config={c}
            index={index}
            total={filled.length}
            isReordering={isReordering}
            isStatic={mode === "static" && staticId === c.id}
            isActive={activeId === c.id}
            onPick={() => onPick(c.id)}
            onDelete={() => onDelete(c.id)}
            onSetStatic={() => onSetStatic(c.id)}
            onExport={() => handleExport(c)}
            onUploadAsTemplate={
              kind === "rich" ? () => handleUploadAsTemplate(c) : undefined
            }
            onReorderLeft={() => onReorder(kind, index, index - 1)}
            onReorderRight={() => onReorder(kind, index, index + 1)}
          />
        ))}
        {Array.from({ length: Math.max(0, renderedSlots - filled.length) }).map((_, i) => {
          const slotIdx = filled.length + i
          // The add tile only appears at the first empty slot AND only when the
          // user hasn't hit their plan cap yet.
          if (slotIdx === firstEmptyIdx && canAddMore) {
            return <AddSlot key={`add-${slotIdx}`} kind={kind} onAdd={onAdd} />
          }
          return <EmptySlot key={`empty-${slotIdx}`} kind={kind} />
        })}
      </div>
      {canExpand && !isReordering && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mx-auto flex items-center gap-1.5 rounded-lg border border-muted-foreground/30 px-3 py-1 text-xs font-medium text-muted-foreground transition hover:bg-accent hover:text-foreground"
        >
          {showAll ? (
            <>
              <ChevronUp className="size-3.5" />
              {t("presence.grid.showLess", { defaultValue: "Show less" })}
            </>
          ) : (
            <>
              <ChevronDown className="size-3.5" />
              {hiddenCount > 0
                ? t("presence.grid.showMoreCount", {
                    count: hiddenCount,
                    defaultValue: `Show ${hiddenCount} more`,
                  })
                : t("presence.grid.showAll", {
                    count: maxSlots,
                    defaultValue: `Show all ${maxSlots} slots`,
                  })}
            </>
          )}
        </button>
      )}
      <TemplateSelectorDialog
        isOpen={isTemplateOpen}
        onClose={() => setIsTemplateOpen(false)}
        kind={kind}
        onSelect={onImport}
      />
      <CaptchaDialog
        open={captchaOpen}
        onOpenChange={setCaptchaOpen}
        onSuccess={(tok) => pendingUploadConfig && executeUploadAsTemplate(pendingUploadConfig, tok)}
      />
    </div>
  )
}

function ConfigCard({
  kind,
  config,
  isStatic,
  isActive,
  onPick,
  onDelete,
  onSetStatic,
  onExport,
  onUploadAsTemplate,
  index,
  total,
  isReordering,
  onReorderLeft,
  onReorderRight,
}: {
  kind: PresenceKind
  config: PresenceConfig
  isStatic: boolean
  isActive: boolean
  onPick: () => void
  onDelete: () => void
  onSetStatic: () => void
  onExport: () => void
  /** Rich-only. When absent (status kind), the menu row isn't rendered. */
  onUploadAsTemplate?: () => void
  index: number
  total: number
  isReordering: boolean
  onReorderLeft: () => void
  onReorderRight: () => void
}) {
  const { t } = useTranslation()
  return (
    <div
      className={cn(
        "group relative flex flex-col gap-2 rounded-xl border bg-card p-2 text-left transition hover:border-primary/60 hover:bg-accent/40",
        kind === "rich" ? "min-h-36" : "min-h-24",
        isActive && "border-primary ring-2 ring-primary/30",
      )}
    >
      {isReordering && (
        <div className="absolute inset-0 z-20 flex items-center justify-around rounded-xl bg-background/90 p-2">
          {index > 0 ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onReorderLeft()
              }}
              aria-label={t("presence.grid.moveLeft")}
              className="flex size-9 items-center justify-center rounded-lg border bg-card text-foreground transition hover:bg-accent hover:text-primary cursor-pointer"
            >
              <ArrowLeft className="size-4" />
            </button>
          ) : (
            <div className="size-9" />
          )}
          {index < total - 1 ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onReorderRight()
              }}
              aria-label={t("presence.grid.moveRight")}
              className="flex size-9 items-center justify-center rounded-lg border bg-card text-foreground transition hover:bg-accent hover:text-primary cursor-pointer"
            >
              <ArrowRight className="size-4" />
            </button>
          ) : (
            <div className="size-9" />
          )}
        </div>
      )}
      <button
        type="button"
        onClick={onPick}
        aria-label={t("presence.grid.editConfig", { name: config.name || t("presence.grid.untitled") })}
        className="absolute inset-0 z-0 rounded-xl"
      />
      <div className="pointer-events-none relative z-10 flex items-center justify-between gap-2">
        <span className="truncate text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {config.name || t("presence.grid.untitled")}
        </span>
        <div className="pointer-events-auto flex items-center gap-1">
          {isStatic && (
            <span className="rounded-full bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
              {t("presence.grid.staticBadge")}
            </span>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={t("presence.grid.configActions")}
                onClick={(e) => e.stopPropagation()}
                className="flex size-6 items-center justify-center rounded-md text-muted-foreground/70 transition hover:bg-accent hover:text-foreground"
              >
                <MoreHorizontal className="size-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40">
              <DropdownMenuItem onSelect={onPick}>
                <Pencil className="size-4" />
                {t("presence.grid.edit")}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={onSetStatic} disabled={isStatic}>
                {isStatic ? (
                  <>
                    <PinOff className="size-4" />
                    {t("presence.grid.pinned")}
                  </>
                ) : (
                  <>
                    <Pin className="size-4" />
                    {t("presence.grid.setStatic")}
                  </>
                )}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={onExport}>
                <Download className="size-4" />
                {t("presence.grid.export")}
              </DropdownMenuItem>
              {onUploadAsTemplate && (
                <DropdownMenuItem onSelect={onUploadAsTemplate}>
                  <Upload className="size-4" />
                  {t("presence.grid.uploadAsTemplate", { defaultValue: "Upload as template" })}
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onSelect={onDelete}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="size-4" />
                {t("presence.grid.delete")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <div className="pointer-events-none relative z-10">
        {kind === "rich" ? (
          <RichPreview data={config.data} />
        ) : (
          <StatusPreview data={config.data} />
        )}
      </div>
    </div>
  )
}

export function RichPreview({ data }: { data: Record<string, unknown> }) {
  const { t } = useTranslation()
  const assets = (data.assets ?? {}) as Record<string, unknown>

  const rawType = typeof data.type === "number" ? data.type : 1
  const type = (
    rawType === 0 || rawType === 2 || rawType === 3 || rawType === 5
      ? rawType
      : 1
  ) as ActivityType
  const name = typeof data.name === "string" ? data.name : ""
  const url = typeof data.url === "string" ? data.url : ""
  const rawDetails = typeof data.details === "string" ? data.details : ""
  const state = typeof data.state === "string" ? data.state : ""
  const largeImage = typeof assets.large_image === "string" ? assets.large_image : ""
  const smallImage = typeof assets.small_image === "string" ? assets.small_image : ""

  // Match Discord's rendering rules exactly so the config card mirrors the
  // hover popup. Streaming collapses `name` and `details` into one primary
  // slot — details wins, name falls back only when details is empty — and
  // the serializer relies on that collapse to keep the activity name
  // visible. Non-streaming types render `name` as the primary line with
  // `details` as a separate secondary line beneath.
  const isStreaming = type === 1
  const bodyTitle = isStreaming && rawDetails ? rawDetails : name
  const detailsLine = isStreaming ? "" : rawDetails

  return (
    <div className="flex flex-col gap-2 rounded-md bg-muted/40 p-2">
      <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/80">
        {activityHeader(t, type, name, url)}
      </span>
      <div className="flex gap-2">
        <div className="relative size-12 shrink-0 overflow-hidden rounded-md bg-muted">
          {largeImage ? (
            <img
              src={largeImage}
              alt=""
              className="size-full object-cover"
              onError={(e) => {
                ;(e.currentTarget as HTMLImageElement).style.display = "none"
              }}
            />
          ) : (
            <div className="size-full bg-gradient-to-br from-muted to-muted-foreground/20" />
          )}
          {smallImage && (
            <div className="absolute -bottom-1 -right-1 size-4 overflow-hidden rounded-full border-2 border-card bg-muted">
              <img
                src={smallImage}
                alt=""
                className="size-full object-cover"
                onError={(e) => {
                  ;(e.currentTarget as HTMLImageElement).style.display = "none"
                }}
              />
            </div>
          )}
        </div>
        <div className="flex min-w-0 flex-col justify-center">
          {bodyTitle && (
            <span className="truncate text-xs font-medium">{bodyTitle}</span>
          )}
          {detailsLine && (
            <span className="truncate text-[11px] text-muted-foreground">
              {detailsLine}
            </span>
          )}
          {state && (
            <span className="truncate text-[11px] text-muted-foreground">
              {state}
            </span>
          )}
          {!bodyTitle && !detailsLine && !state && (
            <span className="text-[11px] text-muted-foreground/60">
              {t("presence.grid.noDetails")}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

function StatusPreview({ data }: { data: Record<string, unknown> }) {
  const emoji = typeof data.emoji === "string" ? data.emoji : ""
  const state = typeof data.state === "string" ? data.state : ""
  return (
    <div className="flex items-center gap-2 rounded-md bg-muted/40 p-2">
      {emoji && <span className="text-lg leading-none">{emoji}</span>}
      <span className="truncate text-xs">{state || "—"}</span>
    </div>
  )
}

function AddSlot({ kind, onAdd }: { kind: PresenceKind; onAdd: () => void }) {
  const { t } = useTranslation()
  return (
    <button
      type="button"
      onClick={onAdd}
      className={cn(
        "flex items-center justify-center gap-2 rounded-xl border border-dashed border-muted-foreground/40 text-xs font-medium text-muted-foreground/80 transition hover:border-primary/60 hover:text-primary",
        kind === "rich" ? "min-h-36" : "min-h-24",
      )}
    >
      <PlusIcon className="size-4" />
      {kind === "rich" ? t("presence.grid.addConfig") : t("presence.grid.addStatus")}
    </button>
  )
}

function EmptySlot({ kind }: { kind: PresenceKind }) {
  const { t } = useTranslation()
  return (
    <div
      aria-hidden
      className={cn(
        "flex items-center justify-center rounded-xl border border-dashed border-muted-foreground/30 text-xs text-muted-foreground/50",
        kind === "rich" ? "min-h-36" : "min-h-24",
      )}
    >
      {t("presence.grid.emptySlot")}
    </div>
  )
}