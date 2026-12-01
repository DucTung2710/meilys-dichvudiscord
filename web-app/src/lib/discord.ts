const DISCORD_EPOCH_MS = 1420070400000

/** Convert a Discord snowflake to its creation Date. */
export function snowflakeToDate(snowflake: string | number): Date | null {
  try {
    const bi = typeof snowflake === "string" ? BigInt(snowflake) : BigInt(snowflake)
    const ms = Number(bi >> 22n) + DISCORD_EPOCH_MS
    if (!Number.isFinite(ms)) return null
    return new Date(ms)
  } catch {
    return null
  }
}

/** "YYYY-MM-DD HH:MM:SS" in the user's local time. */
export function formatTimestamp(date: Date | null): string {
  if (!date) return "—"
  const pad = (n: number) => n.toString().padStart(2, "0")
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  )
}

/** Compact "1d 2h 3m 4s" (skips leading zero units). */
export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return "—"
  const sec = Math.floor(ms / 1000)
  const d = Math.floor(sec / 86400)
  const h = Math.floor((sec % 86400) / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  const parts: string[] = []
  if (d) parts.push(`${d}d`)
  if (d || h) parts.push(`${h}h`)
  if (d || h || m) parts.push(`${m}m`)
  parts.push(`${s}s`)
  return parts.join(" ")
}

/** Free=100, Nitro Classic (1)=100, Nitro (2)=200. */
export function serverLimit(premiumType: number | null | undefined): number {
  return premiumType === 2 ? 200 : 100
}