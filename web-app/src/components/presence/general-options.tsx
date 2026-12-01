import { cn } from "@/lib/utils"
import type { PresenceSettings } from "@/lib/api/presence"
import { Segmented } from "@/components/presence/segmented"
import { Switch } from "@/components/ui/switch"
import { useTranslation } from "react-i18next"

import type { ReloadSeconds } from "@/lib/api/presence"

// Ordered fast→slow. Faster options (5/10/20s) are plan-gated; the component
// filters to those at or above the plan's floor. Labels: sub-minute in seconds,
// the rest in minutes/hours.
const RELOAD_OPTIONS: { value: ReloadSeconds; label: string }[] = [
  { value: 5, label: "5s" },
  { value: 10, label: "10s" },
  { value: 20, label: "20s" },
  { value: 60, label: "1m" },
  { value: 120, label: "2m" },
  { value: 180, label: "3m" },
  { value: 300, label: "5m" },
  { value: 600, label: "10m" },
  { value: 3600, label: "1h" },
]

interface Props {
  settings: PresenceSettings
  onPatch: (patch: Partial<PresenceSettings>) => void
  /** Plan-derived floor (account) or the flat 30s group floor. Faster options
   *  below this are hidden — the backend rejects them anyway. */
  minReloadSeconds: number
}

export function GeneralOptions({ settings, onPatch, minReloadSeconds }: Props) {
  const { t } = useTranslation()
  const reloadOptions = RELOAD_OPTIONS.filter(
    (o) => o.value >= minReloadSeconds,
  )
  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card/40 p-4">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        {t("presence.generalOptions.title")}
      </h2>
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-muted-foreground">{t("presence.generalOptions.reload")}</span>
        <Segmented
          className={cn("w-auto")}
          options={reloadOptions}
          value={settings.presence_reload_seconds}
          onChange={(v) => onPatch({ presence_reload_seconds: v })}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        {t("presence.generalOptions.hint")}
      </p>
      <div className="flex items-center justify-between gap-3 border-t pt-3">
        <span className="text-xs text-muted-foreground">
          {t("presence.generalOptions.onlineAsVr")}
        </span>
        <Switch
          checked={settings.online_as_vr}
          onCheckedChange={(v) => onPatch({ online_as_vr: v })}
        />
      </div>
      <p className="text-xs text-muted-foreground/80">
        {t("presence.generalOptions.onlineAsVrHint")}
      </p>
    </div>
  )
}