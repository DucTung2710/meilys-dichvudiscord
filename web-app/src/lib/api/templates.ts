import { apiFetch } from "@/lib/api/client"
import type { PresenceKind } from "@/lib/api/presence"

export interface CommunityTemplate {
  id: number
  kind: PresenceKind
  name: string
  data: Record<string, unknown>
  creator_username: string
  /** Live discord_id of the creator, or null if the account was deleted. */
  creator_discord_id: string | null
  /** Live avatar hash of the creator, or null (no avatar / account gone). */
  creator_avatar: string | null
  created_at: string
  /** True when the current authenticated user is the creator. */
  mine: boolean
  /** Times this template has been applied to a slot (popularity signal). */
  use_count: number
  /** Total distinct users who have starred it. */
  favourite_count: number
  /** Whether the current caller has starred it. */
  favourited: boolean
  /** AI moderation verdict. `flagged` rows are hidden from everyone except
   *  their creator (who sees an "under review" badge). No numeric score is
   *  exposed on this public path. */
  moderation_status: "pending" | "approved" | "flagged"
}

export interface TemplatePage {
  items: CommunityTemplate[]
  page: number
  page_size: number
  total: number
  total_pages: number
}

/** Whitelisted sort keys — must match `TemplateSort::parse` server-side. */
export type TemplateSort = "most_used" | "most_starred" | "newest" | "oldest" | "name"

/** Page tabs — must match `TemplateScope::parse` server-side. */
export type TemplateScope = "all" | "mine" | "favourites"

export interface ListParams {
  page?: number
  search?: string
  sort?: TemplateSort
  scope?: TemplateScope
}

function buildListPath({ page, search, sort, scope }: ListParams = {}): string {
  const qs = new URLSearchParams()
  if (page && page > 1) qs.set("page", String(page))
  const s = search?.trim()
  if (s) qs.set("search", s)
  // `most_used` and `all` are the server defaults — omit them to keep URLs tidy.
  if (sort && sort !== "most_used") qs.set("sort", sort)
  if (scope && scope !== "all") qs.set("scope", scope)
  const encoded = qs.toString()
  return encoded ? `/templates?${encoded}` : "/templates"
}

export const templatesApi = {
  list: (accessToken: string, params?: ListParams) =>
    apiFetch<TemplatePage>(buildListPath(params), { accessToken }),
  get: (accessToken: string, id: number) =>
    apiFetch<CommunityTemplate>(`/templates/${id}`, { accessToken }),
  create: (
    accessToken: string,
    body: { kind: PresenceKind; name: string; data: object },
    challengeToken?: string | null,
  ) =>
    apiFetch<CommunityTemplate>(`/templates`, {
      method: "POST",
      body,
      accessToken,
      challengeToken,
    }),
  remove: (accessToken: string, id: number) =>
    apiFetch<{ ok: true }>(`/templates/${id}`, {
      method: "DELETE",
      accessToken,
    }),
  /** Bump the use counter when applying a template to a slot. Best-effort. */
  markUsed: (accessToken: string, id: number) =>
    apiFetch<{ use_count: number }>(`/templates/${id}/use`, {
      method: "POST",
      accessToken,
    }),
  favourite: (accessToken: string, id: number) =>
    apiFetch<{ favourite_count: number; favourited: boolean }>(
      `/templates/${id}/favourite`,
      { method: "POST", accessToken },
    ),
  unfavourite: (accessToken: string, id: number) =>
    apiFetch<{ favourite_count: number; favourited: boolean }>(
      `/templates/${id}/favourite`,
      { method: "DELETE", accessToken },
    ),
}
