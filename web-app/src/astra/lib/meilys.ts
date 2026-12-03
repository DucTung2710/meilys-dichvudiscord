// The astra UI's link to the real Meilys server (same origin, cookie session).
// Every astra store that used to keep fake local data now reads and writes through here.

export class MeilysError extends Error {
  readonly status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export async function meilys<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const response = await fetch(path, {
    method: init.method ?? "GET",
    credentials: "same-origin",
    cache: "no-store",
    headers: init.body === undefined ? undefined : { "content-type": "application/json" },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  })
  const data = (await response.json().catch(() => null)) as Record<string, unknown> | null
  // A 200 that isn't JSON (proxy/Cloudflare page, old server without the API) must not pass as data.
  if (response.ok && data === null) throw new MeilysError("Máy chủ trả về dữ liệu không hợp lệ.", response.status)
  if (!response.ok) throw new MeilysError(typeof data?.error === "string" ? data.error : `HTTP ${response.status}`, response.status)
  return data as T
}

export type MeilysSlot = {
  id: string
  tokenUserId: string | null
  tokenUsername: string | null
  tokenState: "active" | "invalid" | "none"
  active: boolean
  expiresAt: number
  configLimit?: number
}

export type MeilysBilling = {
  ownerId: string
  plan: { id: string; expiresAt: number } | null
  planVersion: number
  balance: number
  slots: MeilysSlot[]
}

export type MeilysMe = {
  loggedIn: boolean
  admin: boolean
  user?: { id: string; username: string; avatar: string | null }
}

export type MeilysProfile = {
  id: string
  username: string
  globalName: string | null
  avatarUrl: string | null
  bannerUrl: string | null
  accentColor: string | null
  premiumType: number | null
}

export const getMe = () => meilys<MeilysMe>("/api/me")
export const getBilling = () => meilys<MeilysBilling>("/api/billing")
export const getProfile = (slotId: string) =>
  meilys<{ profile: MeilysProfile }>(`/api/discord/profile?slotId=${encodeURIComponent(slotId)}`).then((r) => r.profile)
export const logout = () => fetch("/auth/logout", { method: "POST", credentials: "same-origin" })
export const loginUrl = (next = "/select") => `/auth/discord?next=${encodeURIComponent(next)}`

// Slot config files (scene.json = Rich Presence, status.json = custom status).
export type SlotFiles = {
  files: { config: Record<string, unknown> | null; status: Record<string, unknown> | null }
  disabled: { config: boolean; status: boolean }
}
export const getSlotFiles = (slotId: string) =>
  meilys<SlotFiles>(`/api/config?slotId=${encodeURIComponent(slotId)}`).then((r) => ({
    files: { config: r.files?.config ?? null, status: r.files?.status ?? null },
    // An unbound slot answers without `disabled`.
    disabled: { config: Boolean(r.disabled?.config), status: Boolean(r.disabled?.status) },
  }))
export const saveSlotFile = (slotId: string, file: "config" | "status", data: unknown) =>
  meilys("/api/config", { method: "POST", body: { slotId, file, data } })
export const toggleSlotFile = (slotId: string, file: "config" | "status", enabled: boolean) =>
  meilys("/api/config/toggle", { method: "POST", body: { slotId, file, enabled } })
