import * as React from "react"
import { useTranslation } from "react-i18next"
import { Link } from "react-router-dom"
import { CheckSquare, Loader2, Play, X } from "lucide-react"

import { Switch } from "@/components/ui/switch"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { QuestSettings } from "@/lib/api/quest"

type Props = {
  settings: QuestSettings | null
  /** A settings write is in flight — disables the toggle + slider. */
  busy: boolean
  onToggleAutocheck: (enabled: boolean) => void
  onConcurrencyChange: (n: number) => void
  /** Whether the manual multi-select controls are relevant (quests available). */
  showSelect: boolean
  /** Multi-select mode state + controls (manual "Start selected" flow). */
  selectMode: boolean
  selectedCount: number
  /** How many quests are waiting in the start queue (shown as a badge). */
  queuedCount: number
  onToggleSelectMode: () => void
  onStartSelected: () => void
  idleCount?: number
  onStartAll?: () => void
}

/**
 * Top-of-page control strip for Auto Quest: the paid daily auto-check toggle +
 * concurrency slider on the left, and the manual multi-select / start-all controls on the
 * right. Free users see the auto-check row as a locked upsell.
 */
export function QuestSettingsBar({
  settings,
  busy,
  onToggleAutocheck,
  onConcurrencyChange,
  showSelect,
  selectMode,
  selectedCount,
  queuedCount,
  onToggleSelectMode,
  onStartSelected,
  idleCount = 0,
  onStartAll,
}: Props) {
  const { t } = useTranslation()
  const paid = settings?.paid ?? false
  const max = settings?.max_concurrency ?? 1
  const concurrency = settings?.concurrency ?? 1

  // Local drag value so the thumb slides smoothly without disabling mid-drag or
  // firing a settings write on every tick. We only commit on release (mouse/touch
  // up or keyboard change), snapping to the integer the user landed on. Kept in
  // sync with the server value whenever we're not actively dragging.
  const [dragValue, setDragValue] = React.useState(concurrency)
  const [dragging, setDragging] = React.useState(false)
  React.useEffect(() => {
    if (!dragging) setDragValue(concurrency)
  }, [concurrency, dragging])

  const commitConcurrency = (n: number) => {
    setDragging(false)
    if (n !== concurrency) onConcurrencyChange(n)
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-white/[0.09] bg-[#0d0e13]/90 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.07)] sm:flex-row sm:items-center sm:justify-between">
      {/* Left: auto-check toggle + concurrency slider */}
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex min-w-0 flex-col">
            <span className="text-sm font-semibold">
              {t("autoQuest.settings.autocheck.title")}
            </span>
            <span className="text-xs text-muted-foreground">
              {paid
                ? t("autoQuest.settings.autocheck.desc")
                : t("autoQuest.settings.autocheck.lockedDesc")}
            </span>
          </div>
          {paid ? (
            <Switch
              checked={settings?.autocheck_enabled ?? false}
              onCheckedChange={onToggleAutocheck}
              disabled={busy || !settings}
              aria-label={t("autoQuest.settings.autocheck.title")}
            />
          ) : (
            <Button asChild size="sm" variant="outline" className="shrink-0">
              <Link to="/pricing">{t("autoQuest.settings.upgrade")}</Link>
            </Button>
          )}
        </div>

        {/* Concurrency slider — only meaningful when the plan cap is > 1. */}
        {paid && max > 1 && (
          <div className="flex items-center gap-3">
            <span className="shrink-0 text-xs text-muted-foreground">
              {t("autoQuest.settings.concurrency.label")}
            </span>
            <input
              type="range"
              min={1}
              max={max}
              step={1}
              value={dragValue}
              onChange={(e) => {
                setDragging(true)
                setDragValue(Number(e.target.value))
              }}
              onPointerUp={(e) =>
                commitConcurrency(Number((e.target as HTMLInputElement).value))
              }
              onKeyUp={(e) =>
                commitConcurrency(Number((e.target as HTMLInputElement).value))
              }
              onBlur={(e) => commitConcurrency(Number(e.target.value))}
              aria-label={t("autoQuest.settings.concurrency.label")}
              className={cn(
                "h-1 w-28 shrink-0 cursor-pointer appearance-none rounded-full bg-white/10 accent-primary",
                "[&::-webkit-slider-thumb]:size-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary",
                "[&::-moz-range-thumb]:size-3 [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-primary",
              )}
            />
            <span className="w-10 shrink-0 text-right font-mono text-xs tabular-nums">
              {dragValue}/{max}
            </span>
          </div>
        )}
      </div>

      {/* Right: manual multi-select controls */}
      {showSelect && (
      <div className="flex shrink-0 items-center gap-2 sm:border-l sm:border-white/10 sm:pl-4">
        {/* Live queue badge — quests waiting for a free concurrency slot. */}
        {queuedCount > 0 && (
          <span className="flex items-center gap-1.5 rounded-full bg-white/5 px-2.5 py-1 text-xs text-muted-foreground">
            <Loader2 className="size-3 animate-spin" />
            {t("autoQuest.settings.queued", { count: queuedCount })}
          </span>
        )}
        {selectMode ? (
          <>
            <Button
              size="sm"
              disabled={selectedCount === 0}
              onClick={onStartSelected}
              className="gap-1.5"
            >
              <Play className="size-4" />
              {t("autoQuest.settings.startSelected", { count: selectedCount })}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={onToggleSelectMode}
              className="gap-1.5"
            >
              <X className="size-4" />
              {t("autoQuest.settings.cancel")}
            </Button>
          </>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {onStartAll && idleCount > 0 && (
              <Button
                size="sm"
                onClick={onStartAll}
                className="h-9 gap-1.5 rounded-xl bg-white px-3.5 text-xs font-semibold text-black hover:bg-neutral-200 active:scale-[0.97]"
              >
                <Play className="size-3.5" />
                Chạy tất cả ({idleCount})
              </Button>
            )}
            <Button
              size="sm"
              variant="outline"
              onClick={onToggleSelectMode}
              className="h-9 gap-1.5 rounded-xl border-white/15 bg-white/[0.03] text-xs"
            >
              <CheckSquare className="size-3.5" />
              {t("autoQuest.settings.select")}
            </Button>
          </div>
        )}
      </div>
      )}
    </div>
  )
}
