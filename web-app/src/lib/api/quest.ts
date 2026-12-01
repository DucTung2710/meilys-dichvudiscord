import { apiFetch } from "@/lib/api/client"

export type QuestCard = {
  id: string
  name: string
  publisher?: string | null
  hero_url?: string | null
  video_url?: string | null
  tile_url?: string | null
  expires_at?: string | null
  orb_quantity?: number | null
  premium_orb_quantity?: number | null
  task_type?: string | null
  seconds_needed: number
  seconds_done: number
  enrolled: boolean
  completed: boolean
  claimed: boolean
  expired: boolean
  supported: boolean
  active: boolean
}

export type QuestList = {
  quests: QuestCard[]
  active: string[]
}

export type QuestSettings = {
  autocheck_enabled: boolean
  concurrency: number
  max_concurrency: number
  paid: boolean
}

export type QuestSettingsPatch = Partial<{
  autocheck_enabled: boolean
  concurrency: number
}>

export const questApi = {
  list: (accessToken: string, accountId: number) =>
    apiFetch<QuestList>(`/quest/${accountId}/list`, { accessToken }),
  start: (accessToken: string, accountId: number, questId: string) =>
    apiFetch<QuestCard>(`/quest/${accountId}/start`, {
      method: "POST",
      body: { quest_id: questId },
      accessToken,
    }),
  stop: (accessToken: string, accountId: number, questId: string) =>
    apiFetch<{ quest_id: string; active: boolean }>(
      `/quest/${accountId}/stop`,
      { method: "POST", body: { quest_id: questId }, accessToken },
    ),
  getSettings: (accessToken: string, accountId: number) =>
    apiFetch<QuestSettings>(`/quest/${accountId}/setting`, { accessToken }),
  patchSettings: (
    accessToken: string,
    accountId: number,
    body: QuestSettingsPatch,
  ) =>
    apiFetch<QuestSettings>(`/quest/${accountId}/setting`, {
      method: "PATCH",
      body,
      accessToken,
    }),
}
