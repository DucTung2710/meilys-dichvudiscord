import * as React from "react"
import { useTranslation } from "react-i18next"
import { Check, Copy, Loader2 } from "lucide-react"

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { LoadingSpinner } from "@/components/loading-spinner"
import { QrCanvas } from "@/components/payment/qr-canvas"
import { PaymentConnStatus } from "@/components/payment/conn-status"
import { useAuth } from "@/lib/auth/context"
import { paymentApi, type ActiveOrder } from "@/lib/api/payment"
import { MAX_ATTEMPTS, usePaymentTrack } from "@/hooks/use-payment-track"
import { apiErrorToast } from "@/lib/api/client"
import { formatMoney } from "@/lib/pricing/data"
import { cn } from "@/lib/utils"

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The active order to display (full create result or a resumed `current()`). */
  order: ActiveOrder | null
}

function CopyButton({ value }: { value: string }) {
  const { t } = useTranslation()
  const [copied, setCopied] = React.useState(false)
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard?.writeText(value)
        setCopied(true)
        window.setTimeout(() => setCopied(false), 1500)
      }}
      className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
      aria-label={t("pricing.payment.copy")}
    >
      {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      {copied ? t("pricing.payment.copied") : t("pricing.payment.copy")}
    </button>
  )
}

function useCountdown(expiresAt: string | undefined): string {
  const [now, setNow] = React.useState(() => Date.now())
  React.useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])
  if (!expiresAt) return "0:00"
  const remain = Math.max(0, Math.floor((new Date(expiresAt).getTime() - now) / 1000))
  const m = Math.floor(remain / 60)
  const s = remain % 60
  return `${m}:${s.toString().padStart(2, "0")}`
}

export function PaymentDialog({ open, onOpenChange, order }: Props) {
  const { t } = useTranslation()
  const { accessToken, refreshUser } = useAuth()
  const [busy, setBusy] = React.useState(false)
  const countdown = useCountdown(order?.expires_at)

  const onPaid = React.useCallback(() => void refreshUser(), [refreshUser])

  // Self-reconnecting tracker: survives mobile tab-switching (banking-app
  // round-trip) by reconnecting with backoff + on tab re-focus. Reconnecting is
  // idempotent — the backend re-sends the current status on every connect.
  const { status, conn, attempt, retryNow } = usePaymentTrack({
    enabled: open && !!order,
    orderId: order?.id,
    initialStatus: order?.status,
    accessToken,
    onPaid,
  })

  const onAbort = React.useCallback(async () => {
    if (!order) return
    const token = accessToken()
    if (!token) return
    setBusy(true)
    try {
      await paymentApi.abort(token, order.id)
      onOpenChange(false)
    } catch (e) {
      apiErrorToast(e, t("pricing.payment.genericError"))
    } finally {
      setBusy(false)
    }
  }, [order, accessToken, onOpenChange, t])

  const paid = status === "paid"
  const expired = status === "expired"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-card border border-border/30 rounded-2xl shadow-2xl p-6">
        <DialogHeader className="gap-1.5 text-left">
          <DialogTitle className="text-xl font-bold">
            {paid ? t("pricing.payment.successTitle") : t("pricing.payment.title")}
          </DialogTitle>
          <DialogDescription>
            {paid
              ? t("pricing.payment.success")
              : expired
                ? t("pricing.payment.expired")
                : t("pricing.payment.scanToPay")}
          </DialogDescription>
        </DialogHeader>

        {paid ? (
          <div className="flex flex-col items-center gap-4 py-6">
            <div className="flex size-16 items-center justify-center rounded-full bg-emerald-500/15">
              <Check className="size-8 text-emerald-400" />
            </div>
            <Button className="h-10 w-full rounded-full" onClick={() => onOpenChange(false)}>
              {t("pricing.payment.close")}
            </Button>
          </div>
        ) : order ? (
          <div className="relative">
            <div
              className={cn(
                "flex flex-col gap-4 transition",
                busy && "pointer-events-none blur-sm select-none",
              )}
            >
              <div className="flex justify-center">
                <QrCanvas content={order.qr_content} />
              </div>

              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                <dt className="text-muted-foreground">{t("pricing.payment.accountNumber")}</dt>
                <dd className="flex items-center justify-between gap-2 font-mono">
                  {order.account_number}
                  <CopyButton value={order.account_number} />
                </dd>
                <dt className="text-muted-foreground">{t("pricing.payment.accountName")}</dt>
                <dd className="font-mono">{order.account_name}</dd>
                <dt className="text-muted-foreground">{t("pricing.payment.amount")}</dt>
                <dd className="flex items-center justify-between gap-2 font-mono">
                  {formatMoney("VND", order.amount_vnd)}
                  <CopyButton value={String(order.amount_vnd)} />
                </dd>
                <dt className="text-muted-foreground">{t("pricing.payment.memo")}</dt>
                <dd className="flex items-center justify-between gap-2 font-mono">
                  {order.code}
                  <CopyButton value={order.code} />
                </dd>
              </dl>

              <p className="text-xs text-muted-foreground">{t("pricing.payment.memoHint")}</p>

              <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                {expired
                  ? t("pricing.payment.expired")
                  : `${t("pricing.payment.waiting")} · ${t("pricing.payment.expiresIn", { time: countdown })}`}
              </div>

              {!expired && (
                <PaymentConnStatus
                  conn={conn}
                  attempt={attempt}
                  maxAttempts={MAX_ATTEMPTS}
                  onRetry={retryNow}
                />
              )}

              <Button
                variant="outline"
                className="h-10 w-full rounded-full"
                onClick={onAbort}
                disabled={busy}
              >
                {t("pricing.payment.abort")}
              </Button>
            </div>

            {busy && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-background/40 backdrop-blur-sm">
                <LoadingSpinner size={48} />
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 py-8">
            <LoadingSpinner size={48} />
            <span className="text-xs font-medium text-muted-foreground">
              {t("pricing.payment.preparing")}
            </span>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
