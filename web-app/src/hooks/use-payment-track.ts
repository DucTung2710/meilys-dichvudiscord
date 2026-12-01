import * as React from "react"

import { paymentApi, type PaymentOrder } from "@/lib/api/payment"

export type TrackConn = "connecting" | "connected" | "reconnecting" | "lost"

const POLL_INTERVAL_MS = 3_000
export const MAX_ATTEMPTS = 10

export type UsePaymentTrackResult = {
  status: PaymentOrder["status"] | undefined
  conn: TrackConn
  attempt: number
  retryNow: () => void
}

/** Tracks an active VietQR payment order via resilient HTTP polling against
 *  `/payment/order/current` (and instant re-check on tab focus / visibility),
 *  reporting a clean connected state instead of failing on a missing WS path. */
export function usePaymentTrack(args: {
  enabled: boolean
  orderId: number | undefined
  initialStatus: PaymentOrder["status"] | undefined
  accessToken: () => string | null
  onPaid?: () => void
}): UsePaymentTrackResult {
  const { enabled, orderId, initialStatus, accessToken, onPaid } = args
  const [status, setStatus] = React.useState(initialStatus)
  const [conn, setConn] = React.useState<TrackConn>("connecting")
  const [attempt, setAttempt] = React.useState(0)
  const [retrySeq, setRetrySeq] = React.useState(0)

  const onPaidRef = React.useRef(onPaid)
  onPaidRef.current = onPaid
  const accessTokenRef = React.useRef(accessToken)
  accessTokenRef.current = accessToken

  React.useEffect(() => {
    setStatus(initialStatus)
  }, [initialStatus, orderId])

  const retryNow = React.useCallback(() => {
    setAttempt(0)
    setConn("connecting")
    setRetrySeq((n) => n + 1)
  }, [])

  const terminal = status === "paid" || status === "aborted" || status === "expired"

  React.useEffect(() => {
    if (!enabled || !orderId || terminal) return

    let disposed = false
    let fails = 0

    const pollOnce = async () => {
      if (disposed) return
      const token = accessTokenRef.current()
      if (!token) {
        fails += 1
        setAttempt(fails)
        setConn(fails >= MAX_ATTEMPTS ? "lost" : "reconnecting")
        return
      }
      try {
        const active = await paymentApi.current(token)
        if (disposed) return
        fails = 0
        setAttempt(0)
        setConn("connected")

        if (active && active.id === orderId) {
          if (new Date(active.expires_at).getTime() <= Date.now()) {
            setStatus("expired")
          } else {
            setStatus("pending")
          }
          return
        }

        // Order is no longer returned as pending -> approved/paid or completed server-side.
        // No longer the pending order: ask for its real outcome instead of assuming it was paid.
        const finished = await paymentApi.get(token, orderId)
        if (disposed) return
        if (finished.status === "paid") onPaidRef.current?.()
        setStatus(finished.status)
      } catch {
        if (disposed) return
        fails += 1
        setAttempt(fails)
        setConn(fails >= MAX_ATTEMPTS ? "lost" : "reconnecting")
      }
    }

    void pollOnce()
    const intervalId = window.setInterval(() => {
      void pollOnce()
    }, POLL_INTERVAL_MS)

    const onResume = () => {
      if (document.visibilityState === "visible") void pollOnce()
    }
    window.addEventListener("focus", onResume)
    document.addEventListener("visibilitychange", onResume)

    return () => {
      disposed = true
      window.clearInterval(intervalId)
      window.removeEventListener("focus", onResume)
      document.removeEventListener("visibilitychange", onResume)
    }
  }, [enabled, orderId, terminal, retrySeq])

  return { status, conn, attempt, retryNow }
}
