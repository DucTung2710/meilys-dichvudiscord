import * as React from "react"
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom"
import { useTranslation } from "react-i18next"

import { LoadingOverlay } from "@/components/loading-spinner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ApiError } from "@/lib/api/client"
import { useAuth } from "@/lib/auth/context"

export function OAuthCallbackPage() {
  const { t } = useTranslation()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { status, completeDiscordLogin } = useAuth()
  const code = params.get("code")
  const state = params.get("state")
  const oauthError = params.get("error_description") || params.get("error")
  const [error, setError] = React.useState<string | null>(() =>
    oauthError
      ? oauthError
      : !code || !state
        ? "Missing code or state in callback URL."
        : null
  )
  const [scopeMissing, setScopeMissing] = React.useState(false)

  const ran = React.useRef(false)
  React.useEffect(() => {
    if (!code || !state) return
    if (ran.current) return
    ran.current = true
    ;(async () => {
      try {
        await completeDiscordLogin(code, state)
        navigate("/dashboard", { replace: true })
      } catch (e) {
        if (e instanceof ApiError && e.code === "scope_missing") {
          setScopeMissing(true)
          setError(t("oauthCallback.scopeMissing"))
          return
        }
        setError(e instanceof ApiError ? e.message : "Login failed")
      }
    })()
  }, [code, state, completeDiscordLogin, navigate, t])

  if (status === "authed" && !error) return <Navigate to="/dashboard" replace />

  if (error) {
    return (
      <div className="flex min-h-svh items-center justify-center p-6">
        <Card className="w-full max-w-sm">
          <CardHeader>
            <CardTitle>
              {scopeMissing
                ? t("oauthCallback.scopeMissingTitle")
                : t("oauthCallback.loginFailedTitle")}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
            {scopeMissing ? (
              <Button asChild>
                <Link to="/login">{t("oauthCallback.reauthorize")}</Link>
              </Button>
            ) : (
              <Button asChild variant="outline">
                <Link to="/login">{t("oauthCallback.backToLogin")}</Link>
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    )
  }

  return <LoadingOverlay title="Signing you in…" description="Talking to Discord, one moment." />
}

export default OAuthCallbackPage