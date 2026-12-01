import * as React from "react"
import { useTranslation } from "react-i18next"
import { Trash2 } from "lucide-react"

import { cn } from "@/lib/utils"
import type {
  PresenceConfig,
  PresenceKind,
  ScheduleEntry,
} from "@/lib/api/presence"
import { Button } from "@/components/ui/button"
import { Segmented } from "@/components/presence/segmented"
import { TimeField } from "@/components/presence/time-field"
import { TimezoneField } from "@/components/presence/timezone-field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

interface Props {
  kind: PresenceKind
  /** Profiles the slots can point at (this kind's config list). */
  configs: PresenceConfig[]
  /** Persisted schedule for this kind (all weekdays). */
  entries: ScheduleEntry[]
  /** Commit a new schedule (replace-all). Called on Save. */
  onChange: (entries: ScheduleEntry[]) => void
  /** Owner timezone (IANA) used to place the "now" marker. Null → browser tz. */
  timezone: string | null
  /** Commit a new owner timezone (persists to user settings). */
  onTimezoneChange: (tz: string) => void
}

/** A single slot without its weekday — the unit edited in "daily" mode. */
type Slot = { time: string; config_id: number }

// weekday values are 0=Sunday..6=Saturday (matches the backend/worker). Tabs are
// shown Monday-first, which is the local convention.
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0]

function toMinute(time: string): number {
  const [h, m] = time.split(":").map((x) => parseInt(x, 10))
  if (Number.isNaN(h) || Number.isNaN(m)) return 0
  return h * 60 + m
}

const weekMinute = (e: ScheduleEntry) => e.weekday * 1440 + toMinute(e.time)
const byWeekMinute = (a: ScheduleEntry, b: ScheduleEntry) => weekMinute(a) - weekMinute(b)

/** Replicate a day's slots across all seven weekdays. */
function expandDaily(slots: Slot[]): ScheduleEntry[] {
  return DAY_ORDER.flatMap((weekday) => slots.map((s) => ({ weekday, ...s })))
}

/** Signature of one weekday's slots, for the uniform-across-days check. */
function daySignature(slots: ScheduleEntry[]): string {
  return slots
    .map((e) => `${e.time}=${e.config_id}`)
    .sort()
    .join(",")
}

/** True when every weekday holds the identical set of slots — the shape a
 *  "daily" schedule produces. Empty schedules count as daily (the default). */
function isUniform(entries: ScheduleEntry[]): boolean {
  if (entries.length === 0) return true
  const byDay = new Map<number, ScheduleEntry[]>()
  for (const e of entries) {
    const arr = byDay.get(e.weekday) ?? []
    arr.push(e)
    byDay.set(e.weekday, arr)
  }
  if (byDay.size !== 7) return false
  const sigs = new Set([...byDay.values()].map(daySignature))
  return sigs.size === 1
}

/** The representative day's slots — used to seed "daily" mode from stored data
 *  (or to collapse a weekly schedule when switching to daily). */
function collapseTemplate(entries: ScheduleEntry[]): Slot[] {
  if (entries.length === 0) return []
  const minDay = Math.min(...entries.map((e) => e.weekday))
  return entries
    .filter((e) => e.weekday === minDay)
    .map((e) => ({ time: e.time, config_id: e.config_id }))
    .sort((a, b) => toMinute(a.time) - toMinute(b.time))
}

/** Current weekday (0=Sun) + minute-of-day in the given IANA timezone. */
function nowPartsInTz(tz: string | null): { weekday: number; minute: number } {
  const now = new Date()
  const local = () => ({
    weekday: now.getDay(),
    minute: now.getHours() * 60 + now.getMinutes(),
  })
  if (!tz) return local()
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(now)
    const h = Number(parts.find((p) => p.type === "hour")?.value ?? "0") % 24
    const m = Number(parts.find((p) => p.type === "minute")?.value ?? "0")
    const wd = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[
      parts.find((p) => p.type === "weekday")?.value ?? ""
    ]
    return { weekday: wd ?? now.getDay(), minute: h * 60 + m }
  } catch {
    return local()
  }
}

/** The profile id the schedule is showing right now (in `tz`), or null if
 *  empty. Before the first slot of the week it wraps to the last — matching the
 *  worker's `pick_scheduled`. */
export function activeScheduleConfigId(
  entries: ScheduleEntry[],
  tz: string | null,
): number | null {
  if (entries.length === 0) return null
  const { weekday, minute } = nowPartsInTz(tz)
  const nowWmin = weekday * 1440 + minute
  const sorted = [...entries].sort(byWeekMinute)
  let active = sorted[sorted.length - 1]
  for (const e of sorted) {
    if (weekMinute(e) <= nowWmin) active = e
    else break
  }
  return active.config_id
}

export function ScheduleBuilder({
  kind,
  configs,
  entries,
  onChange,
  timezone,
  onTimezoneChange,
}: Props) {
  const { t } = useTranslation()
  const dayShort = t("presence.schedule.dayShort", {
    returnObjects: true,
    defaultValue: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  }) as string[]

  const [weekly, setWeekly] = React.useState(() => !isUniform(entries))
  // Sources of truth per mode: `daily` for the every-day template, `week` for
  // per-weekday. Only the active one is committed on save.
  const [daily, setDaily] = React.useState<Slot[]>(() => collapseTemplate(entries))
  const [week, setWeek] = React.useState<ScheduleEntry[]>(entries)
  const [now, setNow] = React.useState(() => nowPartsInTz(timezone))
  const [activeDay, setActiveDay] = React.useState(() => nowPartsInTz(timezone).weekday)

  // Re-seed both drafts + the mode whenever the persisted schedule changes.
  const entriesKey = JSON.stringify(entries)
  React.useEffect(() => {
    setWeekly(!isUniform(entries))
    setDaily(collapseTemplate(entries))
    setWeek(entries)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entriesKey])

  // Keep the "now" marker live without a reload.
  React.useEffect(() => {
    setNow(nowPartsInTz(timezone))
    const id = window.setInterval(() => setNow(nowPartsInTz(timezone)), 30_000)
    return () => window.clearInterval(id)
  }, [timezone])

  const configName = React.useCallback(
    (id: number) => configs.find((c) => c.id === id)?.name || t("presence.grid.untitled"),
    [configs, t],
  )
  const noConfigs = configs.length === 0

  // The effective full schedule for the current mode, used for save + dirty.
  const effective = React.useMemo(
    () => (weekly ? week : expandDaily(daily)),
    [weekly, week, daily],
  )
  const norm = (list: ScheduleEntry[]) => JSON.stringify([...list].sort(byWeekMinute))
  const dirty = norm(effective) !== norm(entries)
  const hasDup = React.useMemo(() => {
    const seen = new Set<string>()
    for (const e of effective) {
      const k = `${e.weekday}:${e.time}`
      if (seen.has(k)) return true
      seen.add(k)
    }
    return false
  }, [effective])

  const switchMode = (toWeekly: boolean) => {
    if (toWeekly === weekly) return
    if (toWeekly) setWeek(expandDaily(daily)) // seed each day from the template
    else setDaily(collapseTemplate(week)) // collapse to one representative day
    setWeekly(toWeekly)
  }

  const nextFreeTime = (used: Set<string>) => {
    for (let h = 0; h < 24; h++) {
      const cand = `${h.toString().padStart(2, "0")}:00`
      if (!used.has(cand)) return cand
    }
    return "12:00"
  }

  const save = () => {
    if (hasDup) return
    onChange([...effective].sort(byWeekMinute))
  }

  const modeOptions = [
    { value: "daily", label: t("presence.schedule.repeatDaily", { defaultValue: "Every day" }) },
    { value: "weekly", label: t("presence.schedule.repeatWeekly", { defaultValue: "Per weekday" }) },
  ]

  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          {t("presence.schedule.title", { defaultValue: "Schedule" })}
        </h2>
        <span className="text-xs text-muted-foreground">
          {timezone
            ? t("presence.schedule.tzNote", {
                tz: timezone,
                defaultValue: `Times use your timezone ({{tz}})`,
              })
            : t("presence.schedule.tzUnset", {
                defaultValue: "Times use your account timezone",
              })}{" "}
          <TimezoneField value={timezone} onChange={onTimezoneChange} />
        </span>
      </div>

      {/* Daily vs per-weekday mode */}
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-muted-foreground">
          {t("presence.schedule.repeatLabel", { defaultValue: "Repeat" })}
        </span>
        <Segmented
          className="w-auto"
          options={modeOptions}
          value={weekly ? "weekly" : "daily"}
          onChange={(v) => switchMode(v === "weekly")}
        />
      </div>

      <p className="text-xs text-muted-foreground">
        {weekly
          ? t("presence.schedule.explainerWeekly", {
              defaultValue:
                "Each weekday has its own slots. At each time your presence switches to the chosen profile and holds until the next slot.",
            })
          : t("presence.schedule.explainerDaily", {
              defaultValue:
                "The same slots run every day. At each time your presence switches to the chosen profile and holds until the next slot.",
            })}
      </p>

      {noConfigs ? (
        <p className="rounded-lg border border-dashed border-muted-foreground/40 p-3 text-center text-xs text-muted-foreground">
          {kind === "rich"
            ? t("presence.schedule.needConfigRich", {
                defaultValue: "Create a presence profile first, then schedule it.",
              })
            : t("presence.schedule.needConfigStatus", {
                defaultValue: "Create a status first, then schedule it.",
              })}
        </p>
      ) : weekly ? (
        <WeeklyEditor
          week={week}
          setWeek={setWeek}
          activeDay={activeDay}
          setActiveDay={setActiveDay}
          now={now}
          dayShort={dayShort}
          configs={configs}
          configName={configName}
          nextFreeTime={nextFreeTime}
          t={t}
        />
      ) : (
        <DailyEditor
          daily={daily}
          setDaily={setDaily}
          nowMinute={now.minute}
          configs={configs}
          configName={configName}
          nextFreeTime={nextFreeTime}
          t={t}
        />
      )}

      {!noConfigs && (
        <div className="flex items-center justify-end gap-2 pt-1">
          {hasDup && (
            <span className="text-xs text-destructive">
              {t("presence.schedule.dupTime", {
                defaultValue: "Two slots share a time on the same day.",
              })}
            </span>
          )}
          <Button type="button" size="sm" onClick={save} disabled={!dirty || hasDup}>
            {t("presence.schedule.save", { defaultValue: "Save schedule" })}
          </Button>
        </div>
      )}
    </div>
  )
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type TFn = (key: string, opts?: any) => any

function DailyEditor({
  daily,
  setDaily,
  nowMinute,
  configs,
  configName,
  nextFreeTime,
  t,
}: {
  daily: Slot[]
  setDaily: (next: Slot[]) => void
  nowMinute: number
  configs: PresenceConfig[]
  configName: (id: number) => string
  nextFreeTime: (used: Set<string>) => string
  t: TFn
}) {
  const sorted = [...daily].sort((a, b) => toMinute(a.time) - toMinute(b.time))
  return (
    <div className="flex flex-col gap-2">
      {sorted.length > 0 && (
        <Timeline
          entries={sorted.map((s) => ({ weekday: 0, ...s }))}
          nowMinute={nowMinute}
          configName={configName}
        />
      )}
      {daily.length === 0 && (
        <p className="rounded-lg border border-dashed border-muted-foreground/40 p-3 text-center text-xs text-muted-foreground">
          {t("presence.schedule.empty", {
            defaultValue: "No time slots yet. Add one to build your day.",
          })}
        </p>
      )}
      {daily.map((slot, index) => (
        <SlotRow
          key={index}
          time={slot.time}
          configId={slot.config_id}
          configs={configs}
          onTime={(v) => setDaily(daily.map((s, i) => (i === index ? { ...s, time: v } : s)))}
          onConfig={(v) =>
            setDaily(daily.map((s, i) => (i === index ? { ...s, config_id: v } : s)))
          }
          onRemove={() => setDaily(daily.filter((_, i) => i !== index))}
          t={t}
        />
      ))}
      <AddSlotButton
        onClick={() =>
          setDaily([
            ...daily,
            { time: nextFreeTime(new Set(daily.map((s) => s.time))), config_id: configs[0].id },
          ])
        }
        t={t}
      />
    </div>
  )
}

function WeeklyEditor({
  week,
  setWeek,
  activeDay,
  setActiveDay,
  now,
  dayShort,
  configs,
  configName,
  nextFreeTime,
  t,
}: {
  week: ScheduleEntry[]
  setWeek: React.Dispatch<React.SetStateAction<ScheduleEntry[]>>
  activeDay: number
  setActiveDay: (d: number) => void
  now: { weekday: number; minute: number }
  dayShort: string[]
  configs: PresenceConfig[]
  configName: (id: number) => string
  nextFreeTime: (used: Set<string>) => string
  t: TFn
}) {
  const dayRows = week
    .map((e, i) => ({ e, i }))
    .filter((r) => r.e.weekday === activeDay)
    .sort((a, b) => toMinute(a.e.time) - toMinute(b.e.time))
  const daySorted = dayRows.map((r) => r.e)
  const dayCounts: Record<number, number> = {}
  for (const e of week) dayCounts[e.weekday] = (dayCounts[e.weekday] ?? 0) + 1

  const copyToAllDays = () => {
    const base = daySorted.map((e) => ({ time: e.time, config_id: e.config_id }))
    setWeek(expandDaily(base))
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-1">
        {DAY_ORDER.map((wd) => {
          const isActive = wd === activeDay
          const isToday = wd === now.weekday
          return (
            <button
              key={wd}
              type="button"
              onClick={() => setActiveDay(wd)}
              className={cn(
                "relative flex-1 rounded-md py-1 text-center text-xs font-medium transition",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted/40 text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
            >
              {dayShort[wd] ?? wd}
              {isToday && (
                <span
                  className={cn(
                    "absolute right-1 top-1 size-1.5 rounded-full",
                    isActive ? "bg-primary-foreground" : "bg-primary",
                  )}
                />
              )}
              {(dayCounts[wd] ?? 0) > 0 && (
                <span className="ml-1 opacity-70">{dayCounts[wd]}</span>
              )}
            </button>
          )
        })}
      </div>

      {daySorted.length > 0 && (
        <Timeline
          entries={daySorted}
          nowMinute={now.weekday === activeDay ? now.minute : null}
          configName={configName}
        />
      )}
      {daySorted.length === 0 && (
        <p className="rounded-lg border border-dashed border-muted-foreground/40 p-3 text-center text-xs text-muted-foreground">
          {t("presence.schedule.emptyDay", { defaultValue: "No slots for this day yet." })}
        </p>
      )}

      {dayRows.map(({ e: entry, i: index }) => (
        <SlotRow
          key={index}
          time={entry.time}
          configId={entry.config_id}
          configs={configs}
          onTime={(v) => setWeek((d) => d.map((e, i) => (i === index ? { ...e, time: v } : e)))}
          onConfig={(v) =>
            setWeek((d) => d.map((e, i) => (i === index ? { ...e, config_id: v } : e)))
          }
          onRemove={() => setWeek((d) => d.filter((_, i) => i !== index))}
          t={t}
        />
      ))}

      <div className="flex flex-wrap items-center gap-2">
        <AddSlotButton
          onClick={() =>
            setWeek((d) => [
              ...d,
              {
                weekday: activeDay,
                time: nextFreeTime(new Set(daySorted.map((e) => e.time))),
                config_id: configs[0].id,
              },
            ])
          }
          t={t}
        />
        {daySorted.length > 0 && (
          <button
            type="button"
            onClick={copyToAllDays}
            className="flex items-center gap-1.5 rounded-lg border border-muted-foreground/30 px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:bg-accent hover:text-foreground"
          >
            {t("presence.schedule.copyToAll", { defaultValue: "Copy to all days" })}
          </button>
        )}
      </div>
    </div>
  )
}

function SlotRow({
  time,
  configId,
  configs,
  onTime,
  onConfig,
  onRemove,
  t,
}: {
  time: string
  configId: number
  configs: PresenceConfig[]
  onTime: (v: string) => void
  onConfig: (v: number) => void
  onRemove: () => void
  t: TFn
}) {
  return (
    <div className="flex items-center gap-2 rounded-lg border bg-background/40 p-2">
      <TimeField value={time} onChange={onTime} className="w-24 shrink-0" />
      <span className="text-xs text-muted-foreground">→</span>
      <Select value={String(configId)} onValueChange={(v) => onConfig(Number(v))}>
        <SelectTrigger size="sm" className="h-8 flex-1">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {configs.map((c) => (
            <SelectItem key={c.id} value={String(c.id)}>
              {c.name || t("presence.grid.untitled")}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <button
        type="button"
        onClick={onRemove}
        aria-label={t("presence.schedule.removeSlot", { defaultValue: "Remove slot" })}
        className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground/70 transition hover:bg-destructive/10 hover:text-destructive"
      >
        <Trash2 className="size-4" />
      </button>
    </div>
  )
}

function AddSlotButton({ onClick, t }: { onClick: () => void; t: TFn }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-1.5 rounded-lg border border-dashed border-muted-foreground/40 px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:border-primary/60 hover:text-primary"
    >
      {t("presence.schedule.addSlot", { defaultValue: "Add time slot" })}
    </button>
  )
}

function Timeline({
  entries,
  nowMinute,
  configName,
}: {
  entries: ScheduleEntry[]
  nowMinute: number | null
  configName: (id: number) => string
}) {
  // Segments run from each slot to the next, wrapping the last around midnight
  // back to the first. Widths are proportional to duration / 1440.
  const segments = entries.map((e, i) => {
    const start = toMinute(e.time)
    const next =
      i + 1 < entries.length ? toMinute(entries[i + 1].time) : toMinute(entries[0].time) + 1440
    return { span: Math.max(1, next - start), config_id: e.config_id, time: e.time }
  })
  const total = segments.reduce((s, seg) => s + seg.span, 0) || 1
  const originMin = toMinute(entries[0].time)
  const showNow = nowMinute != null
  const nowOffset = showNow ? (((nowMinute as number) - originMin) % 1440 + 1440) % 1440 : 0
  const nowPct = Math.min(99.5, Math.max(0, (nowOffset / total) * 100))
  const nowLabel = showNow
    ? `${Math.floor((nowMinute as number) / 60)
        .toString()
        .padStart(2, "0")}:${((nowMinute as number) % 60).toString().padStart(2, "0")}`
    : ""

  return (
    <div className="flex flex-col gap-1">
      <div className="relative h-4">
        {showNow && (
          <span
            className="absolute -translate-x-1/2 whitespace-nowrap rounded bg-primary px-1 font-mono text-[10px] font-medium tabular-nums text-primary-foreground"
            style={{ left: `${nowPct}%` }}
          >
            {nowLabel}
          </span>
        )}
      </div>
      <div className="relative flex h-8 w-full overflow-hidden rounded-lg border">
        {segments.map((seg, i) => (
          <div
            key={i}
            className="flex items-center justify-center overflow-hidden border-r border-black/20 bg-white last:border-r-0"
            style={{ width: `${(seg.span / total) * 100}%` }}
            title={`${seg.time} — ${configName(seg.config_id)}`}
          >
            <span className="truncate px-1 text-[10px] font-medium text-black">
              {configName(seg.config_id)}
            </span>
          </div>
        ))}
        {showNow && (
          <div
            className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-primary"
            style={{ left: `${nowPct}%` }}
          />
        )}
      </div>
      <div className="flex justify-between text-[10px] text-muted-foreground/70">
        {segments.map((seg, i) => (
          <span key={i}>{seg.time}</span>
        ))}
      </div>
    </div>
  )
}
