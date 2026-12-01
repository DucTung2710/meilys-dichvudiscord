// Shared contract with the worker (`bot-rs/worker/src/gateway/events.rs`):
// the too-many-sessions action_log row is written with these exact literals.
export const SESSION_WARN_ACTION = "warning"
export const SESSION_WARN_STATUS = "too_many_sessions"

const STORAGE_KEY = "meilys.session.warnDismissed"
// Acknowledging the popup suppresses it for this account for 12h.
const SUPPRESS_TTL_MS = 12 * 60 * 60 * 1000

type Store = Record<string, number>

function readStore(): Store {
  if (typeof window === "undefined") return {}
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === "object" ? (parsed as Store) : {}
  } catch {
    return {}
  }
}

function writeStore(store: Store) {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
  } catch {
    // quota / private mode — silently drop, this is best-effort UX only
  }
}

function sweepStore(store: Store, now: number): Store {
  const cutoff = now - SUPPRESS_TTL_MS
  const next: Store = {}
  for (const accountId of Object.keys(store)) {
    const ts = store[accountId]
    if (typeof ts === "number" && ts >= cutoff) next[accountId] = ts
  }
  return next
}

/** True if the account acknowledged the warning within the last 12h. */
export function isSuppressed(accountId: number | string): boolean {
  const ts = readStore()[String(accountId)]
  if (typeof ts !== "number") return false
  return Date.now() - ts < SUPPRESS_TTL_MS
}

/** Stamp the acknowledgement for this account (and sweep expired entries). */
export function suppress(accountId: number | string): void {
  const now = Date.now()
  const store = sweepStore(readStore(), now)
  store[String(accountId)] = now
  writeStore(store)
}
