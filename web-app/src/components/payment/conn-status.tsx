import { useTranslation } from "react-i18next"
import { Loader2, WifiOff } from "lucide-react"

import { cn } from "@/lib/utils"
import type { TrackConn } from "@/hooks/use-payment-track"

type Props = {
  conn: TrackConn
  /** 1-based reconnect attempt (only meaningful while reconnecting). */
  attempt: number
  /** Max attempts before giving up — shown as `n/max`. */
  maxAttempts: number
  onRetry: () => void
}

/** Small on-screen indicator of the payment tracking socket's health — shown
 *  ONLY when something is wrong (reconnecting / lost), so a healthy connection
 *  adds no clutter to the payment view. Its whole reason to exist is the mobile
 *  tab-switch case that used to leave a paid order stuck on "waiting…". */
export function PaymentConnStatus({ conn, attempt, maxAttempts, onRetry }: Props) {
  const { t } = useTranslation()

  // Healthy (connected) or the brief initial connect → render nothing.
  if (conn === "connected" || conn === "connecting") return null

  if (conn === "lost") {
    return (
      <div className="flex items-center justify-center gap-2 text-xs text-destructive">
        <WifiOff className="size-3.5" />
        <span>{t("pricing.payment.conn.lost")}</span>
        <button
          type="button"
          onClick={onRetry}
          className="font-medium underline underline-offset-2 hover:text-foreground"
        >
          {t("pricing.payment.conn.retry")}
        </button>
      </div>
    )
  }

  // connecting | reconnecting
  return (
    <div
      className={cn(
        "flex items-center justify-center gap-1.5 text-xs text-amber-400",
      )}
    >
      <Loader2 className="size-3.5 animate-spin" />
      {conn === "reconnecting"
        ? t("pricing.payment.conn.reconnecting", { attempt, max: maxAttempts })
        : t("pricing.payment.conn.connecting")}
    </div>
  )
}
