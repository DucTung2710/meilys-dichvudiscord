import { apiFetch, buildRequestSignature, readStoredClearance } from "@/lib/api/client"

export type RegistrationStats = {
  month: string
  count: number
}

export type SharedUser = {
  user_id: number
  username: string
}

export type SharedFingerprint = {
  fingerprint: string
  shared_with: SharedUser[]
}

export type PlanId = "free" | "lite" | "basic" | "plus" | "scale"

export type AdminUserEntry = {
  id: number
  discord_id: string
  username: string
  email: string
  token_count: number
  running_count: number
  created_at: string
  plan: PlanId
  plan_expires_at: string | null
  fingerprints?: SharedFingerprint[]
}

export type AdminDashboardStats = {
  registrations: RegistrationStats[]
  total_users: number
  premium_users: number
  lite_users: number
  plus_users: number
  scale_users: number
  total_tokens: number
  total_running: number
  users: AdminUserEntry[]
  filtered_count: number
}

// --- Structured user filter (Cloudflare-style) ---

export type FilterField =
  | "id"
  | "discord_id"
  | "user_name"
  | "user_displayname"
  | "fingerprint"
  | "token_count"
  | "plan"
  | "joined_at"

export type FilterOp = "eq" | "gt" | "lt" | "contains" | "in"

export type UserFilter = {
  field: FilterField
  op: FilterOp
  value: string
}

// --- Fingerprint trace graph ---

export type GraphNode = {
  id: number
  discord_id: string
  username: string
  global_name: string | null
  avatar: string | null
  plan: PlanId
  account_count: number
  group_count: number
  created_at: string
  level: number
}

export type GraphEdge = {
  a: number
  b: number
  fingerprint: string
}

export type FingerprintGraph = {
  root_id: number
  nodes: GraphNode[]
  edges: GraphEdge[]
}

export type SystemSettings = {
  notify_active: boolean
  notify_messages: string[]
  landing_notify_active: boolean
  landing_notify_messages: string[]
  maintenance_active: boolean
  maintenance_message: string
}

export type SystemSettingsPatch = Partial<SystemSettings>

export type AdminAccountEntry = {
  id: number
  discord_id: string
  username: string
  global_name: string | null
  avatar: string | null
  platform: string
  running: boolean
  auto_start_enabled: boolean
  started_at: string | null
  invalid_token: boolean
  last_error: string | null
  created_at: string
}

export type ModerationStatus = "pending" | "approved" | "flagged"

export type AdminTemplateEntry = {
  id: number
  name: string
  kind: "rich" | "status"
  data: Record<string, unknown>
  creator_username: string
  created_at: string
  moderation_status: ModerationStatus
}

export type AdminTemplatePage = {
  items: AdminTemplateEntry[]
  total: number
  total_pages: number
}

export type AdminLicenseKey = {
  key: string
  plan: string
  days: number
  created_at: string
  redeemed_by: string | null
  redeemed_at: string | null
}

export type AdminPaymentOrder = {
  id: number
  code: string
  plan: string
  months: number
  amount_vnd: number
  status: "pending" | "paid" | "aborted" | "expired"
  created_at: string
  expires_at: string
}

export type AdminBotConfig = {
  welcomeChannelId: string | null
  welcomeRoleId: string | null
  welcomeMessage: string
  antiRaidMode: "normal" | "lockdown"
  logChannelId: string | null
  vouchChannelId: string | null
  prefix?: string
}

export type AdminGiveawayEntry = {
  id: string
  prize: string
  winnersCount: number
  endsAt: number
  ended: boolean
  entrants: string[]
}

export type AdminAuditEntry = {
  id: number
  scope: string
  source: string
  action: string
  status: string
  message: string | null
  created_at: string
}

export type AdminBackupEntry = {
  filename: string
  sizeBytes: number
  createdAt: string
}

export type AdminSystemTelemetry = {
  uptimeSec: number
  memoryRssMb: number
  heapUsedMb: number
  gatewaysOnline: number
  avgLatencyMs: number | null
  activeQuests: number
  activeVoice: number
  dbSizeBytes: number
  latestBackup: AdminBackupEntry | null
  backupsCount: number
  watchdogLastRunAt: string | null
  expiredSweptTotal: number
  botGatewayPingMs: number | null
}

export type AdminSweepExpiredResult = {
  sweptCount: number
  sweptUserIds: string[]
  checkedAt: string
}

export type AdminBlockedIpEntry = {
  ip: string
  reason: string
  blockedAt: string
  expiresAt: string
  hits: number
}

export type AdminDdosTelemetry = {
  totalRequests: number
  rateLimitedCount: number
  blockedRequestsCount: number
  powVerifiedCount: number
  activeIpCount: number
  blockedIps: AdminBlockedIpEntry[]
}

export const adminApi = {
  check: (accessToken: string) =>
    apiFetch<{ is_admin: boolean }>("/admin/check", { accessToken }),
  getStats: (
    accessToken: string,
    page: number = 1,
    search: string = "",
    range: "6m" | "7d" = "6m",
    filters: UserFilter[] = []
  ) => {
    const qs = new URLSearchParams()
    qs.set("page", String(page))
    qs.set("range", range)
    if (filters.length > 0) {
      qs.set("filters", JSON.stringify(filters))
    } else if (search) {
      qs.set("search", search)
    }
    return apiFetch<AdminDashboardStats>(
      `/admin/users/registrations?${qs.toString()}`,
      { accessToken }
    )
  },
  traceFingerprints: (
    accessToken: string,
    filters: UserFilter[],
    depth: number = 3
  ) => {
    const qs = new URLSearchParams()
    qs.set("filters", JSON.stringify(filters))
    qs.set("depth", String(depth))
    return apiFetch<FingerprintGraph>(
      `/admin/fingerprints/trace?${qs.toString()}`,
      { accessToken }
    )
  },
  getSystem: (accessToken: string) =>
    apiFetch<SystemSettings>("/admin/system", { accessToken }),
  patchSystem: (accessToken: string, changes: SystemSettingsPatch) =>
    apiFetch<SystemSettings>("/admin/system", {
      method: "PATCH",
      body: changes,
      accessToken,
    }),
  deleteUser: (accessToken: string, id: number) =>
    apiFetch<{ ok: true }>(`/admin/users/${id}`, { method: "DELETE", accessToken }),
  setPlan: (
    accessToken: string,
    userId: number,
    plan: PlanId,
    days: number | null,
  ) =>
    apiFetch<{ ok: true }>(`/admin/users/${userId}/plan`, {
      method: "PATCH",
      body: days === null ? { plan } : { plan, days },
      accessToken,
    }),
  getUserAccounts: (accessToken: string, userId: number) =>
    apiFetch<AdminAccountEntry[]>(`/admin/users/${userId}/accounts`, { accessToken }),
  deleteAccount: (accessToken: string, accountId: number) =>
    apiFetch<{ ok: true }>(`/admin/accounts/${accountId}`, {
      method: "DELETE",
      accessToken,
    }),
  powerAccount: (
    accessToken: string,
    accountId: number,
    action: "start" | "stop" | "restart"
  ) =>
    apiFetch<{ ok: true }>(`/admin/accounts/${accountId}/power`, {
      method: "POST",
      body: { action },
      accessToken,
    }),
  deleteTemplate: (accessToken: string, id: number) =>
    apiFetch<{ ok: true }>(`/admin/templates/${id}`, { method: "DELETE", accessToken }),
  listTemplates: (
    accessToken: string,
    opts: { page?: number; search?: string; status?: "all" | "approved" | "flagged" } = {},
  ) => {
    const qs = new URLSearchParams()
    if (opts.page && opts.page > 1) qs.set("page", String(opts.page))
    if (opts.search?.trim()) qs.set("search", opts.search.trim())
    if (opts.status && opts.status !== "all") qs.set("status", opts.status)
    const encoded = qs.toString()
    return apiFetch<AdminTemplatePage>(
      encoded ? `/admin/templates?${encoded}` : "/admin/templates",
      { accessToken },
    )
  },
  approveTemplate: (accessToken: string, id: number) =>
    apiFetch<{ id: number; moderation_status: ModerationStatus }>(
      `/admin/templates/${id}/approve`,
      { method: "POST", accessToken },
    ),
  hideTemplate: (accessToken: string, id: number) =>
    apiFetch<{ id: number; moderation_status: ModerationStatus }>(
      `/admin/templates/${id}/hide`,
      { method: "POST", accessToken },
    ),
  listKeys: (accessToken: string) =>
    apiFetch<AdminLicenseKey[]>("/admin/keys", { accessToken }),
  generateKeys: (accessToken: string, plan: string, days: number, count: number) =>
    apiFetch<AdminLicenseKey[]>("/admin/keys/generate", {
      method: "POST",
      body: { plan, days, count },
      accessToken,
    }),
  deleteKey: (accessToken: string, key: string) =>
    apiFetch<{ ok: true }>(`/admin/keys/${encodeURIComponent(key)}`, {
      method: "DELETE",
      accessToken,
    }),
  listOrders: (accessToken: string) =>
    apiFetch<AdminPaymentOrder[]>("/admin/orders", { accessToken }),
  grantPlan: (
    accessToken: string,
    body: { discord_id: string; plan: string; days: number | null },
  ) =>
    apiFetch<{
      ok: true
      discord_id: string
      plan: string
      expires_at: string | null
      extra_slots: number
    }>("/admin/grant-plan", {
      method: "POST",
      body,
      accessToken,
    }),
  confirmOrder: (accessToken: string, orderId: number) =>
    apiFetch<{ ok: true; status: string }>(`/admin/orders/${orderId}/confirm`, {
      method: "POST",
      accessToken,
    }),
  abortOrder: (accessToken: string, orderId: number) =>
    apiFetch<{ ok: true; status: string }>(`/admin/orders/${orderId}/abort`, {
      method: "POST",
      accessToken,
    }),
  setExtraSlots: (accessToken: string, userId: number, extraSlots: number) =>
    apiFetch<{ ok: true; extra_slots: number }>(`/admin/users/${userId}/slots`, {
      method: "PATCH",
      body: { extra_slots: extraSlots },
      accessToken,
    }),
  powerAll: (accessToken: string, action: "start" | "stop") =>
    apiFetch<{ ok: true; affected: number; action: string }>("/admin/power-all", {
      method: "POST",
      body: { action },
      accessToken,
    }),
  getBotConfig: (accessToken: string) =>
    apiFetch<{ config: AdminBotConfig; giveaways: AdminGiveawayEntry[] }>(
      "/admin/bot-config",
      { accessToken },
    ),
  patchBotConfig: (accessToken: string, changes: Partial<AdminBotConfig>) =>
    apiFetch<{ config: AdminBotConfig; giveaways: AdminGiveawayEntry[] }>(
      "/admin/bot-config",
      { method: "PATCH", body: changes, accessToken },
    ),
  getAuditLogs: (accessToken: string) =>
    apiFetch<AdminAuditEntry[]>("/admin/audit", { accessToken }),
  getSystemTelemetry: (accessToken: string) =>
    apiFetch<AdminSystemTelemetry>("/admin/system/telemetry", { accessToken }),
  listBackups: (accessToken: string) =>
    apiFetch<{ backups: AdminBackupEntry[] }>("/admin/system/backup", { accessToken }),
  createBackup: (accessToken: string) =>
    apiFetch<AdminBackupEntry & { backups: AdminBackupEntry[] }>("/admin/system/backup", {
      method: "POST",
      accessToken,
    }),
  downloadBackup: async (accessToken: string, filename?: string): Promise<{ blob: Blob; filename: string }> => {
    const qs = new URLSearchParams({ download: "1" })
    if (filename) qs.set("file", filename)
    const headers: Record<string, string> = {
      Authorization: `Bearer ${accessToken}`,
      "X-Request-Signature": buildRequestSignature(),
    }
    const stored = readStoredClearance()
    const clearance = stored?.clearance || stored?.challengeToken
    if (clearance) headers["X-Meilys-Clearance"] = clearance
    const resp = await fetch(`${__API_BASE_URL__}/admin/system/backup?${qs.toString()}`, {
      method: "GET",
      headers,
      credentials: "include",
    })
    if (!resp.ok) {
      throw new Error(`Failed to download backup (${resp.status})`)
    }
    const blob = await resp.blob()
    return {
      blob,
      filename: filename || "meilys-db-backup.json",
    }
  },
  sweepExpiredPlans: (accessToken: string) =>
    apiFetch<AdminSweepExpiredResult>("/admin/system/sweep-expired", {
      method: "POST",
      accessToken,
    }),
  getDdosStats: (accessToken: string) =>
    apiFetch<AdminDdosTelemetry>("/admin/security/ddos", { accessToken }),
  blockIp: (
    accessToken: string,
    ip: string,
    reason?: string,
    durationSec?: number,
  ) =>
    apiFetch<{ blocked: true; ip: string; expiresAt: string }>("/admin/security/block", {
      method: "POST",
      body: { ip, reason, durationSec },
      accessToken,
    }),
  unblockIp: (accessToken: string, ip: string) =>
    apiFetch<{ unblocked: boolean; ip: string }>("/admin/security/unblock", {
      method: "POST",
      body: { ip },
      accessToken,
    }),
}
