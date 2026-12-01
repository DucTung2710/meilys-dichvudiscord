import { apiFetch } from "./client"

export type Gift = {
  id: string
  url: string
  planId: string
  planName: string
  durationDays: number
  price: number
  /** "expired" means the link was claimed (each link works once). */
  status: "active" | "expired" | "revoked"
  buyerUsername: string
  claimedUsername: string | null
  claimedAt: number | null
  createdAt: number
}

export const giftApi = {
  list: () => apiFetch<Gift[]>("/gifts"),
  /** Buy a 30-day gift link with the wallet balance. */
  buy: (plan: string, requestId: string) =>
    apiFetch<{ gift: Gift; url: string; balance: number }>("/gifts/buy", { method: "POST", body: { plan, request_id: requestId } }),
  adminList: () => apiFetch<Gift[]>("/admin/gifts"),
  adminCreate: (plan: string, days: number) => apiFetch<Gift[]>("/admin/gifts", { method: "POST", body: { plan, days } }),
  adminRevoke: (id: string) => apiFetch<Gift[]>("/admin/gifts/revoke", { method: "POST", body: { id } }),
}
