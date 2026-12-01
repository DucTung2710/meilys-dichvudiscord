import { apiFetch } from "@/lib/api/client"

export type VoiceGuild = {
  id: string
  name: string
  icon_url?: string | null
  in_voice: boolean
  /** Group voice only: how many group members are in this guild. Undefined for
   *  single-account voice. */
  mutual_bots?: number
}

export type VoiceChannel = {
  id: string
  name: string
}

export type VoiceMember = {
  id: string
  username: string
  avatar_url?: string | null
  self_mute: boolean
  self_deaf: boolean
  streaming: boolean
  camera: boolean
}

export type VoiceSnapshot = {
  guild_id: string | null
  channel_id: string | null
  channel_name: string | null
  connected_at?: string | null
  flags: number
  members: VoiceMember[]
}

export type StatePayload = {
  guild_id: string
  channel_id: string | null
  flags: number
}

export const voiceApi = {
  guilds: (accessToken: string, accountId: number) =>
    apiFetch<VoiceGuild[]>(`/voice/${accountId}/guilds`, { accessToken }),
  channels: (accessToken: string, accountId: number, guildId: string) =>
    apiFetch<VoiceChannel[]>(
      `/voice/${accountId}/channels?guild_id=${encodeURIComponent(guildId)}`,
      { accessToken },
    ),
  state: (accessToken: string, accountId: number, body: StatePayload) =>
    apiFetch<VoiceSnapshot>(`/voice/${accountId}/state`, {
      method: "POST",
      body,
      accessToken,
    }),
  snapshot: (accessToken: string, accountId: number, guildId: string) =>
    apiFetch<VoiceSnapshot>(
      `/voice/${accountId}/snapshot?guild_id=${encodeURIComponent(guildId)}`,
      { accessToken },
    ),
}
