import * as React from "react"
import { useTranslation } from "react-i18next"

import { cn } from "@/lib/utils"
import { COUNTRY_ZONES } from "@/lib/data/timezone-countries"
import { Input } from "@/components/ui/input"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

interface TimezoneFieldProps {
  value: string | null
  onChange: (tz: string) => void
}

const FALLBACK_ZONES = [
  "UTC",
  "Asia/Ho_Chi_Minh",
  "Asia/Bangkok",
  "Asia/Tokyo",
  "Asia/Shanghai",
  "Europe/London",
  "Europe/Paris",
  "America/New_York",
  "America/Los_Angeles",
]

// zone id → ISO2 country code (first country wins for shared zones).
const ZONE_ISO: Record<string, string> = (() => {
  const map: Record<string, string> = {}
  for (const [iso, zones] of Object.entries(COUNTRY_ZONES)) {
    for (const z of zones.split(" ")) if (!(z in map)) map[z] = iso
  }
  return map
})()

function makeRegion(locale: string): Intl.DisplayNames | null {
  try {
    return new Intl.DisplayNames([locale], { type: "region" })
  } catch {
    return null
  }
}
const REGION_EN = makeRegion("en")
const REGION_VI = makeRegion("vi")

function countryTokens(zone: string): string {
  const iso = ZONE_ISO[zone]
  if (!iso) return ""
  const out = [iso]
  for (const dn of [REGION_EN, REGION_VI]) {
    try {
      const name = dn?.of(iso)
      if (name && name !== iso) out.push(name)
    } catch {
      /* ignore */
    }
  }
  return out.join(" ")
}

const SYNONYMS: { match: string[]; kw: string }[] = [
  { match: ["ho_chi_minh", "saigon"], kw: "sai gon saigon ha noi hanoi hcm" },
  { match: ["london"], kw: "england britain uk" },
  { match: ["new_york", "chicago", "denver", "los_angeles"], kw: "usa us america" },
  { match: ["amsterdam"], kw: "holland netherlands" },
  { match: ["dubai"], kw: "uae emirates" },
  { match: ["seoul"], kw: "south korea" },
  { match: ["pyongyang"], kw: "north korea" },
]

function allZones(): string[] {
  try {
    const fn = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] })
      .supportedValuesOf
    const list = fn?.("timeZone")
    return list && list.length ? list : FALLBACK_ZONES
  } catch {
    return FALLBACK_ZONES
  }
}

function norm(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/đ/g, "d")
    .replace(/[_/]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function offsetLabel(zone: string): string {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      timeZoneName: "shortOffset",
    }).formatToParts(new Date())
    const name = parts.find((p) => p.type === "timeZoneName")?.value ?? ""
    return name.replace("GMT", "UTC")
  } catch {
    return ""
  }
}

export function TimezoneField({ value, onChange }: TimezoneFieldProps) {
  const { t } = useTranslation()
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")
  const zones = React.useMemo(
    () =>
      allZones().map((zone) => {
        const offset = offsetLabel(zone)
        const zn = norm(zone)
        const syn = SYNONYMS.filter((a) => a.match.some((m) => zn.includes(norm(m))))
          .map((a) => a.kw)
          .join(" ")
        return {
          zone,
          offset,
          search: norm(`${zone} ${offset} ${countryTokens(zone)} ${syn}`),
        }
      }),
    [],
  )

  const filtered = React.useMemo(() => {
    const q = norm(query)
    const list = q ? zones.filter((z) => z.search.includes(q)) : zones
    return list.slice(0, 400)
  }, [zones, query])

  const selectedRef = React.useRef<HTMLButtonElement | null>(null)
  React.useEffect(() => {
    if (open) {
      setQuery("")
      requestAnimationFrame(() =>
        selectedRef.current?.scrollIntoView({ block: "center" }),
      )
    }
  }, [open])

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="underline underline-offset-2 hover:text-foreground"
        >
          {t("presence.schedule.tzEdit", { defaultValue: "change" })}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 p-0">
        <div className="border-b p-2">
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("presence.schedule.tzSearch", {
              defaultValue: "Search timezone…",
            })}
            className="h-8"
          />
        </div>
        <div className="max-h-56 overflow-y-auto p-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {filtered.length === 0 ? (
            <p className="px-2 py-3 text-center text-xs text-muted-foreground">
              {t("presence.schedule.tzNoMatch", { defaultValue: "No match" })}
            </p>
          ) : (
            filtered.map(({ zone, offset }) => {
              const active = zone === value
              return (
                <button
                  key={zone}
                  ref={active ? selectedRef : undefined}
                  type="button"
                  onClick={() => {
                    onChange(zone)
                    setOpen(false)
                  }}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-md px-2 py-1 text-left text-xs transition",
                    active
                      ? "bg-primary/15 font-medium text-primary"
                      : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
                  )}
                >
                  <span className="truncate">{zone}</span>
                  {offset && (
                    <span className="shrink-0 font-mono tabular-nums opacity-60">
                      {offset}
                    </span>
                  )}
                </button>
              )
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
