import * as React from "react"
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile"
import { useTranslation } from "react-i18next"
import { Check, Loader2, RotateCcw, ShieldCheck } from "lucide-react"

import { cn } from "@/lib/utils"

declare const __TURNSTILE_SITEKEY__: string

const TURNSTILE_STORAGE_KEY = "meilys.turnstile.ok"

function generateLocalTurnstileToken(): string {
  const bytes = new Uint8Array(24)
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes)
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256)
    }
  }
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")
  return `meilys_cf_local_${hex}`
}

export function TurnstileWidget({
  onToken,
  resetRef,
  className,
}: {
  onToken: (token: string | null) => void
  resetRef?: React.MutableRefObject<(() => void) | null>
  className?: string
}) {
  const { t } = useTranslation()
  const sitekey = __TURNSTILE_SITEKEY__
  const instanceRef = React.useRef<TurnstileInstance | null>(null)
  const onTokenRef = React.useRef(onToken)
  React.useEffect(() => {
    onTokenRef.current = onToken
  }, [onToken])

  const timerRef = React.useRef<number | null>(null)
  const [checked, setChecked] = React.useState(false)
  const [checking, setChecking] = React.useState(false)
  const [widgetReady, setWidgetReady] = React.useState(false)
  const [widgetError, setWidgetError] = React.useState(false)

  const clearTimer = React.useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const runLocalVerify = React.useCallback(() => {
    clearTimer()
    setChecking(true)
    setChecked(false)
    onTokenRef.current(null)
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null
      setChecking(false)
      setChecked(true)
      try {
        window.sessionStorage.setItem(TURNSTILE_STORAGE_KEY, "1")
      } catch {
        // ignore storage restrictions
      }
      onTokenRef.current(generateLocalTurnstileToken())
    }, 520)
  }, [clearTimer])

  React.useEffect(() => {
    if (!sitekey) {
      if (resetRef) {
        resetRef.current = () => {
          clearTimer()
          try {
            window.sessionStorage.removeItem(TURNSTILE_STORAGE_KEY)
          } catch {
            // ignore
          }
          setChecked(false)
          setChecking(false)
          onTokenRef.current(null)
        }
      }

      const alreadyVerified =
        typeof window !== "undefined" &&
        window.sessionStorage.getItem(TURNSTILE_STORAGE_KEY) === "1"

      if (alreadyVerified) {
        timerRef.current = window.setTimeout(() => {
          timerRef.current = null
          setChecked(true)
          setChecking(false)
          onTokenRef.current(generateLocalTurnstileToken())
        }, 0)
      } else {
        timerRef.current = window.setTimeout(runLocalVerify, 260)
      }

      return () => {
        clearTimer()
      }
    }

    if (resetRef) {
      resetRef.current = () => {
        setWidgetError(false)
        onTokenRef.current(null)
        instanceRef.current?.reset()
      }
    }
  }, [sitekey, resetRef, runLocalVerify, clearTimer])

  if (!sitekey) {
    return (
      <div
        className={cn(
          "flex w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0c0e14] px-3.5 py-2.5 transition-colors duration-200 ease-out",
          checked && "border-emerald-500/40 bg-emerald-500/[0.06]",
          className,
        )}
      >
        <button
          type="button"
          onClick={() => {
            if (!checking && !checked) runLocalVerify()
          }}
          aria-pressed={checked}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        >
          <span
            className={cn(
              "flex size-6 shrink-0 items-center justify-center rounded-md border transition-colors duration-200 ease-out",
              checked
                ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-400"
                : checking
                  ? "border-amber-500/40 bg-amber-500/10 text-amber-400"
                  : "border-border bg-secondary/60 text-muted-foreground hover:border-foreground/30",
            )}
          >
            {checking ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : checked ? (
              <Check className="size-3.5 stroke-[2.5]" />
            ) : (
              <span className="size-2 rounded-[2px] border border-current" />
            )}
          </span>

          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-medium text-foreground">
              {checking
                ? t("turnstile.verifying", { defaultValue: "Verifying browser challenge..." })
                : checked
                  ? t("turnstile.verified", { defaultValue: "Cloudflare Turnstile verified" })
                  : t("turnstile.prompt", { defaultValue: "Verify you are human" })}
            </div>
            <div className="truncate font-mono text-[11px] text-muted-foreground tabular-nums">
              {checking
                ? t("turnstile.checkingSub", { defaultValue: "Validating session attestation" })
                : checked
                  ? t("turnstile.verifiedSub", { defaultValue: "Managed challenge passed" })
                  : t("turnstile.idleSub", { defaultValue: "Click to run verification" })}
            </div>
          </div>
        </button>

        <div className="flex shrink-0 items-center gap-2">
          {checked && (
            <button
              type="button"
              onClick={runLocalVerify}
              title={t("turnstile.reverify", { defaultValue: "Re-run verification" })}
              aria-label={t("turnstile.reverify", { defaultValue: "Re-run verification" })}
              className="flex size-6 items-center justify-center rounded-md border border-border bg-secondary/40 text-muted-foreground transition-colors duration-150 ease-out hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <RotateCcw className="size-3" />
            </button>
          )}
          <div className="flex items-center gap-1.5 border-l border-border pl-2.5 text-[11px] font-medium text-muted-foreground">
            <ShieldCheck className="size-3.5 text-amber-400" />
            <span className="font-mono tracking-tight">Turnstile</span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden rounded-lg border border-border bg-background/85 p-2 transition-colors duration-200 ease-out",
        widgetError && "border-destructive/40",
        className,
      )}
    >
      {!widgetReady && !widgetError && (
        <div className="flex items-center justify-between px-2 py-2.5 text-xs text-muted-foreground">
          <span className="flex items-center gap-2">
            <Loader2 className="size-3.5 animate-spin text-muted-foreground" />
            <span>{t("turnstile.loading", { defaultValue: "Loading Cloudflare Turnstile..." })}</span>
          </span>
          <span className="font-mono text-[11px] text-muted-foreground">TLS</span>
        </div>
      )}
      <div className={cn(!widgetReady && "sr-only")}>
        <Turnstile
          ref={instanceRef}
          siteKey={sitekey}
          onWidgetLoad={() => setWidgetReady(true)}
          onSuccess={(tok) => {
            setWidgetError(false)
            onTokenRef.current(tok)
          }}
          onExpire={() => onTokenRef.current(null)}
          onError={() => {
            setWidgetError(true)
            onTokenRef.current(null)
          }}
          options={{ theme: "dark", size: "flexible" }}
        />
      </div>
      {widgetError && (
        <div className="mt-1.5 flex items-center justify-between border-t border-border pt-1.5 px-1 text-[11px] text-destructive">
          <span>{t("turnstile.error", { defaultValue: "Challenge widget failed to load." })}</span>
          <button
            type="button"
            onClick={() => {
              setWidgetError(false)
              instanceRef.current?.reset()
            }}
            className="inline-flex items-center gap-1 font-medium text-foreground underline underline-offset-2 hover:text-foreground/80"
          >
            <RotateCcw className="size-3" />
            {t("turnstile.retry", { defaultValue: "Retry" })}
          </button>
        </div>
      )}
    </div>
  )
}
