import { groupApi, openGroupVoiceStream, type VoiceJoinStatus } from "@/lib/api/group"
import {
  voiceApi,
  type StatePayload,
  type VoiceChannel,
  type VoiceGuild,
  type VoiceSnapshot,
} from "@/lib/api/voice"
import type { Scope } from "@/lib/scope/scope-context"

/** Callbacks a streaming voice-state apply reports through (group only). */
export type VoiceStreamHandlers = {
  onMember?: (m: {
    member_id: number
    discord_id: string
    status: VoiceJoinStatus
    message?: string | null
  }) => void
  onDone?: (d: { ok: number; failed: number }) => void
  onError?: (e: { code: string; message: string }) => void
  onClose?: () => void
}

/** Abstracts where the voice-camping UI reads/writes. Account and group voice
 *  share one page; a group camps ONE channel across all its tokens, so the same
 *  single-target UI applies. `recentKey` scopes the localStorage recent-guilds
 *  list so account and group histories don't collide.
 *
 *  `stateStream` is set only for the group source: it applies the voice target
 *  over a WebSocket, streaming per-member progress (a group can hold many tokens,
 *  which would time out a single HTTP request). The account source leaves it
 *  undefined and the page uses the plain `state` promise. */
export type VoiceSource = {
  recentKey: number | string
  guilds: (token: string) => Promise<VoiceGuild[]>
  channels: (token: string, guildId: string) => Promise<VoiceChannel[]>
  snapshot: (token: string, guildId: string) => Promise<VoiceSnapshot>
  state: (token: string, body: StatePayload) => Promise<VoiceSnapshot>
  stateStream?: (
    token: string,
    body: StatePayload,
    handlers: VoiceStreamHandlers,
  ) => void
}

export function accountVoiceSource(accountId: number): VoiceSource {
  return {
    recentKey: accountId,
    guilds: (token) => voiceApi.guilds(token, accountId),
    channels: (token, guildId) => voiceApi.channels(token, accountId, guildId),
    snapshot: (token, guildId) => voiceApi.snapshot(token, accountId, guildId),
    state: (token, body) => voiceApi.state(token, accountId, body),
  }
}

export function groupVoiceSource(groupId: number): VoiceSource {
  return {
    recentKey: `group:${groupId}`,
    guilds: (token) => groupApi.voice.guilds(token, groupId),
    channels: (token, guildId) => groupApi.voice.channels(token, groupId, guildId),
    snapshot: (token, guildId) => groupApi.voice.snapshot(token, groupId, guildId),
    // HTTP fallback (kept for completeness); the page prefers `stateStream`.
    state: (token, body) => groupApi.voice.state(token, groupId, body),
    stateStream: (token, body, handlers) => {
      // URL now built async (awaits the WS auth query). A build failure surfaces
      // through the same `onError` the socket errors use so the page unblocks.
      openGroupVoiceStream(token, groupId, body, handlers).catch(() =>
        handlers.onError?.({ code: "ws_error", message: "socket error" }),
      )
    },
  }
}

/** Resolve the voice source for the current URL scope. */
export function voiceSourceForScope(scope: Scope): VoiceSource {
  return scope.kind === "group" ? groupVoiceSource(scope.id) : accountVoiceSource(scope.id)
}
