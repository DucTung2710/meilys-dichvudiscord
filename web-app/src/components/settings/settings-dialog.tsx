import * as React from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { LoadingSpinner } from "@/components/loading-spinner"
import { cn } from "@/lib/utils"
import { useAuth } from "@/lib/auth/context"
import { ApiError } from "@/lib/api/client"
import {
  settingsApi,
  geoApi,
  type GeoLocations,
  type UserSettings,
} from "@/lib/api/settings"

// Small curated timezone set covering the offered cities + common zones. An
// explicit choice overrides the city-derived default.
const TZ_OPTIONS = [
  "Asia/Ho_Chi_Minh",
  "Asia/Bangkok",
  "Asia/Tokyo",
  "Asia/Shanghai",
  "Asia/Singapore",
  "Europe/London",
  "Europe/Paris",
  "Europe/Warsaw",
  "America/New_York",
  "America/Los_Angeles",
  "UTC",
]

// Fallback when the user has no valid country/city set.
const DEFAULT_COUNTRY = "VN"
const DEFAULT_CITY = "Hanoi"

function SettingRow({
  label,
  description,
  children,
}: {
  label: string
  description: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium">{label}</label>
      <p className="text-xs text-muted-foreground">{description}</p>
      <div className="pt-0.5">{children}</div>
    </div>
  )
}

export function SettingsDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { t } = useTranslation()
  const { accessToken } = useAuth()
  const [geo, setGeo] = React.useState<GeoLocations | null>(null)
  const [settings, setSettings] = React.useState<UserSettings>({})
  const [loading, setLoading] = React.useState(true)
  const [saving, setSaving] = React.useState(false)

  const save = React.useCallback(
    async (patch: Record<string, string | null>) => {
      const token = accessToken()
      if (!token) return
      const prev = settings
      setSettings((s) => {
        const next = { ...s }
        for (const [k, v] of Object.entries(patch)) {
          if (v === null) delete next[k]
          else next[k] = v
        }
        return next
      })
      setSaving(true)
      try {
        const updated = await settingsApi.patch(token, patch)
        setSettings(updated)
      } catch (err) {
        setSettings(prev)
        const msg = err instanceof ApiError ? err.message : t("settings.saveFailed")
        toast.error(msg)
      } finally {
        setSaving(false)
      }
    },
    [accessToken, settings, t],
  )

  React.useEffect(() => {
    if (!open) return
    const token = accessToken()
    if (!token) return
    setLoading(true)
    Promise.all([geoApi.locations(token), settingsApi.get(token)])
      .then(([g, s]) => {
        setGeo(g)
        setSettings(s)
        // Fallback: if country/city is missing or not in the known list,
        // default to Hanoi/VN and persist it.
        const knownCity = g.cities.some((c) => c.code === s.city)
        const knownCountry = g.countries.some((c) => c.code === s.country)
        if (!knownCountry || !s.country || !knownCity || !s.city) {
          void save({ country: DEFAULT_COUNTRY, city: DEFAULT_CITY })
        }
      })
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : t("settings.loadFailed")
        toast.error(msg)
      })
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, accessToken, t])

  const country = settings.country ?? ""
  const city = settings.city ?? ""
  const timezone = settings.timezone ?? ""
  const tempUnit = settings.temp_unit ?? "C"

  const citiesForCountry = React.useMemo(
    () => (geo?.cities ?? []).filter((c) => c.country_code === country),
    [geo, country],
  )
  const cityTz = React.useMemo(
    () => (geo?.cities ?? []).find((c) => c.code === city)?.timezone ?? "",
    [geo, city],
  )

  const onCountryChange = (next: string) => {
    // Reset city + city-derived timezone when country changes.
    save({ country: next, city: null, timezone: null })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("settings.title")}</DialogTitle>
          <DialogDescription>{t("settings.subtitle")}</DialogDescription>
        </DialogHeader>

        <div className="relative">
          {(loading || saving) && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/40 backdrop-blur-sm">
              <LoadingSpinner size={48} />
            </div>
          )}
          <div className="flex flex-col gap-5 py-1">
            <SettingRow
              label={t("settings.general.country")}
              description={t("settings.general.countryDesc")}
            >
              <Select value={country} onValueChange={onCountryChange}>
                <SelectTrigger>
                  <SelectValue placeholder={t("settings.general.selectCountry")} />
                </SelectTrigger>
                <SelectContent>
                  {(geo?.countries ?? []).map((c) => (
                    <SelectItem key={c.code} value={c.code}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </SettingRow>

            <SettingRow
              label={t("settings.general.city")}
              description={t("settings.general.cityDesc")}
            >
              <Select
                value={city}
                onValueChange={(v) => save({ city: v, timezone: null })}
                disabled={!country}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t("settings.general.selectCity")} />
                </SelectTrigger>
                <SelectContent>
                  {citiesForCountry.map((c) => (
                    <SelectItem key={c.code} value={c.code}>
                      {c.display_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </SettingRow>

            <SettingRow
              label={t("settings.general.timezone")}
              description={t("settings.general.timezoneDesc")}
            >
              <Select value={timezone} onValueChange={(v) => save({ timezone: v })}>
                <SelectTrigger>
                  <SelectValue
                    placeholder={
                      cityTz
                        ? t("settings.general.timezoneAuto", { tz: cityTz })
                        : t("settings.general.selectTimezone")
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {TZ_OPTIONS.map((tz) => (
                    <SelectItem key={tz} value={tz}>
                      {tz}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {timezone && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-1 w-fit px-0 text-xs text-muted-foreground"
                  onClick={() => save({ timezone: null })}
                >
                  {t("settings.general.timezoneReset")}
                </Button>
              )}
            </SettingRow>

            <SettingRow
              label={t("settings.general.tempUnit")}
              description={t("settings.general.tempUnitDesc")}
            >
              <div className="inline-flex w-fit rounded-md border p-0.5">
                {(["C", "F"] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => save({ temp_unit: u })}
                    className={cn(
                      "rounded px-4 py-1 text-sm",
                      tempUnit === u
                        ? "bg-foreground text-background"
                        : "text-muted-foreground hover:bg-muted",
                    )}
                  >
                    °{u}
                  </button>
                ))}
              </div>
            </SettingRow>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
