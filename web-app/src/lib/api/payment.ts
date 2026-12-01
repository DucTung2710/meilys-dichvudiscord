import { apiFetch, buildWsAuthQuery } from "./client"
import { livenessAuthFrame } from "./group"

// The submitted `amount_vnd` is bait: the backend recomputes the canonical
// price and only an exact match is honored. We send the price the UI computed
// from pricing/data.ts so a legitimate client always matches; a tampered client
// gets routed to the anti-tamper honeypot server-side.
export type CreateOrderBody = {
  plan: string
  months: number
  amount_vnd: number
}

export type PaymentOrder = {
  id: number
  code: string
  plan: string
  months: number
  amount_vnd: number
  status: "pending" | "paid" | "aborted" | "expired"
  created_at: string
  expires_at: string
}

/** An order plus everything needed to render its QR + bank-transfer details. */
export type ActiveOrder = PaymentOrder & {
  qr_content: string
  bank_bin: string
  account_number: string
  account_name: string
}

/** Create-order response. When the tamper mode is `redirect`, the server returns
 *  `{ redirect }` instead (handled by the caller). */
export type CreateOrderResult = ActiveOrder | { redirect: string }

export const paymentApi = {
  /** Create a pending order. Requires a Turnstile challenge token. On a 409
   *  `payment_pending`, call `current()` to resume the existing order. */
  create: (accessToken: string, body: CreateOrderBody, challengeToken: string) =>
    apiFetch<CreateOrderResult>(`/payment/order`, {
      method: "POST",
      body,
      accessToken,
      challengeToken,
    }),

  /** The caller's live pending order (with QR + bank fields for resume), or null. */
  current: (accessToken: string) =>
    apiFetch<ActiveOrder | null>(`/payment/order/current`, { accessToken }),

  /** One of the caller's orders by id, whatever its status. */
  get: (accessToken: string, orderId: number) =>
    apiFetch<PaymentOrder>(`/payment/order/${orderId}`, { accessToken }),

  /** Cancel one's own pending order so a new purchase can start. */
  abort: (accessToken: string, orderId: number) =>
    apiFetch<{ id: number; status: string }>(`/payment/order/${orderId}/abort`, {
      method: "POST",
      accessToken,
    }),

  /** Redeem a License Key generated via Admin / Discord Bot (`/genkey`). */
  redeem: (accessToken: string, key: string) =>
    apiFetch<{
      ok: true
      plan: string
      plan_expires_at: string | null
      extra_slots: number
      days_added: number
    }>(`/payment/redeem`, {
      method: "POST",
      body: { key },
      accessToken,
    }),
}

/** True when the create response is a redirect (anti-tamper redirect mode). */
export function isRedirect(r: CreateOrderResult): r is { redirect: string } {
  return "redirect" in r
}

// ── Tracking WebSocket ────────────────────────────────────────────────
// A hint only — plan granting happens server-side in the SePay webhook. This
// stream mirrors the order's status so the UI can react without polling.

export type TrackFrame =
  | { status: "pending" | "paid" | "aborted" | "expired" }
  | { error: { code: string; message: string } }

export async function paymentTrackWsUrl(orderId: number): Promise<string> {
  const base = __API_BASE_URL__
  const wsBase = base.replace(/^http/i, "ws")
  return `${wsBase}/payment/${orderId}/track?${await buildWsAuthQuery()}`
}

type TrackHandlers = {
  /** Fired once the socket is open AND the auth frame has been sent — the point
   *  at which a reconnecting caller can reset its backoff to "connected". */
  onOpen?: () => void
  onStatus?: (status: "pending" | "paid" | "aborted" | "expired") => void
  onError?: (err: { code: string; message: string }) => void
  onClose?: () => void
}

/** Open the payment tracking WebSocket, authenticate via the first-message
 *  handshake (browser WS can't set headers), and stream status changes. Resolves
 *  with the socket so the caller can close it on unmount. */
export async function openPaymentTrackStream(
  accessToken: string,
  orderId: number,
  handlers: TrackHandlers,
): Promise<WebSocket> {
  const ws = new WebSocket(await paymentTrackWsUrl(orderId))
  ws.onopen = () => {
    ws.send(livenessAuthFrame(accessToken))
    handlers.onOpen?.()
  }
  ws.onmessage = (ev) => {
    let frame: TrackFrame
    try {
      frame = JSON.parse(ev.data as string) as TrackFrame
    } catch {
      return
    }
    if ("error" in frame) {
      handlers.onError?.(frame.error)
      return
    }
    handlers.onStatus?.(frame.status)
  }
  ws.onerror = () => handlers.onError?.({ code: "ws_error", message: "socket error" })
  ws.onclose = () => handlers.onClose?.()
  return ws
}
