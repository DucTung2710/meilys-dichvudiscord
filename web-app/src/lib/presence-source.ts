import { accountsApi } from "@/lib/api/auth"
import { groupApi } from "@/lib/api/group"
import {
  presenceApi,
  type PresenceConfig,
  type PresenceKind,
  type PresenceSettings,
  type SettingsPatch,
  type SpotifyTrack,
} from "@/lib/api/presence"
import type { Scope } from "@/lib/scope/scope-context"

/** Abstracts where a presence editor reads/writes its configs. The account and
 *  group editors share one UI (`RichPresencePage`); only this source differs.
 *  `fetchRunning` powers the "selfbot is off" warning banner. */
export type PresenceSource = {
  /** Stable identity for React effect deps (account id or `group:{id}`). */
  key: string | number
  list: (token: string, kind: PresenceKind) => Promise<PresenceConfig[]>
  getSettings: (token: string) => Promise<PresenceSettings>
  patchSettings: (token: string, patch: SettingsPatch) => Promise<PresenceSettings>
  create: (
    token: string,
    body: { kind: PresenceKind; name: string; data: object },
  ) => Promise<PresenceConfig>
  update: (
    token: string,
    configId: number,
    body: { name?: string; data?: object },
  ) => Promise<PresenceConfig>
  remove: (token: string, configId: number) => Promise<{ ok: true }>
  spotifyLookup: (token: string, url: string) => Promise<SpotifyTrack>
  /** null when the concept doesn't apply (hides the banner). */
  fetchRunning: (token: string) => Promise<boolean | null>
}

export function accountPresenceSource(accountId: number): PresenceSource {
  return {
    key: accountId,
    list: (token, kind) => presenceApi.list(token, accountId, kind),
    getSettings: (token) => presenceApi.getSettings(token, accountId),
    patchSettings: (token, patch) => presenceApi.patchSettings(token, accountId, patch),
    create: (token, body) => presenceApi.create(token, accountId, body),
    update: (token, configId, body) =>
      presenceApi.update(token, accountId, configId, body),
    remove: (token, configId) => presenceApi.remove(token, accountId, configId),
    spotifyLookup: (token, url) => presenceApi.spotifyLookup(token, accountId, url),
    fetchRunning: async (token) => {
      try {
        const s = await accountsApi.state(token, accountId)
        return s.running
      } catch {
        return null
      }
    },
  }
}

export function groupPresenceSource(groupId: number): PresenceSource {
  return {
    key: `group:${groupId}`,
    list: (token, kind) => groupApi.presence.list(token, groupId, kind),
    getSettings: (token) => groupApi.presence.getSettings(token, groupId),
    patchSettings: (token, patch) =>
      groupApi.presence.patchSettings(token, groupId, patch),
    create: (token, body) => groupApi.presence.create(token, groupId, body),
    update: (token, configId, body) =>
      groupApi.presence.update(token, groupId, configId, body),
    remove: (token, configId) => groupApi.presence.remove(token, groupId, configId),
    spotifyLookup: (token, url) => groupApi.presence.spotifyLookup(token, groupId, url),
    fetchRunning: async (token) => {
      try {
        const o = await groupApi.overview(token, groupId)
        return o.members.some((m) => m.running)
      } catch {
        return null
      }
    },
  }
}

/** Resolve the presence source for the current URL scope. */
export function presenceSourceForScope(scope: Scope): PresenceSource {
  return scope.kind === "group"
    ? groupPresenceSource(scope.id)
    : accountPresenceSource(scope.id)
}
