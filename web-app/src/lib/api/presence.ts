import { apiFetch } from "@/lib/api/client"

export type PresenceKind = "rich" | "status"
export type PresenceMode = "off" | "random" | "loop" | "static" | "schedule"
export type ReloadSeconds = 5 | 10 | 20 | 60 | 120 | 180 | 300 | 600 | 3600

export interface PresenceConfig {
  id: number
  kind: PresenceKind
  name: string
  data: Record<string, unknown>
  created_at: string
  updated_at: string
}

/** One slot of a weekly schedule: on `weekday` (0=Sunday..6=Saturday) at `time`
 *  ("HH:MM", 24h) this kind switches to `config_id` and holds until the next
 *  slot. */
export interface ScheduleEntry {
  weekday: number
  time: string
  config_id: number
}

export interface PresenceSettings {
  presence_mode: PresenceMode
  presence_reload_seconds: ReloadSeconds
  presence_static_id: number | null
  presence_schedule: ScheduleEntry[]
  status_mode: PresenceMode
  status_reload_seconds: ReloadSeconds
  status_static_id: number | null
  status_schedule: ScheduleEntry[]
  online_as_vr: boolean
}

export type SettingsPatch = Partial<{
  presence_mode: PresenceMode
  presence_reload_seconds: ReloadSeconds
  presence_static_id: number | null
  presence_schedule: ScheduleEntry[]
  status_mode: PresenceMode
  status_reload_seconds: ReloadSeconds
  status_static_id: number | null
  status_schedule: ScheduleEntry[]
  online_as_vr: boolean
}>

export interface SpotifyTrack {
  track_id: string
  name: string
  artist: string
  duration_ms: number
  image: string | null
}

export const presenceApi = {
  spotifyLookup: (accessToken: string, accountId: number, url: string) =>
    apiFetch<SpotifyTrack>(
      `/account/${accountId}/presence/spotify?url=${encodeURIComponent(url)}`,
      { accessToken },
    ),
  list: (accessToken: string, accountId: number, kind: PresenceKind) =>
    apiFetch<PresenceConfig[]>(
      `/account/${accountId}/presence/config?kind=${kind}`,
      { accessToken },
    ),
  create: (
    accessToken: string,
    accountId: number,
    body: { kind: PresenceKind; name: string; data: object },
  ) =>
    apiFetch<PresenceConfig>(`/account/${accountId}/presence/config`, {
      method: "POST",
      body,
      accessToken,
    }),
  update: (
    accessToken: string,
    accountId: number,
    configId: number,
    body: { name?: string; data?: object },
  ) =>
    apiFetch<PresenceConfig>(
      `/account/${accountId}/presence/config/${configId}`,
      { method: "PATCH", body, accessToken },
    ),
  remove: (accessToken: string, accountId: number, configId: number) =>
    apiFetch<{ ok: true }>(
      `/account/${accountId}/presence/config/${configId}`,
      { method: "DELETE", accessToken },
    ),
  getSettings: (accessToken: string, accountId: number) =>
    apiFetch<PresenceSettings>(`/account/${accountId}/presence/setting`, {
      accessToken,
    }),
  patchSettings: (
    accessToken: string,
    accountId: number,
    body: SettingsPatch,
  ) =>
    apiFetch<PresenceSettings>(`/account/${accountId}/presence/setting`, {
      method: "PATCH",
      body,
      accessToken,
    }),
}