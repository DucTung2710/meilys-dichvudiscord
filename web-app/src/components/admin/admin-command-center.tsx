import * as React from "react"
import { toast } from "sonner"
import {
  Activity,
  Copy,
  Database,
  Download,
  KeyRound,
  Play,
  RefreshCw,
  ShieldAlert,
  Square,
  Terminal,
  Trash2,
  Zap,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  adminApi,
  type AdminBackupEntry,
  type AdminLicenseKey,
  type AdminSystemTelemetry,
} from "@/lib/api/admin"
import { useAuth } from "@/lib/auth/context"

const KEY_PLANS = [
  { id: "lite", label: "Firter (10k)" },
  { id: "basic", label: "Basic (25k)" },
  { id: "plus", label: "Plus (50k)" },
  { id: "scale", label: "Max (100k)" },
  { id: "group_basic", label: "Nhóm Basic (75k)" },
  { id: "group_pro", label: "Nhóm Pro (250k)" },
  { id: "addon_accountSlot", label: "+1 Slot Token (20k)" },
]

function normalizeCliPlan(raw: string): string {
  const k = raw.trim().toLowerCase()
  if (k === "max" || k === "sovereign" || k === "scale") return "scale"
  if (k === "firter" || k === "lite") return "lite"
  if (k === "basic") return "basic"
  if (k === "plus") return "plus"
  if (k === "group_basic" || k === "nhombasic") return "group_basic"
  if (k === "group_pro" || k === "nhompro") return "group_pro"
  if (k === "slot" || k === "addon" || k === "addon_accountslot") return "addon_accountSlot"
  if (k === "free") return "free"
  return k
}

export function AdminCommandCenterSection() {
  const { accessToken, refreshUser } = useAuth()
  const [telemetry, setTelemetry] = React.useState<AdminSystemTelemetry | null>(null)
  const [keys, setKeys] = React.useState<AdminLicenseKey[]>([])
  const [backups, setBackups] = React.useState<AdminBackupEntry[]>([])
  const [loading, setLoading] = React.useState(true)
  const [busy, setBusy] = React.useState(false)

  // Key generator form
  const [keyPlan, setKeyPlan] = React.useState("scale")
  const [keyDays, setKeyDays] = React.useState("30")
  const [keyCount, setKeyCount] = React.useState("3")

  // Interactive CLI Console
  const [cmdInput, setCmdInput] = React.useState("")
  const [logs, setLogs] = React.useState<Array<{ time: string; cmd: string; out: string; ok: boolean }>>([
    {
      time: new Date().toLocaleTimeString("vi-VN"),
      cmd: "system init",
      out: "Meilys Admin Console sẵn sàng. Gõ `help` để xem toàn bộ lệnh quản trị.",
      ok: true,
    },
  ])

  const appendLog = React.useCallback((cmd: string, out: string, ok = true) => {
    setLogs((prev) => [
      { time: new Date().toLocaleTimeString("vi-VN"), cmd, out, ok },
      ...prev.slice(0, 39),
    ])
  }, [])

  const loadAll = React.useCallback(async () => {
    const token = accessToken()
    if (!token) return
    setLoading(true)
    try {
      const [tel, keyList, bk] = await Promise.all([
        adminApi.getSystemTelemetry(token),
        adminApi.listKeys(token),
        adminApi.listBackups(token),
      ])
      setTelemetry(tel)
      setKeys(keyList)
      setBackups(bk.backups ?? [])
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Không thể tải dữ liệu Admin Console.")
    } finally {
      setLoading(false)
    }
  }, [accessToken])

  React.useEffect(() => {
    void loadAll()
  }, [loadAll])

  const runQuickAction = async (
    label: string,
    fn: (token: string) => Promise<string>,
  ) => {
    const token = accessToken()
    if (!token) return
    setBusy(true)
    try {
      const msg = await fn(token)
      appendLog(label, msg, true)
      toast.success(msg)
      await loadAll()
    } catch (e) {
      const errMsg = e instanceof Error ? e.message : "Thao tác thất bại."
      appendLog(label, errMsg, false)
      toast.error(errMsg)
    } finally {
      setBusy(false)
    }
  }

  const handleGenerateKeys = async () => {
    const days = Math.max(1, Math.min(3650, Number(keyDays) || 30))
    const count = Math.max(1, Math.min(20, Number(keyCount) || 1))
    await runQuickAction(`keygen ${keyPlan} ${days}d x${count}`, async (token) => {
      const created = await adminApi.generateKeys(token, keyPlan, days, count)
      const list = created.map((k) => k.key).join(", ")
      return `Đã tạo ${created.length} key (${keyPlan === "scale" ? "MAX" : keyPlan.toUpperCase()} · ${days} ngày): ${list}`
    })
  }

  const handleDeleteKey = async (key: string) => {
    await runQuickAction(`delkey ${key}`, async (token) => {
      await adminApi.deleteKey(token, key)
      return `Đã xóa key ${key}.`
    })
  }

  const handleDownloadBackup = async (filename?: string) => {
    const token = accessToken()
    if (!token) return
    setBusy(true)
    try {
      const { blob, filename: outName } = await adminApi.downloadBackup(token, filename)
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = outName
      a.click()
      URL.revokeObjectURL(url)
      appendLog(`download ${outName}`, `Đã tải xuống ${outName} (${Math.round(blob.size / 1024)} KB)`, true)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Tải backup thất bại.")
    } finally {
      setBusy(false)
    }
  }

  const handleRunCli = async (e: React.FormEvent) => {
    e.preventDefault()
    const raw = cmdInput.trim()
    if (!raw) return
    setCmdInput("")

    const parts = raw.replace(/^\//, "").split(/\s+/)
    const cmd = (parts[0] || "").toLowerCase()
    const args = parts.slice(1)

    if (cmd === "clear" || cmd === "cls") {
      setLogs([])
      return
    }

    if (cmd === "help" || cmd === "?") {
      appendLog(
        raw,
        [
          "• telemetry — Tải lại RAM, Uptime, Gateway & Voice/Quest active",
          "• power <start|stop> — Bật/Tắt toàn bộ Selfbots",
          "• sweep — Quét và thu hồi gói hết hạn",
          "• keygen <lite|basic|plus|max|group_basic|group_pro> <ngày> [số_lượng]",
          "• grant <discord_id> <lite|basic|plus|max|free> [ngày]",
          "• banip <ip> [lý_do] | unbanip <ip>",
          "• broadcast <nội_dung> — Gửi thông báo toàn web",
          "• maintenance <on|off> [thông_báo] — Bật/Tắt bảo trì web",
          "• backup — Tạo snapshot JSON mới trên server",
          "• clear — Xóa màn hình console",
        ].join("\n"),
        true,
      )
      return
    }

    const token = accessToken()
    if (!token) return
    setBusy(true)
    try {
      if (cmd === "telemetry" || cmd === "status") {
        const tel = await adminApi.getSystemTelemetry(token)
        setTelemetry(tel)
        appendLog(
          raw,
          `Uptime: ${tel.uptimeSec}s · RAM: ${tel.memoryRssMb}MB · Gateways: ${tel.gatewaysOnline} · Voice: ${tel.activeVoice} · Quests: ${tel.activeQuests} · Bot Ping: ${tel.botGatewayPingMs ?? "--"}ms`,
          true,
        )
      } else if (cmd === "power") {
        const act = args[0]?.toLowerCase()
        if (act !== "start" && act !== "stop") {
          appendLog(raw, "Cú pháp: power <start|stop>", false)
        } else {
          const res = await adminApi.powerAll(token, act)
          appendLog(raw, `Đã ${act === "start" ? "khởi động" : "dừng"} ${res.affected} selfbot.`, true)
          await loadAll()
        }
      } else if (cmd === "sweep") {
        const res = await adminApi.sweepExpiredPlans(token)
        appendLog(raw, `Đã quét gói hết hạn: thu hồi ${res.sweptCount} user.`, true)
        await loadAll()
      } else if (cmd === "keygen") {
        const plan = normalizeCliPlan(args[0] || "scale")
        const days = Math.max(1, Math.min(3650, Number(args[1] || 30)))
        const count = Math.max(1, Math.min(20, Number(args[2] || 1)))
        const created = await adminApi.generateKeys(token, plan, days, count)
        appendLog(raw, `Tạo ${created.length} key [${plan === "scale" ? "Max" : plan}]: ${created.map((k) => k.key).join(" | ")}`, true)
        await loadAll()
      } else if (cmd === "grant") {
        const discordId = args[0]?.trim()
        const plan = normalizeCliPlan(args[1] || "")
        const days = args[2] ? Number(args[2]) : 30
        if (!discordId || !plan) {
          appendLog(raw, "Cú pháp: grant <discord_id> <lite|basic|plus|max|free> [ngày]", false)
        } else {
          const res = await adminApi.grantPlan(token, { discord_id: discordId, plan, days })
          await refreshUser()
          appendLog(raw, `Đã cấp gói ${res.plan === "scale" ? "MAX" : res.plan.toUpperCase()} cho ${res.discord_id} (${days} ngày).`, true)
        }
      } else if (cmd === "banip") {
        const ip = args[0]?.trim()
        const reason = args.slice(1).join(" ") || "Admin CLI Block"
        if (!ip) {
          appendLog(raw, "Cú pháp: banip <ip> [lý_do]", false)
        } else {
          const res = await adminApi.blockIp(token, ip, reason, 3600)
          appendLog(raw, `Đã block IP ${res.ip} (hết hạn ${res.expiresAt}).`, true)
        }
      } else if (cmd === "unbanip") {
        const ip = args[0]?.trim()
        if (!ip) {
          appendLog(raw, "Cú pháp: unbanip <ip>", false)
        } else {
          const res = await adminApi.unblockIp(token, ip)
          appendLog(raw, res.unblocked ? `Đã gỡ block IP ${ip}.` : `IP ${ip} không có trong danh sách chặn.`, res.unblocked)
        }
      } else if (cmd === "broadcast") {
        const msg = args.join(" ").trim()
        if (!msg) {
          appendLog(raw, "Cú pháp: broadcast <nội_dung_thông_báo>", false)
        } else {
          await adminApi.patchSystem(token, {
            notify_active: true,
            notify_messages: [msg],
            landing_notify_active: true,
            landing_notify_messages: [msg],
          })
          appendLog(raw, `Đã phát thông báo toàn web: "${msg}"`, true)
        }
      } else if (cmd === "maintenance") {
        const state = args[0]?.toLowerCase()
        if (state !== "on" && state !== "off") {
          appendLog(raw, "Cú pháp: maintenance <on|off> [thông_báo]", false)
        } else {
          const msg = args.slice(1).join(" ").trim()
          await adminApi.patchSystem(token, {
            maintenance_active: state === "on",
            ...(msg ? { maintenance_message: msg } : {}),
          })
          appendLog(raw, `Chế độ bảo trì đã ${state === "on" ? "BẬT" : "TẮT"}.`, true)
        }
      } else if (cmd === "backup") {
        const res = await adminApi.createBackup(token)
        setBackups(res.backups ?? [])
        appendLog(raw, `Đã tạo snapshot: ${res.filename} (${Math.round(res.sizeBytes / 1024)} KB).`, true)
      } else {
        appendLog(raw, `Lệnh không tồn tại: "${cmd}". Gõ \`help\` để xem hướng dẫn.`, false)
      }
    } catch (err) {
      appendLog(raw, err instanceof Error ? err.message : "Lỗi thực thi lệnh.", false)
    } finally {
      setBusy(false)
    }
  }

  const unusedKeys = keys.filter((k) => !k.redeemed_by)

  return (
    <div className="flex flex-col gap-6">
      {/* Live System Telemetry */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="rounded-2xl border-white/[0.08] bg-[#0e0f14]/90 p-4">
          <div className="flex items-center justify-between text-[10px] font-semibold tracking-widest text-neutral-400 uppercase font-mono">
            <span>Server RAM / Uptime</span>
            <Activity className="size-3.5 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white">
            {telemetry ? `${telemetry.memoryRssMb} MB` : loading ? "..." : "--"}
          </div>
          <div className="mt-1 text-xs text-neutral-500">
            Uptime {telemetry ? `${Math.floor(telemetry.uptimeSec / 60)} phút` : "--"} · Heap {telemetry?.heapUsedMb ?? 0}MB
          </div>
        </Card>

        <Card className="rounded-2xl border-white/[0.08] bg-[#0e0f14]/90 p-4">
          <div className="flex items-center justify-between text-[10px] font-semibold tracking-widest text-neutral-400 uppercase font-mono">
            <span>Gateways / Voice / Quest</span>
            <Zap className="size-3.5 text-sky-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-sky-400">
            {telemetry ? `${telemetry.gatewaysOnline} / ${telemetry.activeVoice} / ${telemetry.activeQuests}` : "--"}
          </div>
          <div className="mt-1 text-xs text-neutral-500">
            Bot Ping: {telemetry?.botGatewayPingMs != null ? `${telemetry.botGatewayPingMs}ms` : "Online"}
          </div>
        </Card>

        <Card className="rounded-2xl border-white/[0.08] bg-[#0e0f14]/90 p-4">
          <div className="flex items-center justify-between text-[10px] font-semibold tracking-widest text-neutral-400 uppercase font-mono">
            <span>License Keys Kho</span>
            <KeyRound className="size-3.5 text-amber-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-amber-400">
            {unusedKeys.length} <span className="text-sm font-normal text-neutral-400">/ {keys.length}</span>
          </div>
          <div className="mt-1 text-xs text-neutral-500">Chưa kích hoạt / Tổng số</div>
        </Card>

        <Card className="rounded-2xl border-white/[0.08] bg-[#0e0f14]/90 p-4">
          <div className="flex items-center justify-between text-[10px] font-semibold tracking-widest text-neutral-400 uppercase font-mono">
            <span>Database &amp; Backups</span>
            <Database className="size-3.5 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white">
            {telemetry ? `${Math.max(1, Math.round(telemetry.dbSizeBytes / 1024))} KB` : "--"}
          </div>
          <div className="mt-1 text-xs text-neutral-500">
            {backups.length} bản sao lưu · Đã thu hồi {telemetry?.expiredSweptTotal ?? 0} hết hạn
          </div>
        </Card>
      </div>

      {/* Quick Operations + Interactive Admin Terminal */}
      <div className="grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
        <Card className="rounded-2xl border-white/[0.08] bg-[#0e0f14]/90 p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Zap className="size-4 text-amber-400" />
              <h3 className="text-base font-semibold text-white">Thao tác quản trị 1 chạm</h3>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={loading || busy}
              onClick={() => void loadAll()}
              className="h-8 rounded-lg border-white/10 bg-white/[0.03] text-xs"
            >
              <RefreshCw className={`mr-1.5 size-3.5 ${loading ? "animate-spin" : ""}`} />
              Làm mới
            </Button>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <Button
              type="button"
              disabled={busy}
              onClick={() =>
                void runQuickAction("power start", async (t) => {
                  const r = await adminApi.powerAll(t, "start")
                  return `Đã bật toàn bộ ${r.affected} selfbot!`
                })
              }
              className="h-10 justify-start rounded-xl bg-emerald-500/15 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25"
            >
              <Play className="mr-2 size-3.5" />
              Bật tất cả Selfbot
            </Button>

            <Button
              type="button"
              disabled={busy}
              onClick={() =>
                void runQuickAction("power stop", async (t) => {
                  const r = await adminApi.powerAll(t, "stop")
                  return `Đã tắt khẩn cấp ${r.affected} selfbot!`
                })
              }
              className="h-10 justify-start rounded-xl bg-red-500/15 text-xs font-semibold text-red-300 hover:bg-red-500/25"
            >
              <Square className="mr-2 size-3.5" />
              Tắt tất cả Selfbot
            </Button>

            <Button
              type="button"
              disabled={busy}
              onClick={() =>
                void runQuickAction("sweep expired", async (t) => {
                  const r = await adminApi.sweepExpiredPlans(t)
                  return `Đã quét & thu hồi ${r.sweptCount} gói hết hạn.`
                })
              }
              variant="outline"
              className="h-10 justify-start rounded-xl border-white/10 bg-white/[0.03] text-xs text-neutral-200 hover:bg-white/[0.08]"
            >
              <ShieldAlert className="mr-2 size-3.5 text-amber-400" />
              Quét gói hết hạn
            </Button>

            <Button
              type="button"
              disabled={busy}
              onClick={() =>
                void runQuickAction("create backup", async (t) => {
                  const r = await adminApi.createBackup(t)
                  setBackups(r.backups ?? [])
                  return `Đã tạo backup ${r.filename}`
                })
              }
              variant="outline"
              className="h-10 justify-start rounded-xl border-white/10 bg-white/[0.03] text-xs text-neutral-200 hover:bg-white/[0.08]"
            >
              <Database className="mr-2 size-3.5 text-sky-400" />
              Tạo Snapshot DB
            </Button>

            <Button
              type="button"
              disabled={busy}
              onClick={() => void handleDownloadBackup()}
              variant="outline"
              className="col-span-2 h-10 justify-start rounded-xl border-white/10 bg-white/[0.03] text-xs text-neutral-200 hover:bg-white/[0.08]"
            >
              <Download className="mr-2 size-3.5 text-emerald-400" />
              Tải xuống Full Database JSON
            </Button>
          </div>
        </Card>

        {/* Interactive CLI Console */}
        <Card className="flex flex-col rounded-2xl border-white/[0.08] bg-[#0a0b10] p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Terminal className="size-4 text-emerald-400" />
              <h3 className="text-base font-semibold text-white">Web Admin Command Console</h3>
            </div>
            <span className="font-mono text-[10px] text-neutral-500">Gõ `help` để xem lệnh</span>
          </div>

          <form onSubmit={(e) => void handleRunCli(e)} className="mt-3 flex gap-2">
            <Input
              value={cmdInput}
              onChange={(e) => setCmdInput(e.target.value)}
              placeholder="VD: keygen max 30 5 | grant <id> max 30 | power start | banip 1.2.3.4"
              className="h-9 rounded-xl border-white/10 bg-black/50 font-mono text-xs text-white"
            />
            <Button
              type="submit"
              disabled={busy}
              className="h-9 shrink-0 rounded-xl bg-white px-4 text-xs font-semibold text-black hover:bg-neutral-200"
            >
              Chạy
            </Button>
          </form>

          <div className="mt-3 h-48 space-y-2 overflow-y-auto rounded-xl border border-white/[0.06] bg-black/55 p-3 font-mono text-[11px]">
            {logs.length === 0 ? (
              <div className="text-neutral-500">Console trống. Gõ `help` để bắt đầu.</div>
            ) : (
              logs.map((item, idx) => (
                <div key={idx} className="border-b border-white/[0.05] pb-2 last:border-b-0">
                  <div className="flex items-center justify-between text-neutral-400">
                    <span className="text-sky-400">$ {item.cmd}</span>
                    <span className="text-[10px]">{item.time}</span>
                  </div>
                  <pre
                    className={`mt-1 whitespace-pre-wrap break-words ${
                      item.ok ? "text-emerald-300" : "text-red-400"
                    }`}
                  >
                    {item.out}
                  </pre>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* Bulk Key Generator & Key Vault */}
      <Card className="rounded-2xl border-white/[0.08] bg-[#0e0f14]/90 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <KeyRound className="size-4 text-amber-400" />
            <h3 className="text-base font-semibold text-white">Tạo &amp; Quản Lý License Keys</h3>
          </div>
          {unusedKeys.length > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                void navigator.clipboard.writeText(unusedKeys.map((k) => k.key).join("\n"))
                toast.success(`Đã copy ${unusedKeys.length} key chưa dùng!`)
              }}
              className="h-8 rounded-lg border-white/10 bg-white/[0.03] text-xs"
            >
              <Copy className="mr-1.5 size-3.5" />
              Copy tất cả key trống
            </Button>
          )}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-4">
          <select
            value={keyPlan}
            onChange={(e) => setKeyPlan(e.target.value)}
            className="h-9 rounded-xl border border-white/10 bg-black/40 px-3 text-xs text-white outline-none"
          >
            {KEY_PLANS.map((p) => (
              <option key={p.id} value={p.id} className="bg-[#0e0f14]">
                {p.label}
              </option>
            ))}
          </select>
          <Input
            type="number"
            min={1}
            max={3650}
            value={keyDays}
            onChange={(e) => setKeyDays(e.target.value)}
            placeholder="Số ngày (VD: 30)"
            className="h-9 rounded-xl border-white/10 bg-black/40 text-xs"
          />
          <Input
            type="number"
            min={1}
            max={20}
            value={keyCount}
            onChange={(e) => setKeyCount(e.target.value)}
            placeholder="Số lượng (1-20)"
            className="h-9 rounded-xl border-white/10 bg-black/40 text-xs"
          />
          <Button
            type="button"
            disabled={busy}
            onClick={() => void handleGenerateKeys()}
            className="h-9 rounded-xl bg-white text-xs font-semibold text-black hover:bg-neutral-200"
          >
            Tạo Key hàng loạt
          </Button>
        </div>

        <div className="mt-4 max-h-64 space-y-2 overflow-y-auto pr-1">
          {keys.length === 0 ? (
            <p className="py-4 text-xs text-neutral-500">Chưa có License Key nào được tạo.</p>
          ) : (
            keys.slice(0, 30).map((k) => (
              <div
                key={k.key}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-black/30 px-3 py-2 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <code className="rounded bg-white/[0.06] px-2 py-0.5 font-mono text-white">
                    {k.key}
                  </code>
                  <span className="font-semibold text-sky-400 uppercase">
                    {k.plan === "scale" ? "Max" : k.plan}
                  </span>
                  <span className="text-neutral-400">{k.days} ngày</span>
                  {k.redeemed_by ? (
                    <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-neutral-400">
                      Đã dùng bởi {k.redeemed_by}
                    </span>
                  ) : (
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-400">
                      Còn trống
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      void navigator.clipboard.writeText(k.key)
                      toast.success(`Đã copy ${k.key}`)
                    }}
                    className="h-7 px-2 text-neutral-300 hover:text-white"
                  >
                    <Copy className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    onClick={() => void handleDeleteKey(k.key)}
                    className="h-7 px-2 text-red-400 hover:text-red-300"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  )
}
