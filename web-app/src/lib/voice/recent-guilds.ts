const STORAGE_KEY = "meilys.voice.recentGuilds"
const RECENT_TTL_MS = 30 * 24 * 60 * 60 * 1000

type Entry = { count: number; lastSeenAt: number }
type Store = Record<string, Record<string, Entry>>

export type RecentEntry = Entry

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
  const cutoff = now - RECENT_TTL_MS
  const next: Store = {}
  for (const accountId of Object.keys(store)) {
    const guilds = store[accountId]
    const kept: Record<string, Entry> = {}
    for (const guildId of Object.keys(guilds)) {
      const e = guilds[guildId]
      if (e && typeof e.lastSeenAt === "number" && e.lastSeenAt >= cutoff) {
        kept[guildId] = e
      }
    }
    if (Object.keys(kept).length > 0) next[accountId] = kept
  }
  return next
}

/** Increment the counter for (accountId, guildId) and stamp lastSeenAt.
 *  `accountId` is any stable scope key (account id or `group:{id}`). */
export function bumpRecentGuild(accountId: number | string, guildId: string): void {
  const now = Date.now()
  const store = sweepStore(readStore(), now)
  const key = String(accountId)
  const bucket = store[key] ?? {}
  const prev = bucket[guildId]
  bucket[guildId] = {
    count: (prev?.count ?? 0) + 1,
    lastSeenAt: now,
  }
  store[key] = bucket
  writeStore(store)
}

/**
 * Return the (non-expired) priority map for an account, keyed by guildId.
 * Empty object → no priority, caller should render the plain list.
 */
export function getRecentGuilds(
  accountId: number | string | null | undefined,
): Record<string, Entry> {
  if (accountId == null) return {}
  const now = Date.now()
  const swept = sweepStore(readStore(), now)
  // Persist the swept version so expired entries don't stick around.
  writeStore(swept)
  return swept[String(accountId)] ?? {}
}
