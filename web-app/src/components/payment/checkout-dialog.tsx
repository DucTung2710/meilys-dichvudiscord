import * as React from "react"
import { useTranslation } from "react-i18next"
import { Check, Copy, Loader2 } from "lucide-react"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { AutoHeight } from "@/components/ui/auto-height"
import { Button } from "@/components/ui/button"
import { LoadingSpinner } from "@/components/loading-spinner"
import { QrCanvas } from "@/components/payment/qr-canvas"
import { PaymentConnStatus } from "@/components/payment/conn-status"
import { TurnstileWidget } from "@/components/turnstile-widget"
import { challengeApi } from "@/lib/api/challenge"
import { ApiError, apiErrorToast } from "@/lib/api/client"
import { useAuth } from "@/lib/auth/context"
import {
  isRedirect,
  paymentApi,
  type ActiveOrder,
  type CreateOrderBody,
} from "@/lib/api/payment"
import { MAX_ATTEMPTS, usePaymentTrack } from "@/hooks/use-payment-track"
import { formatMoney } from "@/lib/pricing/data"
import { cn } from "@/lib/utils"

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Order body to create once the captcha is solved. Null while nothing is
   *  being purchased. */
  orderBody: CreateOrderBody | null
  /** A pre-existing pending order to resume directly (skips the captcha). */
  resumeOrder?: ActiveOrder | null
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

/** Single dialog for the whole checkout. The captcha view never disappears with
 *  a hard cut: once solved, the SAME dialog expands its height (it's vertically
 *  centred, so it grows up and down) while the captcha layer fades out and the
 *  QR payment info fades in — one continuous morph, not popup→popup. */
export function CheckoutDialog({ open, onOpenChange, orderBody, resumeOrder }: Props) {
  const { t } = useTranslation()
  const { accessToken, refreshUser } = useAuth()

  const [order, setOrder] = React.useState<ActiveOrder | null>(null)
  const [verifying, setVerifying] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [turnstileToken, setTurnstileToken] = React.useState<string | null>(null)
  const resetRef = React.useRef<(() => void) | null>(null)

  const [busy, setBusy] = React.useState(false)
  const countdown = useCountdown(order?.expires_at)

  const onPayment = order !== null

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

  // Keep the captcha layer mounted for one transition beat after payment
  // arrives so it can fade out as an overlay instead of vanishing instantly.
  const [keepCaptchaLayer, setKeepCaptchaLayer] = React.useState(true)
  React.useEffect(() => {
    if (!onPayment) {
      setKeepCaptchaLayer(true)
      return
    }
    const id = window.setTimeout(() => setKeepCaptchaLayer(false), 360)
    return () => window.clearTimeout(id)
  }, [onPayment])

  // Reset on close; on open, jump straight to payment when resuming an order.
  React.useEffect(() => {
    if (!open) {
      setOrder(null)
      setVerifying(false)
      setError(null)
      setTurnstileToken(null)
      setBusy(false)
      return
    }
    if (resumeOrder) setOrder(resumeOrder)
  }, [open, resumeOrder])

  // Verify the Turnstile token, mint a challenge, create the order.
  React.useEffect(() => {
    if (!open || !turnstileToken || !orderBody || order) return
    let cancelled = false
    setError(null)
    setVerifying(true)

    challengeApi
      .submit(turnstileToken)
      .then((mint) => paymentApi.create(accessToken() ?? "", orderBody, mint.challenge_token))
      .then((res) => {
        if (cancelled) return
        if (isRedirect(res)) {
          window.location.href = res.redirect
          return
        }
        setOrder(res)
      })
      .catch(async (err) => {
        if (cancelled) return
        // Ongoing order → resume it instead of erroring.
        if (err instanceof ApiError && err.code === "payment_pending") {
          try {
            const existing = await paymentApi.current(accessToken() ?? "")
            if (existing && !cancelled) {
              setOrder(existing)
              return
            }
          } catch {
            /* fall through */
          }
        }
        resetRef.current?.()
        setTurnstileToken(null)
        if (err instanceof ApiError && err.code === "captcha_failed") {
          setError(t("login.captcha.errors.verifyFailed", { defaultValue: "Verification failed. Please try again." }))
        } else if (err instanceof ApiError && err.code === "captcha_upstream") {
          setError(t("login.captcha.errors.upstream", { defaultValue: "Captcha provider error. Please try again." }))
        } else if (err instanceof ApiError) {
          setError(err.message)
        } else {
          setError(t("login.captcha.errors.verifyFailed", { defaultValue: "Verification failed. Please try again." }))
        }
      })
      .finally(() => {
        if (!cancelled) setVerifying(false)
      })

    return () => {
      cancelled = true
    }
  }, [open, turnstileToken, orderBody, order, accessToken, t])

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

  const heading = onPayment
    ? paid
      ? t("pricing.payment.successTitle")
      : t("pricing.payment.title")
    : t("pricing.payment.captchaTitle")
  const subheading = onPayment
    ? paid
      ? t("pricing.payment.success")
      : expired
        ? t("pricing.payment.expired")
        : t("pricing.payment.scanToPay")
    : t("pricing.payment.captchaDesc")

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "max-h-[92vh] overflow-x-hidden overflow-y-auto rounded-2xl border border-white/10 bg-[#0b0b0f] shadow-2xl transition-[max-width,padding] duration-300",
          onPayment ? "sm:max-w-[680px] p-5 sm:p-6" : "sm:max-w-md p-6",
        )}
      >
        <DialogHeader className="gap-1.5 text-left">
          <DialogTitle className="text-xl font-bold transition-all duration-300">
            {heading}
          </DialogTitle>
          <DialogDescription className="transition-all duration-300">
            {subheading}
          </DialogDescription>
        </DialogHeader>

        <AutoHeight>
          {/* Both layers share this box. Until payment arrives, the captcha
              layer is in normal flow and defines the height. Once it does, the
              captcha layer becomes an absolute fading overlay (0 height) so the
              box animates to the payment height while payment fades in. */}
          <div className="relative">
            {(!onPayment || keepCaptchaLayer) && (
              <div
                className={cn(
                  "flex min-h-[100px] flex-col items-center justify-center gap-4 py-4 transition-opacity duration-300",
                  onPayment
                    ? "pointer-events-none absolute inset-x-0 top-0 opacity-0"
                    : "opacity-100",
                )}
              >
                <TurnstileWidget onToken={setTurnstileToken} resetRef={resetRef} />
                {verifying && (
                  <p className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Loader2 className="size-3.5 animate-spin" />
                    {t("login.captcha.verifying", { defaultValue: "Verifying response…" })}
                  </p>
                )}
                {error && (
                  <p className="text-center text-xs font-medium text-destructive" role="alert">
                    {error}
                  </p>
                )}
              </div>
            )}

            {onPayment && (
              <div
                className="animate-in fade-in-0 slide-in-from-top-1 fill-mode-both duration-300"
                style={{ animationDelay: "90ms" }}
              >
                {paid ? (
                  <div className="flex flex-col items-center gap-4 py-6 text-center">
                    <div className="flex size-16 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/15">
                      <Check className="size-8 text-emerald-400" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-base font-semibold text-white">
                        {t("pricing.payment.successTitle")}
                      </p>
                      <p className="text-xs text-neutral-400">
                        {t("pricing.payment.success")}
                      </p>
                    </div>
                    <Button
                      className="h-10 w-full max-w-xs rounded-full bg-white font-semibold text-black hover:bg-neutral-200"
                      onClick={() => onOpenChange(false)}
                    >
                      {t("pricing.payment.close")}
                    </Button>
                  </div>
                ) : (
                  <div className="relative">
                    <div
                      className={cn(
                        "flex flex-col gap-4 transition",
                        busy && "pointer-events-none select-none blur-sm",
                      )}
                    >
                      {/* Invoice Header Strip */}
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-emerald-300 uppercase">
                            VIETQR BILL
                          </span>
                          <span className="font-mono text-xs font-semibold text-white tabular-nums">
                            #{order.code}
                          </span>
                          <span className="text-xs text-neutral-500">·</span>
                          <span className="font-mono text-xs text-neutral-300 uppercase">
                            {order.plan} ({order.months}T)
                          </span>
                        </div>
                        <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
                          {expired ? (
                            <span className="font-medium text-red-400">Đã hết hạn</span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/25 bg-amber-400/10 px-2.5 py-0.5 text-amber-300">
                              <Loader2 className="size-3 animate-spin" />
                              {t("pricing.payment.expiresIn", { time: countdown })}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Two-Column Fintech Bill Layout */}
                      <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-[210px_1fr]">
                        {/* Left Column: Crisp QR Card */}
                        <div className="flex flex-col items-center justify-between gap-2.5 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-3.5">
                          <div className="flex w-full items-center justify-between text-[10px] font-mono tracking-wider text-neutral-400 uppercase">
                            <span>Quét mã QR</span>
                            <span className="text-neutral-200">Napas 247</span>
                          </div>
                          <div className="rounded-xl bg-white p-1.5 shadow-inner">
                            <QrCanvas content={order.qr_content} className="max-w-[168px]" />
                          </div>
                          <div className="flex items-center justify-center gap-1.5 text-[11px] font-medium">
                            {conn === "connected" ? (
                              <span className="inline-flex items-center gap-1.5 text-emerald-400">
                                <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                                Đối soát tự động đang bật
                              </span>
                            ) : (
                              <span className="text-neutral-400">Mở App Ngân hàng để quét</span>
                            )}
                          </div>
                        </div>

                        {/* Right Column: Structured Transfer Details */}
                        <div className="flex flex-col justify-between gap-2.5 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-3.5">
                          <div className="divide-y divide-white/[0.06] text-xs">
                            <div className="flex items-center justify-between gap-3 py-2 first:pt-0">
                              <span className="text-neutral-400">{t("pricing.payment.bank")}</span>
                              <span className="font-mono font-semibold text-white">
                                {order.bank_bin === "970422" ? "MB Bank" : order.bank_bin || "MB Bank"}
                              </span>
                            </div>

                            <div className="flex items-center justify-between gap-3 py-2">
                              <span className="text-neutral-400">{t("pricing.payment.accountName")}</span>
                              <span className="font-mono font-semibold text-white">
                                {order.account_name}
                              </span>
                            </div>

                            <div className="flex items-center justify-between gap-3 py-2">
                              <span className="text-neutral-400">{t("pricing.payment.accountNumber")}</span>
                              <div className="flex items-center gap-2 font-mono font-semibold text-white tabular-nums">
                                <span>{order.account_number}</span>
                                <CopyButton value={order.account_number} />
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-3 py-2">
                              <span className="text-neutral-400">{t("pricing.payment.amount")}</span>
                              <div className="flex items-center gap-2 font-mono text-sm font-bold text-emerald-300 tabular-nums">
                                <span>{formatMoney("VND", order.amount_vnd)}</span>
                                <CopyButton value={String(order.amount_vnd)} />
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-3 pt-2.5">
                              <span className="text-neutral-400">{t("pricing.payment.memo")}</span>
                              <div className="flex items-center gap-2">
                                <code className="rounded-md border border-white/15 bg-white/[0.07] px-2 py-0.5 font-mono text-xs font-bold tracking-wider text-white tabular-nums">
                                  {order.code}
                                </code>
                                <CopyButton value={order.code} />
                              </div>
                            </div>
                          </div>

                          <div className="rounded-lg border border-amber-400/20 bg-amber-400/[0.06] px-2.5 py-2 text-[11px] leading-relaxed text-amber-200/90">
                            {t("pricing.payment.memoHint")}
                          </div>
                        </div>
                      </div>

                      {!expired && (
                        <PaymentConnStatus
                          conn={conn}
                          attempt={attempt}
                          maxAttempts={MAX_ATTEMPTS}
                          onRetry={retryNow}
                        />
                      )}

                      {expired && (
                        <p className="text-center text-xs font-medium text-red-400">
                          {t("pricing.payment.expired")}
                        </p>
                      )}

                      {/* Footer Actions */}
                      <div className="flex items-center justify-between gap-3 border-t border-white/[0.06] pt-3">
                        <span className="font-mono text-[11px] text-neutral-400">
                          {expired ? "Hết thời gian chờ" : t("pricing.payment.waiting")}
                        </span>
                        <Button
                          variant="outline"
                          className="h-9 rounded-full border-white/15 bg-white/[0.03] px-5 text-xs font-medium text-neutral-200 hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300"
                          onClick={onAbort}
                          disabled={busy}
                        >
                          {t("pricing.payment.abort")}
                        </Button>
                      </div>
                    </div>

                    {busy && (
                      <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-background/40 backdrop-blur-sm">
                        <LoadingSpinner size={48} />
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </AutoHeight>
      </DialogContent>
    </Dialog>
  )
}
