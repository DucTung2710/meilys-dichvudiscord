import * as React from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import {
  ActivityIcon,
  AlertTriangleIcon,
  DatabaseBackupIcon,
  DownloadIcon,
  EyeIcon,
  PlusIcon,
  RefreshCwIcon,
  SparklesIcon,
  XIcon,
} from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { NotifyModal } from "@/components/notify-modal"
import { RotatingNotice } from "@/components/rotating-notice"
import {
  adminApi,
  type AdminBackupEntry,
  type AdminSystemTelemetry,
} from "@/lib/api/admin"
import { useAuth } from "@/lib/auth/context"

const QUICK_PRESETS = [
  { label: "+ Ưu đãi", text: "[PROMO] Giảm ngay **15%** khi gia hạn gói Plus & Sovereign từ 6 tháng trở lên!" },
  { label: "+ Cập nhật", text: "[UPDATE] Đã mở khóa **Treo Voice Camera & Go Live 24/7** và đồng bộ Discord Bot `at`." },
  { label: "+ Cảnh báo", text: "[WARN] Bảo trì nâng cấp Gateway dự kiến diễn ra trong **5 phút** nữa." },
]

const MAX_MESSAGES = 10
const MESSAGE_MAX = 500

/** Drop blank/whitespace-only rows — the same normalization the backend applies. */
function cleanMessages(messages: string[]): string[] {
  return messages.map((m) => m.trim()).filter((m) => m.length > 0)
}

function MessageEditor({
  messages,
  onChange,
}: {
  messages: string[]
  onChange: (next: string[]) => void
}) {
  const { t } = useTranslation()
  const [previewOpen, setPreviewOpen] = React.useState(false)
  // Always render at least one row so an empty channel is still editable.
  const rows = messages.length > 0 ? messages : [""]

  const update = (index: number, value: string) => {
    const next = rows.slice()
    next[index] = value
    onChange(next)
  }
  const remove = (index: number) => {
    const next = rows.filter((_, i) => i !== index)
    onChange(next)
  }
  const add = () => {
    if (rows.length >= MAX_MESSAGES) return
    onChange([...rows, ""])
  }

  return (
    <div className="flex flex-col gap-2">
      {rows.map((row, i) => (
        <div key={i} className="flex items-start gap-2">
          <Textarea
            value={row}
            onChange={(e) => update(i, e.target.value)}
            maxLength={MESSAGE_MAX}
            className="min-h-16 flex-1 resize-none"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t("adminSystem.notify.removeMessage")}
            onClick={() => remove(i)}
            disabled={rows.length <= 1}
            className="shrink-0 text-muted-foreground hover:text-destructive"
          >
            <XIcon className="h-4 w-4" />
          </Button>
        </div>
      ))}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          Hỗ trợ tag <code>[PROMO]</code>, <code>[UPDATE]</code>, <code>[WARN]</code>, <code>[INFO]</code> &amp; Markdown.
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          {QUICK_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => onChange(rows[0] === "" && rows.length === 1 ? [p.text] : [...rows, p.text].slice(0, MAX_MESSAGES))}
              className="rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1 text-[10px] font-medium text-neutral-300 transition-colors hover:bg-white/10 hover:text-white"
            >
              {p.label}
            </button>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={add}
            disabled={rows.length >= MAX_MESSAGES}
          >
            <PlusIcon className="mr-1 h-4 w-4" />
            {t("adminSystem.notify.addMessage")}
          </Button>
        </div>
      </div>

      {cleanMessages(rows).length > 0 && (
        <div className="mt-1 rounded-xl border border-white/10 bg-[#0b0c12] px-3 py-2.5 text-center">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="font-mono text-[9px] tracking-widest text-neutral-500 uppercase">
              Xem trước thông báo trực tiếp
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPreviewOpen(true)}
              className="h-7 gap-1.5 rounded-lg border-white/15 bg-white/[0.04] px-2.5 text-[11px] font-medium text-white hover:bg-white/10"
            >
              <EyeIcon className="size-3.5" />
              Xem thử Modal Thông báo mới
            </Button>
          </div>
          <RotatingNotice messages={cleanMessages(rows)} />
          <NotifyModal
            open={previewOpen}
            messages={cleanMessages(rows)}
            onDismiss={() => setPreviewOpen(false)}
          />
        </div>
      )}
    </div>
  )
}

export function SystemSettingsPanel() {
  const { accessToken, refreshSystemStatus } = useAuth()
  const { t } = useTranslation()

  const [loading, setLoading] = React.useState(true)
  const [savingLanding, setSavingLanding] = React.useState(false)
  const [savingNotify, setSavingNotify] = React.useState(false)
  const [savingMaintenance, setSavingMaintenance] = React.useState(false)

  const [landingActive, setLandingActive] = React.useState(false)
  const [landingMessages, setLandingMessages] = React.useState<string[]>([])
  const [notifyActive, setNotifyActive] = React.useState(false)
  const [notifyMessages, setNotifyMessages] = React.useState<string[]>([])
  const [maintenanceActive, setMaintenanceActive] = React.useState(false)
  const [maintenanceMessage, setMaintenanceMessage] = React.useState("")
  const [telemetry, setTelemetry] = React.useState<AdminSystemTelemetry | null>(null)
  const [backups, setBackups] = React.useState<AdminBackupEntry[]>([])
  const [telemetryBusy, setTelemetryBusy] = React.useState(false)
  const [backupBusy, setBackupBusy] = React.useState(false)
  const [sweepBusy, setSweepBusy] = React.useState(false)

  const loadTelemetryAndBackups = React.useCallback(async () => {
    const token = accessToken()
    if (!token) return
    setTelemetryBusy(true)
    try {
      const [tel, bkp] = await Promise.all([
        adminApi.getSystemTelemetry(token),
        adminApi.listBackups(token),
      ])
      setTelemetry(tel)
      setBackups(bkp.backups)
    } catch {
      // keep existing state on transient error
    } finally {
      setTelemetryBusy(false)
    }
  }, [accessToken])

  React.useEffect(() => {
    const token = accessToken()
    if (!token) return
    Promise.all([
      adminApi.getSystem(token),
      adminApi.getSystemTelemetry(token).catch(() => null),
      adminApi.listBackups(token).catch(() => ({ backups: [] })),
    ])
      .then(([s, tel, bkp]) => {
        setLandingActive(s.landing_notify_active)
        setLandingMessages(s.landing_notify_messages)
        setNotifyActive(s.notify_active)
        setNotifyMessages(s.notify_messages)
        setMaintenanceActive(s.maintenance_active)
        setMaintenanceMessage(s.maintenance_message)
        if (tel) setTelemetry(tel)
        setBackups(bkp.backups)
      })
      .catch((err) => {
        toast.error(err instanceof Error ? err.message : t("adminSystem.saveError"))
      })
      .finally(() => {
        setLoading(false)
      })
  }, [accessToken, t])

  const onCreateBackup = async () => {
    const token = accessToken()
    if (!token) return
    setBackupBusy(true)
    try {
      const res = await adminApi.createBackup(token)
      setBackups(res.backups)
      toast.success(`Đã tạo backup ${res.filename}`)
      await loadTelemetryAndBackups()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Tạo backup thất bại.")
    } finally {
      setBackupBusy(false)
    }
  }

  const onDownloadBackup = async (filename?: string) => {
    const token = accessToken()
    if (!token) return
    try {
      const res = await adminApi.downloadBackup(token, filename)
      const url = URL.createObjectURL(res.blob)
      const a = document.createElement("a")
      a.href = url
      a.download = res.filename
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
      toast.success(`Đã tải xuống ${res.filename}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Tải backup thất bại.")
    }
  }

  const onSweepExpired = async () => {
    const token = accessToken()
    if (!token) return
    setSweepBusy(true)
    try {
      const res = await adminApi.sweepExpiredPlans(token)
      toast.success(
        res.sweptCount > 0
          ? `Đã hạ cấp ${res.sweptCount} gói hết hạn về Free.`
          : "Không có gói nào hết hạn cần xử lý.",
      )
      await loadTelemetryAndBackups()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Quét gói hết hạn thất bại.")
    } finally {
      setSweepBusy(false)
    }
  }

  const saveLanding = React.useCallback(async () => {
    const token = accessToken()
    if (!token) return
    try {
      setSavingLanding(true)
      const cleaned = cleanMessages(landingMessages)
      const saved = await adminApi.patchSystem(token, {
        landing_notify_active: landingActive,
        landing_notify_messages: cleaned,
      })
      setLandingMessages(saved.landing_notify_messages)
      await refreshSystemStatus()
      toast.success(t("adminSystem.notify.saved"))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("adminSystem.saveError"))
    } finally {
      setSavingLanding(false)
    }
  }, [accessToken, landingActive, landingMessages, refreshSystemStatus, t])

  const saveNotify = React.useCallback(async () => {
    const token = accessToken()
    if (!token) return
    try {
      setSavingNotify(true)
      const cleaned = cleanMessages(notifyMessages)
      const saved = await adminApi.patchSystem(token, {
        notify_active: notifyActive,
        notify_messages: cleaned,
      })
      setNotifyMessages(saved.notify_messages)
      await refreshSystemStatus()
      toast.success(t("adminSystem.notify.saved"))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("adminSystem.saveError"))
    } finally {
      setSavingNotify(false)
    }
  }, [accessToken, notifyActive, notifyMessages, refreshSystemStatus, t])

  const saveMaintenance = React.useCallback(async () => {
    const token = accessToken()
    if (!token) return
    try {
      setSavingMaintenance(true)
      await adminApi.patchSystem(token, {
        maintenance_active: maintenanceActive,
        maintenance_message: maintenanceMessage,
      })
      await refreshSystemStatus()
      toast.success(t("adminSystem.maintenance.saved"))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("adminSystem.saveError"))
    } finally {
      setSavingMaintenance(false)
    }
  }, [accessToken, maintenanceActive, maintenanceMessage, refreshSystemStatus, t])

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="h-[320px] rounded-2xl bg-muted/10 animate-pulse" />
        <div className="h-[320px] rounded-2xl bg-muted/10 animate-pulse" />
      </div>
    )
  }

  const formatUptime = (sec: number) => {
    const h = Math.floor(sec / 3600)
    const m = Math.floor((sec % 3600) / 60)
    const s = sec % 60
    return `${h}h ${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`
  }

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 animate-fade-in duration-500">
      {/* Backend Engine Telemetry & Watchdog */}
      <Card className="rounded-2xl border-none bg-card/40 backdrop-blur-md lg:col-span-2">
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
          <div className="grid gap-1.5">
            <CardTitle className="flex items-center gap-2">
              <ActivityIcon className="h-4 w-4 text-emerald-400" />
              {t("adminTelemetry.title", { defaultValue: "Backend Engine Telemetry & Watchdog" })}
            </CardTitle>
            <CardDescription>
              {t("adminTelemetry.subtitle", {
                defaultValue: "Live process health, Discord Gateway latency, active workers, and 60s expiry watchdog.",
              })}
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={sweepBusy}
              onClick={() => void onSweepExpired()}
              className="h-8 gap-1.5 text-xs"
            >
              <SparklesIcon className="h-3.5 w-3.5" />
              {sweepBusy
                ? t("adminTelemetry.sweeping", { defaultValue: "Đang quét..." })
                : t("adminTelemetry.sweepBtn", { defaultValue: "Quét gói hết hạn ngay" })}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={telemetryBusy}
              onClick={() => void loadTelemetryAndBackups()}
              className="h-8 gap-1.5 text-xs"
            >
              <RefreshCwIcon className={`h-3.5 w-3.5 ${telemetryBusy ? "animate-spin" : ""}`} />
              {t("adminTelemetry.refresh", { defaultValue: "Làm mới" })}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 divide-y divide-border overflow-hidden rounded-xl border border-border bg-background/40 sm:grid-cols-4 sm:divide-x">
            <div className="px-4 py-3">
              <div className="text-xs text-muted-foreground">
                {t("adminTelemetry.uptime", { defaultValue: "Uptime" })}
              </div>
              <div className="mt-1 font-mono text-base font-semibold text-foreground tabular-nums">
                {telemetry ? formatUptime(telemetry.uptimeSec) : "—"}
              </div>
            </div>
            <div className="px-4 py-3">
              <div className="text-xs text-muted-foreground">
                {t("adminTelemetry.memory", { defaultValue: "RAM (RSS / Heap)" })}
              </div>
              <div className="mt-1 font-mono text-base font-semibold text-foreground tabular-nums">
                {telemetry ? `${telemetry.memoryRssMb} / ${telemetry.heapUsedMb} MB` : "—"}
              </div>
            </div>
            <div className="px-4 py-3">
              <div className="text-xs text-muted-foreground">
                {t("adminTelemetry.gateways", { defaultValue: "Gateways Online" })}
              </div>
              <div className="mt-1 font-mono text-base font-semibold text-emerald-400 tabular-nums">
                {telemetry ? telemetry.gatewaysOnline : "—"}
              </div>
            </div>
            <div className="px-4 py-3">
              <div className="text-xs text-muted-foreground">
                {t("adminTelemetry.avgLatency", { defaultValue: "Avg Gateway Latency" })}
              </div>
              <div className="mt-1 font-mono text-base font-semibold text-sky-400 tabular-nums">
                {telemetry
                  ? telemetry.avgLatencyMs !== null
                    ? `${telemetry.avgLatencyMs}ms`
                    : "0ms"
                  : "—"}
              </div>
            </div>
            <div className="px-4 py-3">
              <div className="text-xs text-muted-foreground">
                {t("adminTelemetry.botPing", { defaultValue: "Bot Gateway Ping" })}
              </div>
              <div className="mt-1 font-mono text-base font-semibold text-foreground tabular-nums">
                {telemetry
                  ? telemetry.botGatewayPingMs !== null
                    ? `${telemetry.botGatewayPingMs}ms`
                    : "Standalone"
                  : "—"}
              </div>
            </div>
            <div className="px-4 py-3">
              <div className="text-xs text-muted-foreground">
                {t("adminTelemetry.workers", { defaultValue: "Active Quests / Voice" })}
              </div>
              <div className="mt-1 font-mono text-base font-semibold text-foreground tabular-nums">
                {telemetry ? `${telemetry.activeQuests} / ${telemetry.activeVoice}` : "—"}
              </div>
            </div>
            <div className="px-4 py-3">
              <div className="text-xs text-muted-foreground">
                {t("adminTelemetry.dbSize", { defaultValue: "Database Size" })}
              </div>
              <div className="mt-1 font-mono text-base font-semibold text-foreground tabular-nums">
                {telemetry ? formatBytes(telemetry.dbSizeBytes) : "—"}
              </div>
            </div>
            <div className="px-4 py-3">
              <div className="text-xs text-muted-foreground">
                {t("adminTelemetry.watchdog", { defaultValue: "Watchdog / Swept" })}
              </div>
              <div className="mt-1 font-mono text-xs font-medium text-foreground tabular-nums">
                {telemetry
                  ? `${telemetry.watchdogLastRunAt ? new Date(telemetry.watchdogLastRunAt).toLocaleTimeString() : "Init"} · ${telemetry.expiredSweptTotal} swept`
                  : "—"}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Rotating Database Backups */}
      <Card className="rounded-2xl border-none bg-card/40 backdrop-blur-md lg:col-span-2">
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
          <div className="grid gap-1.5">
            <CardTitle className="flex items-center gap-2">
              <DatabaseBackupIcon className="h-4 w-4 text-sky-400" />
              {t("adminTelemetry.backupTitle", { defaultValue: "Rotating Database Backups" })}
            </CardTitle>
            <CardDescription>
              {t("adminTelemetry.backupSubtitle", {
                defaultValue: "Automatic 10m snapshots and on-demand exports (max 3 rotating files in server/backups/).",
              })}
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              disabled={backupBusy}
              onClick={() => void onCreateBackup()}
              className="h-8 gap-1.5 text-xs"
            >
              <DatabaseBackupIcon className="h-3.5 w-3.5" />
              {backupBusy
                ? t("adminTelemetry.creatingBackup", { defaultValue: "Đang sao lưu..." })
                : t("adminTelemetry.createBackup", { defaultValue: "Sao lưu ngay" })}
            </Button>
            {backups.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void onDownloadBackup(backups[0].filename)}
                className="h-8 gap-1.5 text-xs"
              >
                <DownloadIcon className="h-3.5 w-3.5" />
                {t("adminTelemetry.downloadLatest", { defaultValue: "Tải bản mới nhất" })}
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {backups.length === 0 ? (
            <p className="rounded-xl border border-border bg-background/30 px-4 py-4 text-xs text-muted-foreground">
              {t("adminTelemetry.emptyBackups", {
                defaultValue: "No snapshots recorded yet. Click Create Backup Now to capture a snapshot.",
              })}
            </p>
          ) : (
            <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-background/30">
              {backups.map((b) => (
                <div
                  key={b.filename}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="truncate font-mono font-medium text-foreground">{b.filename}</div>
                    <div className="mt-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
                      {formatBytes(b.sizeBytes)} · {new Date(b.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void onDownloadBackup(b.filename)}
                    className="h-7 gap-1.5 text-[11px]"
                  >
                    <DownloadIcon className="h-3 w-3" />
                    JSON
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-none bg-card/40 backdrop-blur-md">
        <CardHeader>
          <div className="grid gap-1.5">
            <CardTitle className="flex items-center gap-2">
              {t("adminSystem.landing.title")}
            </CardTitle>
            <CardDescription>{t("adminSystem.landing.description")}</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <Label htmlFor="landing-active" className="text-sm font-medium">
              {t("adminSystem.landing.active")}
            </Label>
            <Switch
              id="landing-active"
              checked={landingActive}
              onCheckedChange={setLandingActive}
            />
          </div>
          <MessageEditor messages={landingMessages} onChange={setLandingMessages} />
          <div className="flex justify-end">
            <Button onClick={saveLanding} disabled={savingLanding}>
              {t("adminSystem.notify.save")}
            </Button>
          </div>
        </CardContent>
      </Card>
 
      <Card className="rounded-2xl border-none bg-card/40 backdrop-blur-md">
        <CardHeader>
          <div className="grid gap-1.5">
            <CardTitle className="flex items-center gap-2">
              {t("adminSystem.notify.title")}
            </CardTitle>
            <CardDescription>{t("adminSystem.notify.description")}</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <Label htmlFor="notify-active" className="text-sm font-medium">
              {t("adminSystem.notify.active")}
            </Label>
            <Switch
              id="notify-active"
              checked={notifyActive}
              onCheckedChange={setNotifyActive}
            />
          </div>
          <MessageEditor messages={notifyMessages} onChange={setNotifyMessages} />
          <div className="flex justify-end">
            <Button onClick={saveNotify} disabled={savingNotify}>
              {t("adminSystem.notify.save")}
            </Button>
          </div>
        </CardContent>
      </Card>
 
      <Card className="rounded-2xl border-none bg-card/40 backdrop-blur-md lg:col-span-2">
        <CardHeader>
          <div className="grid gap-1.5">
            <CardTitle className="flex items-center gap-2">
              {t("adminSystem.maintenance.title")}
            </CardTitle>
            <CardDescription>{t("adminSystem.maintenance.description")}</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <Label htmlFor="maintenance-active" className="text-sm font-medium">
              {t("adminSystem.maintenance.active")}
            </Label>
            <Switch
              id="maintenance-active"
              checked={maintenanceActive}
              onCheckedChange={setMaintenanceActive}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="maintenance-message" className="text-sm text-muted-foreground">
              {t("adminSystem.maintenance.messageLabel")}
            </Label>
            <Textarea
              id="maintenance-message"
              value={maintenanceMessage}
              onChange={(e) => setMaintenanceMessage(e.target.value)}
              placeholder={t("adminSystem.maintenance.messagePlaceholder")}
              maxLength={MESSAGE_MAX}
              className="min-h-24 resize-none"
            />
          </div>
          <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{t("adminSystem.maintenance.warning")}</span>
          </div>
          <div className="flex justify-end">
            <Button
              variant="destructive"
              onClick={saveMaintenance}
              disabled={savingMaintenance}
            >
              {t("adminSystem.maintenance.save")}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
