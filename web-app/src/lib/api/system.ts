import { apiFetch } from "@/lib/api/client"

export type NotifyChannel = {
  active: boolean
  messages: string[]
}

export type MaintenanceChannel = {
  active: boolean
  message: string
}

export type SystemStatus = {
  notify: NotifyChannel
  maintenance: MaintenanceChannel
}

export type LandingStatus = {
  active: boolean
  messages: string[]
}

export const systemApi = {
  status: (accessToken: string) =>
    apiFetch<SystemStatus>("/system/status", { accessToken }),
  // Public, signature-only read for the landing page — no access token, so
  // anonymous visitors on `/` can fetch it before logging in.
  landing: () => apiFetch<LandingStatus>("/system/landing"),
}
