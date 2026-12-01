import * as React from "react"
import { useTranslation } from "react-i18next"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { TurnstileWidget } from "@/components/turnstile-widget"
import { challengeApi } from "@/lib/api/challenge"
import { ApiError } from "@/lib/api/client"

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: (challengeToken: string) => void
  title?: string
  description?: string
}

export function CaptchaDialog({ open, onOpenChange, onSuccess, title, description }: Props) {
  const { t } = useTranslation()
  const [error, setError] = React.useState<string | null>(null)
  const [turnstileToken, setTurnstileToken] = React.useState<string | null>(null)
  const [verifying, setVerifying] = React.useState(false)
  const resetRef = React.useRef<(() => void) | null>(null)

  // When dialog is closed, reset everything
  React.useEffect(() => {
    if (!open) {
      setError(null)
      setTurnstileToken(null)
      setVerifying(false)
    }
  }, [open])

  React.useEffect(() => {
    if (!turnstileToken) return
    let cancelled = false
    setVerifying(true)
    setError(null)

    challengeApi
      .submit(turnstileToken)
      .then((mint) => {
        if (cancelled) return
        onSuccess(mint.challenge_token)
        onOpenChange(false)
      })
      .catch((err) => {
        if (cancelled) return
        resetRef.current?.()
        setTurnstileToken(null)
        if (err instanceof ApiError) {
          if (err.code === "captcha_failed") {
            setError(t("login.captcha.errors.verifyFailed", { defaultValue: "Verification failed. Please try again." }))
          } else if (err.code === "captcha_upstream") {
            setError(t("login.captcha.errors.upstream", { defaultValue: "Captcha provider error. Please try again." }))
          } else {
            setError(err.message)
          }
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
  }, [turnstileToken, onSuccess, onOpenChange, t])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-card border border-border/30 rounded-2xl shadow-2xl p-6">
        <DialogHeader className="gap-1.5 text-left">
          <DialogTitle className="text-xl font-bold">
            {title ?? t("presence.captcha.title", { defaultValue: "Security Verification" })}
          </DialogTitle>
          <DialogDescription>
            {description ??
              t("presence.captcha.desc", {
                defaultValue: "Please complete the captcha challenge below to proceed with the upload.",
              })}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center justify-center gap-4 py-4 min-h-[100px]">
          <TurnstileWidget onToken={setTurnstileToken} resetRef={resetRef} />
          {verifying && (
            <p className="text-xs text-muted-foreground animate-pulse">
              {t("login.captcha.verifying", { defaultValue: "Verifying response…" })}
            </p>
          )}
          {error && (
            <p className="text-center text-xs text-destructive font-medium" role="alert">
              {error}
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
