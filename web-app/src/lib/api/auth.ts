import { apiFetch, cleanToken } from "@/lib/api/client"
import type { PlanId } from "@/lib/pricing/data"

export type Account = {
  id: number
  discord_id: string
  username: string
  global_name: string | null
  avatar: string | null
  premium_type: number | null
  platform: string
  created_at: string
}

export type AccountStats = {
  server_count: number
  premium_type: number | null
  public_flags?: number | null
  avatar_decoration_asset?: string | null
  banner?: string | null
  accent_color?: number | null
  bio?: string | null
  updated_at: string
}

export type LoginState = {
  state: string
  aes_key_b64: string
  expires_at: string
}

export type RegisterCheck =
  | { status: "pending"; account: null }
  | { status: "done"; account: Account }

export type AccountWithState = Account & {
  running: boolean
  auto_start_enabled: boolean
  started_at: string | null
  invalid_token: boolean
  last_error: string | null
}

export type ActionLogEntry = {
  id: number
  source: string
  action: string
  status: string
  message: string | null
  created_at: string
}

/** One day of the dashboard activity chart — real `action_log` counts. */
export type ActivityDay = {
  day: string
  actions: number
}

export type PowerAction = "start" | "stop" | "restart"

export type PowerResult = {
  account_id: number
  action: PowerAction
  status: string
  worker_id?: string | null
}

export type Settings = Record<string, string>

export const accountsApi = {
  list: (accessToken: string) => apiFetch<Account[]>("/account", { accessToken }),
  state: (accessToken: string, id: number) =>
    apiFetch<AccountWithState>(`/account/${id}/state`, { accessToken }),
  add: (accessToken: string, token: string) =>
    apiFetch<Account>("/account", { method: "POST", body: { token: cleanToken(token) }, accessToken }),
  editToken: (accessToken: string, id: number, token: string) =>
    apiFetch<Account>("/account", {
      method: "POST",
      body: { token: cleanToken(token), mode: "edit", account_id: id },
      accessToken,
    }),
  remove: (accessToken: string, id: number) =>
    apiFetch<{ ok: true }>(`/account/${id}`, { method: "DELETE", accessToken }),
  stats: (accessToken: string, id: number, force = false) =>
    apiFetch<AccountStats>(
      `/account/${id}/stats${force ? "?force=true" : ""}`,
      { accessToken }
    ),
  log: (accessToken: string, id: number, limit = 30) =>
    apiFetch<ActionLogEntry[]>(`/account/${id}/log?limit=${limit}`, { accessToken }),
  activity: (accessToken: string, id: number) =>
    apiFetch<ActivityDay[]>(`/account/${id}/activity`, { accessToken }),
  power: (
    accessToken: string,
    id: number,
    action: PowerAction,
    challengeToken?: string | null,
  ) =>
    apiFetch<PowerResult>(`/account/${id}/power`, {
      method: "POST",
      body: { action },
      accessToken,
      challengeToken,
    }),
  register: {
    createState: (
      accessToken: string,
      opts?: { mode?: "login" | "edit"; accountId?: number },
    ) =>
      apiFetch<LoginState>("/account/register/state", {
        method: "POST",
        accessToken,
        body: opts?.mode
          ? { mode: opts.mode, account_id: opts.accountId ?? null }
          : undefined,
      }),
    check: (accessToken: string, state: string) =>
      apiFetch<RegisterCheck>(
        `/account/register/check?state=${encodeURIComponent(state)}`,
        { accessToken }
      ),
    callback: (state: string, t: string) =>
      apiFetch<Account>("/account/register/callback", {
        method: "POST",
        body: { state, t },
      }),
  },
}

export const settingsApi = {
  list: (accessToken: string) =>
    apiFetch<Settings>("/settings", { accessToken }),
  /** Batch upsert. Use `null` for a value to delete that key. */
  patch: (
    accessToken: string,
    changes: Record<string, string | null>,
  ) =>
    apiFetch<Settings>("/settings", {
      method: "PATCH",
      body: changes,
      accessToken,
    }),
}

export type ApiUser = {
  id: number
  discord_id: string
  email: string
  username: string
  avatar: string | null
  /** Legacy boolean mirror of `plan !== "free"`. Prefer gating on `plan`. */
  premium: boolean
  plan: PlanId
  plan_expires_at?: string | null
  extra_slots?: number
  created_at: string
  last_login_at: string | null
  flags?: number
}

export type AuthBundle = {
  user: ApiUser
  access_token: string
}

export const authApi = {
  start: (challengeToken: string) =>
    apiFetch<{ authorize_url: string }>("/auth/discord/start", { challengeToken }),
  callback: (code: string, state: string) =>
    apiFetch<AuthBundle>("/auth/discord/callback", {
      method: "POST",
      body: { code, state },
    }),
  refresh: () => apiFetch<AuthBundle>("/auth/refresh", { method: "POST" }),
  me: (accessToken: string) =>
    apiFetch<ApiUser>("/auth/me", { accessToken }),
  logout: (accessToken: string) =>
    apiFetch<{ ok: true }>("/auth/logout", {
      method: "POST",
      accessToken,
    }),
  discordProfile: (accessToken: string) =>
    apiFetch<DiscordProfile>("/auth/discord/profile", { accessToken }),
}

export type DiscordProfile = {
  id: string
  username: string
  global_name: string | null
  discriminator?: string
  email: string | null
  avatar: string | null
  banner: string | null
  accent_color: number | null
  locale: string | null
  mfa_enabled?: boolean
  verified?: boolean
  premium_type?: number
  public_flags?: number
  flags?: number
  [key: string]: unknown
}