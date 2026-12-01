//! Client-side mirror of the worker's presence placeholder engine
//! (`bot-rs/worker/src/placeholders.rs`), used only to render a faithful
//! *preview*. Tokens like `{time}`, `{user}`, `{clock}`, `{random:…}` are
//! expanded here so the RPC preview shows what the running selfbot would
//! actually display.
//!
//! Parity notes vs. the worker:
//! - Server-only signals the browser cannot know (`{cpu}`, `{ram}`,
//!   `{temp}`/`{temperature}`) render as representative *sample* values so the
//!   layout is visible; the real bot substitutes live numbers.
//! - `{random:…}` picks the FIRST branch deterministically (the worker picks at
//!   random each tick) so the preview doesn't flicker between renders.
//! - Unknown `{tokens}` are left verbatim, exactly like the worker.

import { resolveVariablesText } from "@/lib/variables"

export type TempUnit = "C" | "F"

export interface PlaceholderCtx {
  username: string
  displayName: string
  userId: string
  /** IANA tz for `{time}` etc. `null` → browser default. */
  tz: string | null
  tempUnit: TempUnit
  /** Seconds since the preview mounted — drives `{uptime}`. */
  uptimeSec: number
}

const MAX_DT_FORMAT = 25

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const MONTHS_LONG = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
]
const DAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
const DAYS_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

interface WallClock {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
  weekdayIdx: number
}

/** Wall-clock components of `now` in the given tz (via Intl). */
function wallClock(now: Date, tz: string | null): WallClock {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone: tz || undefined,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    weekday: "short",
  })
  const parts = dtf.formatToParts(now)
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ""
  const weekdayIdx = Math.max(0, DAYS_SHORT.indexOf(get("weekday")))
  return {
    year: Number(get("year")) || 0,
    month: Number(get("month")) || 1,
    day: Number(get("day")) || 1,
    hour: Number(get("hour")) || 0,
    minute: Number(get("minute")) || 0,
    second: Number(get("second")) || 0,
    weekdayIdx,
  }
}

const pad2 = (n: number) => n.toString().padStart(2, "0")

/** Compact strftime subset covering the common specifiers. Unknown `%X` pass through. */
function strftime(fmt: string, wc: WallClock): string {
  let out = ""
  for (let i = 0; i < fmt.length; i++) {
    if (fmt[i] !== "%" || i === fmt.length - 1) {
      out += fmt[i]
      continue
    }
    const spec = fmt[++i]
    switch (spec) {
      case "Y": out += String(wc.year); break
      case "y": out += pad2(wc.year % 100); break
      case "m": out += pad2(wc.month); break
      case "d": out += pad2(wc.day); break
      case "e": out += wc.day.toString().padStart(2, " "); break
      case "H": out += pad2(wc.hour); break
      case "I": out += pad2(((wc.hour % 12) || 12)); break
      case "M": out += pad2(wc.minute); break
      case "S": out += pad2(wc.second); break
      case "p": out += wc.hour < 12 ? "AM" : "PM"; break
      case "b": out += MONTHS_SHORT[wc.month - 1] ?? ""; break
      case "B": out += MONTHS_LONG[wc.month - 1] ?? ""; break
      case "a": out += DAYS_SHORT[wc.weekdayIdx] ?? ""; break
      case "A": out += DAYS_LONG[wc.weekdayIdx] ?? ""; break
      case "%": out += "%"; break
      default: out += "%" + spec
    }
  }
  return out
}

/** `{sun}` — by local hour. Matches the worker's set. */
function sunEmoji(hour: number): string {
  if (hour >= 5 && hour <= 7) return "🌅"
  if (hour >= 8 && hour <= 16) return "☀️"
  if (hour >= 17 && hour <= 18) return "🌤️"
  if (hour >= 19 && hour <= 21) return "🌙"
  return "🌑"
}

/** `{clock}` — clock-face emoji with half-hour precision. */
function clockEmoji(hour: number, minute: number): string {
  const h12 = (hour + 11) % 12
  const FULL = ["🕛", "🕐", "🕑", "🕒", "🕓", "🕔", "🕕", "🕖", "🕗", "🕘", "🕙", "🕚"]
  const HALF = ["🕧", "🕜", "🕝", "🕞", "🕟", "🕠", "🕡", "🕢", "🕣", "🕤", "🕥", "🕦"]
  return minute >= 30 ? HALF[h12] : FULL[h12]
}

function formatUptime(sec: number): string {
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  return h > 0 ? `${h}:${pad2(m)}:${pad2(s)}` : `${m}:${pad2(s)}`
}

function resolveToken(body: string, ctx: PlaceholderCtx, wc: WallClock): string | null {
  if (body.startsWith("time|")) {
    const fmt = body.slice("time|".length)
    if (fmt.length > MAX_DT_FORMAT) return `invalid dt ${fmt}`
    return strftime(fmt, wc)
  }
  switch (body) {
    case "time":
      return `${pad2(wc.hour)}:${pad2(wc.minute)}`
    case "uptime":
      return formatUptime(ctx.uptimeSec)
    case "sun":
      return sunEmoji(wc.hour)
    case "weather":
      // Browser has no weather feed; approximate with the sky emoji for the hour.
      return sunEmoji(wc.hour)
    case "clock":
      return clockEmoji(wc.hour, wc.minute)
    case "temp":
    case "temperature":
      // Sample value — the running bot fills the live reading.
      return ctx.tempUnit === "F" ? "81°F" : "27°C"
    case "cpu":
      return "8%"
    case "ram":
      return "512 MiB"
    case "user":
    case "user_name":
      return ctx.username
    case "user_displayname":
      return ctx.displayName
    case "user_id":
      return ctx.userId
    default:
      return null
  }
}

/**
 * `{random: a | b | c}`, allowing one level of nested braces inside a branch
 * (so `{random: {clock} | {sun}}` parses). MUST stay byte-identical to the
 * worker (`placeholders::random_re`) and the backend validator
 * (`url_validate::random_re`) — keep all three in lockstep.
 */
const RANDOM_RE = /\{random:((?:[^{}]|\{[^{}]*\})*)\}/g

/** Resolve every `{random: a | b | c}` to its first branch (stable in preview). */
function resolveRandoms(text: string): string {
  return text.replace(RANDOM_RE, (_m, body: string) => {
    const branches = body.split("|").map((b) => b.trim())
    return branches[0] ?? ""
  })
}

/**
 * Expand all `{random: a | b | c}` tokens into the set of concrete strings that
 * could result (cartesian product over each token's branches). Mirrors the
 * backend validator (`url_validate::expand_randoms`) so URL validation here
 * checks exactly the branches the worker can emit. Non-random text (including
 * runtime tokens like `{user_id}`) is preserved verbatim. Capped to avoid
 * combinatorial blowup; past the cap we fall back to the raw string.
 */
export function expandRandoms(text: string): string[] {
  const MAX_EXPANSIONS = 64
  let results = [""]
  let last = 0
  RANDOM_RE.lastIndex = 0
  let m: RegExpExecArray | null
  while ((m = RANDOM_RE.exec(text)) !== null) {
    const before = text.slice(last, m.index)
    const branches = m[1].split("|").map((b) => b.trim())
    const next: string[] = []
    for (const prefix of results) {
      for (const branch of branches) {
        next.push(prefix + before + branch)
        if (next.length > MAX_EXPANSIONS) return [text]
      }
    }
    results = next
    last = m.index + m[0].length
  }
  const tail = text.slice(last)
  return results.map((r) => r + tail)
}

/** Expand all placeholders in `text`. Unknown `{tokens}` are left verbatim. */
export function expand(text: string, ctx: PlaceholderCtx, now: Date = new Date()): string {
  if (!text.includes("{")) return text
  const preResolved = resolveVariablesText(text, {
    now,
    uptimeSec: ctx.uptimeSec,
    username: ctx.displayName || ctx.username,
  })
  const withRandoms = resolveRandoms(preResolved)
  const wc = wallClock(now, ctx.tz)

  let out = ""
  let rest = withRandoms
  for (;;) {
    const idx = rest.indexOf("{")
    if (idx === -1) break
    out += rest.slice(0, idx)
    const after = rest.slice(idx + 1)
    const close = after.indexOf("}")
    if (close === -1) {
      out += rest.slice(idx)
      return out
    }
    const body = after.slice(0, close)
    const resolved = resolveToken(body.trim(), ctx, wc)
    out += resolved !== null ? resolved : `{${body}}`
    rest = after.slice(close + 1)
  }
  return out + rest
}

/** True if any time-dependent token is present — lets the caller drive a 1s tick. */
export function hasLiveToken(text: string): boolean {
  return /\{\s*(time|clock|sun|weather|uptime|hour|min|en=|day_night|emoji:clock)/.test(text)
}
