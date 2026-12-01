import * as React from "react"
import { Link } from "react-router-dom"
import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { TurnstileWidget } from "@/components/turnstile-widget"
import { cn } from "@/lib/utils"
import { ApiError } from "@/lib/api/client"
import { challengeApi } from "@/lib/api/challenge"
import { useAuth } from "@/lib/auth/context"

function DiscordIcon({ className }: { className?: string }) {
  return (
    <img
      src="/assets/discordlogo.svg"
      alt=""
      aria-hidden="true"
      className={className}
    />
  )
}

export function LoginForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const { t } = useTranslation()
  const { startDiscordLogin } = useAuth()
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [turnstileToken, setTurnstileToken] = React.useState<string | null>(null)
  const [challengeToken, setChallengeToken] = React.useState<string | null>(null)
  const [minting, setMinting] = React.useState(false)
  const resetWidgetRef = React.useRef<(() => void) | null>(null)

  React.useEffect(() => {
    if (!turnstileToken) {
      setChallengeToken(null)
      return
    }
    let cancelled = false
    setMinting(true)
    setError(null)
    challengeApi
      .submit(turnstileToken)
      .then((mint) => {
        if (cancelled) return
        setChallengeToken(mint.challenge_token)
      })
      .catch((e) => {
        if (cancelled) return
        setChallengeToken(null)
        setError(formatMintError(e))
        resetWidgetRef.current?.()
      })
      .finally(() => {
        if (!cancelled) setMinting(false)
      })
    return () => {
      cancelled = true
    }
  }, [turnstileToken])

  const onClick = async () => {
    if (!challengeToken) return
    setError(null)
    setBusy(true)
    try {
      await startDiscordLogin(challengeToken)
    } catch (e) {
      setBusy(false)
      // Challenge token is server-side single-use — even a failed call
      // consumed it. Clear it so the user re-solves the captcha.
      setChallengeToken(null)
      resetWidgetRef.current?.()
      setError(formatLoginError(e))
    }
  }

  function formatMintError(e: unknown): string {
    if (e instanceof ApiError) {
      if (e.code === "captcha_failed") return t("login.captcha.errors.verifyFailed")
      if (e.code === "captcha_upstream") return t("login.captcha.errors.upstream")
      return `${e.message} (${e.code}, HTTP ${e.status})`
    }
    return t("login.captcha.errors.verifyFailed")
  }

  function formatLoginError(e: unknown): string {
    if (e instanceof ApiError) {
      if (e.code === "challenge_required") return t("login.captcha.expired")
      if (e.code !== "invalid_response") {
        return `${e.message} (${e.code}, HTTP ${e.status})`
      }
      const ct = e.contentType || "no content-type"
      const snippet = e.bodyText ? ` — ${e.bodyText.replace(/\s+/g, " ").trim().slice(0, 200)}` : ""
      return `HTTP ${e.status} · ${ct}${snippet}`
    }
    if (e instanceof Error) {
      return t("login.errors.withMessage", { message: e.message })
    }
    return t("login.errors.generic")
  }

  const disabled = busy || minting || !challengeToken

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card className="overflow-hidden border-white/10 bg-background/60 p-0 shadow-2xl backdrop-blur-md">
        <CardContent className="grid p-0 md:grid-cols-2">
          <div className="flex flex-col gap-6 p-6 md:p-8">
            <div className="flex flex-col items-center gap-2 text-center">
              <h1 className="text-2xl font-bold">{t("login.welcomeTitle")}</h1>
              <p className="text-balance text-muted-foreground">
                {t("login.welcomeSubtitle")}
              </p>
            </div>
            <Button
              type="button"
              onClick={onClick}
              disabled={disabled}
              className="w-full h-11 bg-[#5865F2] text-white hover:bg-[#4752c4]"
            >
              <DiscordIcon className="size-5" />
              {busy ? t("login.redirecting") : t("login.continueDiscord")}
            </Button>
            <div className="flex flex-col items-center gap-1">
              <TurnstileWidget onToken={setTurnstileToken} resetRef={resetWidgetRef} />
              {minting && (
                <p className="text-xs text-muted-foreground">
                  {t("login.captcha.verifying")}
                </p>
              )}
            </div>
            {error && (
              <p className="text-center text-sm text-destructive" role="alert">
                {error}
              </p>
            )}
            <p className="text-center text-xs text-muted-foreground">
              {t("login.agree.prefix")}{" "}
              <Link to="/terms" className="underline underline-offset-2">
                {t("login.agree.terms")}
              </Link>{" "}
              {t("login.agree.and")}{" "}
              <Link to="/privacy" className="underline underline-offset-2">
                {t("login.agree.privacy")}
              </Link>
              .
            </p>
            <div
              className="px-0 pb-0 text-center text-[10px] text-muted-foreground/70"
              style={{ fontFamily: 'Consolas, ui-monospace, SFMono-Regular, Menlo, monospace' }}
            >
              meilys @ version {__COMMIT_SHA__}
            </div>
          </div>
          <div className="relative hidden md:block">
            <img
              src="/assets/meilys.png"
              alt="meilys"
              className="absolute inset-0 h-full w-full object-cover"
            />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
