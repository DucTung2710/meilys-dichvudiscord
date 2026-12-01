import { apiFetch, cleanToken, buildRequestSignature, buildWsAuthQuery } from "@/lib/api/client"
import type {
  PresenceConfig,
  PresenceKind,
  PresenceSettings,
  SettingsPatch,
  SpotifyTrack,
} from "@/lib/api/presence"
import type {
  StatePayload,
  VoiceChannel,
  VoiceGuild,
  VoiceSnapshot,
} from "@/lib/api/voice"

export type Group = {
  id: number
  name: string
  created_at: string
  member_count: number
}

export type GroupMember = {
  id: number
  discord_id: string
  username: string
  global_name: string | null
  avatar: string | null
  premium_type: number | null
  added_at: string
  running: boolean
  invalid_token: boolean
  last_error: string | null
}

export type GroupOverview = {
  id: number
  name: string
  created_at: string
  members: GroupMember[]
}

/** Per-token result of a bulk add. `accepted` carries the parsed discord_id;
 *  rejected carries a reason code (malformed | duplicate_in_batch |
 *  already_linked | member_cap). `index` is 1-based into the submitted list. */
export type TokenAddResult = {
  index: number
  accepted: boolean
  member_id?: number
  discord_id?: string
  reason?: string
}

export type AddTokensOut = {
  results: TokenAddResult[]
  accepted: number
  rejected: number
}

export type MemberPowerResult = {
  member_id: number
  discord_id: string
  status: string
  message?: string
}

export type GroupPowerOut = {
  group_id: number
  action: string
  results: MemberPowerResult[]
}

export type GroupActionLogEntry = {
  id: number
  source: string
  action: string
  status: string
  message: string | null
  created_at: string
}

/** Frame streamed by the liveness WebSocket. Either a per-token result, the
 *  terminal `{ done }` summary, or an auth/protocol error. */
export type LivenessFrame =
  | {
      member_id: number
      discord_id: string
      status: "alive" | "dead" | "error"
      username: string | null
      avatar: string | null
    }
  | { done: true; alive: number; dead: number }
  | { error: { code: string; message: string } }

/** Build the `wss://` (or `ws://`) URL for the liveness stream from the same
 *  build-time API base the REST client uses. The browser `WebSocket` API can't
 *  send auth headers, so (1) the caller sends the auth frame as the first
 *  message (see `livenessAuthFrame`) for the backend, and (2) the URL carries
 *  `?sig=&prop=` (via `buildWsAuthQuery`) for Cloudflare edge validation. */
export async function livenessWsUrl(groupId: number): Promise<string> {
  const base = __API_BASE_URL__
  const wsBase = base.replace(/^http/i, "ws")
  return `${wsBase}/group/${groupId}/tokens/check?${await buildWsAuthQuery()}`
}

export async function powerWsUrl(groupId: number): Promise<string> {
  const base = __API_BASE_URL__
  const wsBase = base.replace(/^http/i, "ws")
  return `${wsBase}/group/${groupId}/power/stream?${await buildWsAuthQuery()}`
}

export async function voiceStateWsUrl(groupId: number): Promise<string> {
  const base = __API_BASE_URL__
  const wsBase = base.replace(/^http/i, "ws")
  return `${wsBase}/group/${groupId}/voice/state/stream?${await buildWsAuthQuery()}`
}

/** Per-member power status streamed by the power WebSocket. */
export type PowerMemberStatus =
  | "pending"
  | "running"
  | "stopped"
  | "offline"
  | "invalid"
  | "error"

export type PowerFrame =
  | {
      member_id: number
      discord_id: string
      status: PowerMemberStatus
      message?: string | null
    }
  | { done: true; action: string; ok: number; failed: number }
  | { error: { code: string; message: string } }

type PowerStreamHandlers = {
  onMember?: (frame: {
    member_id: number
    discord_id: string
    status: PowerMemberStatus
    message?: string | null
  }) => void
  onDone?: (frame: { action: string; ok: number; failed: number }) => void
  onError?: (err: { code: string; message: string }) => void
  onClose?: () => void
}

/** Open the group power WebSocket, authenticate via the first-message handshake
 *  (browser `WebSocket` can't set headers), send the command, and stream each
 *  member's `pending → running/stopped/offline/invalid/error` result. Resolves
 *  with the socket so the caller can close it early. */
export async function openGroupPowerStream(
  accessToken: string,
  groupId: number,
  action: "start" | "stop" | "restart",
  handlers: PowerStreamHandlers,
  challengeToken?: string | null,
): Promise<WebSocket> {
  const ws = new WebSocket(await powerWsUrl(groupId))
  ws.onopen = () => {
    ws.send(livenessAuthFrame(accessToken))
    // Captcha only guards starting; the backend ignores challenge_token for
    // stop/restart. WS can't set headers, so it rides inside the command frame.
    ws.send(JSON.stringify({ action, challenge_token: challengeToken ?? undefined }))
  }
  ws.onmessage = (ev) => {
    let frame: PowerFrame
    try {
      frame = JSON.parse(ev.data as string) as PowerFrame
    } catch {
      return
    }
    if ("error" in frame) {
      handlers.onError?.(frame.error)
      return
    }
    if ("done" in frame) {
      handlers.onDone?.({ action: frame.action, ok: frame.ok, failed: frame.failed })
      ws.close()
      return
    }
    handlers.onMember?.(frame)
  }
  ws.onerror = () => handlers.onError?.({ code: "ws_error", message: "socket error" })
  ws.onclose = () => handlers.onClose?.()
  return ws
}

/** Per-member voice-join status streamed by the group voice-state WebSocket. */
export type VoiceJoinStatus =
  | "pending"
  | "connected"
  | "failed"
  | "offline"

export type VoiceJoinFrame =
  | {
      member_id: number
      discord_id: string
      status: VoiceJoinStatus
      message?: string | null
    }
  | { done: true; ok: number; failed: number }
  | { error: { code: string; message: string } }

type VoiceStreamHandlers = {
  onMember?: (frame: {
    member_id: number
    discord_id: string
    status: VoiceJoinStatus
    message?: string | null
  }) => void
  onDone?: (frame: { ok: number; failed: number }) => void
  onError?: (err: { code: string; message: string }) => void
  onClose?: () => void
}

/** Open the group voice-state WebSocket, authenticate via the first-message
 *  handshake, send one voice-state command, and stream each member's
 *  `pending → connected/failed/offline` result. The backend fans out per member
 *  concurrently so many tokens don't serialize behind one 30s HTTP call. Resolves
 *  with the socket so the caller can close it early. */
export async function openGroupVoiceStream(
  accessToken: string,
  groupId: number,
  body: StatePayload,
  handlers: VoiceStreamHandlers,
): Promise<WebSocket> {
  const ws = new WebSocket(await voiceStateWsUrl(groupId))
  ws.onopen = () => {
    ws.send(livenessAuthFrame(accessToken))
    ws.send(JSON.stringify(body))
  }
  ws.onmessage = (ev) => {
    let frame: VoiceJoinFrame
    try {
      frame = JSON.parse(ev.data as string) as VoiceJoinFrame
    } catch {
      return
    }
    if ("error" in frame) {
      handlers.onError?.(frame.error)
      return
    }
    if ("done" in frame) {
      handlers.onDone?.({ ok: frame.ok, failed: frame.failed })
      ws.close()
      return
    }
    handlers.onMember?.(frame)
  }
  ws.onerror = () => handlers.onError?.({ code: "ws_error", message: "socket error" })
  ws.onclose = () => handlers.onClose?.()
  return ws
}

/** First-message auth frame mirroring the backend `AuthFrame` handshake. The
 *  signature is the same camouflage 64-hex the REST `X-Request-Signature`
 *  carries (shared `buildRequestSignature`); when the edge disables the check
 *  the backend ignores it. */
export function livenessAuthFrame(accessToken: string): string {
  return JSON.stringify({ token: accessToken, signature: buildRequestSignature() })
}

export const groupApi = {
  list: (accessToken: string) => apiFetch<Group[]>(`/group`, { accessToken }),
  create: (accessToken: string, name: string) =>
    apiFetch<Group>(`/group`, { method: "POST", body: { name }, accessToken }),
  remove: (accessToken: string, groupId: number) =>
    apiFetch<{ ok: true }>(`/group/${groupId}`, { method: "DELETE", accessToken }),
  overview: (accessToken: string, groupId: number) =>
    apiFetch<GroupOverview>(`/group/${groupId}`, { accessToken }),
  addTokens: (accessToken: string, groupId: number, tokens: string[]) =>
    apiFetch<AddTokensOut>(`/group/${groupId}/tokens`, {
      method: "POST",
      body: { tokens: tokens.map(cleanToken) },
      accessToken,
    }),
  removeMember: (accessToken: string, groupId: number, memberId: number) =>
    apiFetch<{ ok: true }>(`/group/${groupId}/members/${memberId}`, {
      method: "DELETE",
      accessToken,
    }),
  replaceMemberToken: (
    accessToken: string,
    groupId: number,
    memberId: number,
    token: string,
  ) =>
    apiFetch<{ ok: true }>(`/group/${groupId}/members/${memberId}/token`, {
      method: "POST",
      body: { token: cleanToken(token) },
      accessToken,
    }),
  power: (accessToken: string, groupId: number, action: "start" | "stop" | "restart") =>
    apiFetch<GroupPowerOut>(`/group/${groupId}/power`, {
      method: "POST",
      body: { action },
      accessToken,
    }),
  log: (accessToken: string, groupId: number, limit = 30) =>
    apiFetch<GroupActionLogEntry[]>(`/group/${groupId}/log?limit=${limit}`, {
      accessToken,
    }),

  // shared presence config (keyed by group)
  presence: {
    list: (accessToken: string, groupId: number, kind: PresenceKind) =>
      apiFetch<PresenceConfig[]>(`/group/${groupId}/presence?kind=${kind}`, {
        accessToken,
      }),
    create: (
      accessToken: string,
      groupId: number,
      body: { kind: PresenceKind; name: string; data: object },
    ) =>
      apiFetch<PresenceConfig>(`/group/${groupId}/presence`, {
        method: "POST",
        body,
        accessToken,
      }),
    update: (
      accessToken: string,
      groupId: number,
      configId: number,
      body: { name?: string; data?: object },
    ) =>
      apiFetch<PresenceConfig>(`/group/${groupId}/presence/${configId}`, {
        method: "PUT",
        body,
        accessToken,
      }),
    remove: (accessToken: string, groupId: number, configId: number) =>
      apiFetch<{ ok: true }>(`/group/${groupId}/presence/${configId}`, {
        method: "DELETE",
        accessToken,
      }),
    getSettings: (accessToken: string, groupId: number) =>
      apiFetch<PresenceSettings>(`/group/${groupId}/presence/settings`, {
        accessToken,
      }),
    patchSettings: (accessToken: string, groupId: number, body: SettingsPatch) =>
      apiFetch<PresenceSettings>(`/group/${groupId}/presence/settings`, {
        method: "PATCH",
        body,
        accessToken,
      }),
    spotifyLookup: (accessToken: string, groupId: number, url: string) =>
      apiFetch<SpotifyTrack>(
        `/group/${groupId}/presence/spotify?url=${encodeURIComponent(url)}`,
        { accessToken },
      ),
  },

  // shared voice (whole group camps one channel)
  voice: {
    guilds: (accessToken: string, groupId: number) =>
      apiFetch<VoiceGuild[]>(`/group/${groupId}/voice/guilds`, { accessToken }),
    channels: (accessToken: string, groupId: number, guildId: string) =>
      apiFetch<VoiceChannel[]>(
        `/group/${groupId}/voice/channels?guild_id=${encodeURIComponent(guildId)}`,
        { accessToken },
      ),
    state: (accessToken: string, groupId: number, body: StatePayload) =>
      apiFetch<VoiceSnapshot>(`/group/${groupId}/voice/state`, {
        method: "POST",
        body,
        accessToken,
      }),
    snapshot: (accessToken: string, groupId: number, guildId: string) =>
      apiFetch<VoiceSnapshot>(
        `/group/${groupId}/voice/snapshot?guild_id=${encodeURIComponent(guildId)}`,
        { accessToken },
      ),
  },
}
