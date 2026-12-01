import * as React from "react"
import { Clock } from "lucide-react"
import { useTranslation } from "react-i18next"

import { Card } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { LoadingSpinner } from "@/components/loading-spinner"
import { cn } from "@/lib/utils"
import { formatTimestamp } from "@/lib/discord"

export type SettingsCardProps = {
  running: boolean
  busy: boolean
  invalidToken: boolean
  startedAt: string | null
  addedAt: string
  selfbotEnabled: boolean
  onToggleSelfbot: (enabled: boolean) => void | Promise<void>
  onEditToken?: () => void
}

function StatusDot({
  running,
  invalidToken,
}: {
  running: boolean
  invalidToken: boolean
}) {
  const cls = invalidToken
    ? "bg-destructive"
    : running
      ? "bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.6)]"
      : "bg-muted-foreground/40"
  return <span className={cn("inline-block size-2.5 rounded-full", cls)} />
}

function useTickingNow(active: boolean) {
  const [now, setNow] = React.useState(() => Date.now())
  React.useEffect(() => {
    if (!active) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [active])
  return now
}

function useRandomLoadingMessage(active: boolean): string {
  const { t } = useTranslation()
  const messages = React.useMemo(() => {
    const list = t("dashboard.settingsCard.loadingMessages", { returnObjects: true })
    return Array.isArray(list) ? list : ["Waiting..."]
  }, [t])

  const [msg, setMsg] = React.useState<string>("Waiting...")

  React.useEffect(() => {
    if (!active || messages.length === 0) return
    const pick = () => setMsg(messages[Math.floor(Math.random() * messages.length)])
    pick()
    const id = window.setInterval(pick, 1500)
    return () => window.clearInterval(id)
  }, [active, messages])

  return msg
}

export function DashboardSettingsCard(props: SettingsCardProps) {
  const { t } = useTranslation()
  const {
    running,
    busy,
    invalidToken,
    startedAt,
    addedAt,
    selfbotEnabled,
    onToggleSelfbot,
  } = props

  const now = useTickingNow(running && Boolean(startedAt))
  const loadingMessage = useRandomLoadingMessage(busy)
  const { hmsLabel, hmsClock } = React.useMemo(() => {
    if (!running || !startedAt) {
      return { hmsLabel: "00 giờ 00 phút 00 giây", hmsClock: "00:00:00" }
    }
    const tVal = new Date(startedAt).getTime()
    if (!Number.isFinite(tVal)) {
      return { hmsLabel: "00 giờ 00 phút 00 giây", hmsClock: "00:00:00" }
    }
    const totalSec = Math.max(0, Math.floor((now - tVal) / 1000))
    const hrs = Math.floor(totalSec / 3600)
    const mins = Math.floor((totalSec % 3600) / 60)
    const secs = totalSec % 60
    const pad = (n: number) => String(n).padStart(2, "0")
    return {
      hmsLabel: `${pad(hrs)} giờ ${pad(mins)} phút ${pad(secs)} giây`,
      hmsClock: `${pad(hrs)}:${pad(mins)}:${pad(secs)}`,
    }
  }, [running, startedAt, now])

  const duration = running ? hmsClock : null

  const statusLabel = invalidToken
    ? t("dashboard.settingsCard.statusDot.invalid")
    : running
      ? duration
        ? t("dashboard.settingsCard.statusDot.running", { duration })
        : t("dashboard.settingsCard.statusDot.runningSimple")
      : t("dashboard.settingsCard.statusDot.offline")

  const statusColor = invalidToken
    ? "text-destructive"
    : running
      ? "text-emerald-400"
      : "text-muted-foreground"

  return (
    <Card
      data-tour="selfbot-toggle"
      className="relative flex h-full flex-col overflow-hidden rounded-2xl border-white/[0.09] bg-[#0d0e13]/90 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.07)]"
    >
      <div
        className={cn(
          "flex flex-1 flex-col gap-5 px-6 py-4 transition",
          busy && "pointer-events-none blur-sm select-none",
        )}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <StatusDot running={running} invalidToken={invalidToken} />
            <span className={cn("text-base font-semibold tabular-nums transition-colors duration-300", statusColor)}>
              {statusLabel}
            </span>
          </div>
          <div className="flex flex-col items-end text-right text-xs text-muted-foreground">
            <span>{t("dashboard.settingsCard.addedAt")}</span>
            <span className="font-mono">
              {formatTimestamp(addedAt ? new Date(addedAt) : null)}
            </span>
          </div>
        </div>

        <div className="text-base font-semibold tracking-tight text-white">
          {t("dashboard.settingsCard.generalSettings")}
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-4 rounded-xl border border-white/[0.08] bg-white/[0.025] px-5 py-4 transition-colors duration-200 hover:border-white/[0.14]">
            <div className="flex min-w-0 flex-col gap-1">
              <span className="text-base font-semibold text-white">
                {t("dashboard.settingsCard.enableSelfbot")}
              </span>
              <span className="text-xs text-muted-foreground">
                {t("dashboard.settingsCard.enableSelfbotDesc")}
              </span>
            </div>
            <Switch
              className="su-selfbot-switch scale-115 data-[state=checked]:bg-white data-[state=unchecked]:bg-white/15"
              checked={selfbotEnabled}
              disabled={busy || invalidToken}
              onCheckedChange={(v) => void onToggleSelfbot(Boolean(v))}
            />
          </div>

          <div className="flex items-center justify-between gap-4 rounded-xl border border-white/[0.07] bg-white/[0.02] px-5 py-3.5">
            <div className="flex items-center gap-2.5 text-neutral-300">
              <Clock className="size-4 text-neutral-400" />
              <span className="text-sm font-medium">Thời gian chạy</span>
            </div>
            <span className="font-mono text-sm font-semibold text-zinc-200 tabular-nums">
              {hmsLabel}
            </span>
          </div>
        </div>
      </div>
      {busy && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-background/40 backdrop-blur-sm">
          <LoadingSpinner size={48} />
          <span className="text-xs font-medium text-muted-foreground">
            {loadingMessage}
          </span>
        </div>
      )}
    </Card>
  )
}