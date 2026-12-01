import { useEffect, useRef, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { useTranslation } from "react-i18next"

import { LoadingSpinner } from "@/components/loading-spinner"
import { accountsApi } from "@/lib/api/auth"
import { ApiError, CfRejectedError } from "@/lib/api/client"

const AUTO_CLOSE_SEC = 5

type Phase =
  | { kind: "loading" }
  | { kind: "success" }
  | { kind: "error"; message: string }

export default function RegisterCallbackPage() {
  const { t } = useTranslation()
  const [params] = useSearchParams()
  const [phase, setPhase] = useState<Phase>({ kind: "loading" })
  const [_remaining, setRemaining] = useState(AUTO_CLOSE_SEC)
  const firedRef = useRef(false)

  useEffect(() => {
    if (firedRef.current) return
    firedRef.current = true

    const state = params.get("state")
    const tok = params.get("t")
    if (!state || !tok) {
      setPhase({ kind: "error", message: t("registerCallback.errorBadParams") })
      return
    }

    ;(async () => {
      try {
        await accountsApi.register.callback(state, tok)
        setPhase({ kind: "success" })
      } catch (e) {
        if (e instanceof CfRejectedError) {
          setPhase({ kind: "error", message: e.reason })
          return
        }
        if (e instanceof ApiError) {
          setPhase({ kind: "error", message: e.message || e.code })
          return
        }
        setPhase({
          kind: "error",
          message: (e as Error)?.message ?? "unknown",
        })
      }
    })()
  }, [params, t])

  useEffect(() => {
    if (phase.kind !== "success") return
    const id = window.setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          window.clearInterval(id)
          try {
            window.close()
          } catch {
            /* browsers may block */
          }
          return 0
        }
        return r - 1
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [phase.kind])

  return (
    <div className="flex min-h-svh w-full items-center justify-center bg-background px-4">
      <div className="flex max-w-md flex-col items-center gap-4 text-center">
        {phase.kind === "loading" && (
          <>
            <LoadingSpinner size={56} />
            <div>
              <div className="text-base font-semibold">
                {t("registerCallback.loadingTitle")}
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("registerCallback.loadingBody")}
              </p>
            </div>
          </>
        )}

        {phase.kind === "success" && (
          <>
            <div className="text-3xl">✓</div>
            <div>
              <div className="text-base font-semibold">
                {t("registerCallback.successTitle")}
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("registerCallback.successBody")}
              </p>
            </div>
          </>
        )}

        {phase.kind === "error" && (
          <>
            <div className="text-3xl">✕</div>
            <div>
              <div className="text-base font-semibold">
                {t("registerCallback.errorTitle")}
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {phase.message}
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
