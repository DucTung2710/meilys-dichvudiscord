import * as React from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import {
  Activity,
  Ban,
  Bot,
  Check,
  Crown,
  Gift,
  Minus,
  Play,
  Plus,
  Receipt,
  RefreshCw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Square,
  Unlock,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  adminApi,
  type AdminAuditEntry,
  type AdminBotConfig,
  type AdminDdosTelemetry,
  type AdminGiveawayEntry,
  type AdminPaymentOrder,
} from "@/lib/api/admin"
import { useAuth } from "@/lib/auth/context"

const GRANT_PLANS = [
  { id: "lite", label: "Firter (10k · 1 token)" },
  { id: "basic", label: "Basic (25k · 3 token + Cam)" },
  { id: "plus", label: "Plus (50k · 5 token Full)" },
  { id: "scale", label: "Max (100k · 10 token Full)" },
  { id: "group_basic", label: "Nhóm Basic (75k · 12 token)" },
  { id: "group_pro", label: "Nhóm Pro (250k · 20 token)" },
  { id: "addon_accountSlot", label: "+1 Slot Token (20k)" },
  { id: "free", label: "Thu hồi gói (Free)" },
]

const DURATION_PRESETS: Array<{ label: string; value: number | null }> = [
  { label: "7 ngày", value: 7 },
  { label: "30 ngày", value: 30 },
  { label: "90 ngày", value: 90 },
  { label: "365 ngày", value: 365 },
  { label: "Vĩnh viễn", value: null },
]

function StatMini({
  label,
  value,
  sub,
  tone = "neutral",
}: {
  label: string
  value: string | number
  sub: string
  tone?: "neutral" | "emerald" | "amber" | "sky"
}) {
  const accent =
    tone === "emerald"
      ? "text-emerald-400"
      : tone === "amber"
        ? "text-amber-400"
        : tone === "sky"
          ? "text-sky-400"
          : "text-white"
  return (
    <Card className="rounded-2xl border-white/[0.08] bg-[#0e0f14]/90 p-4">
      <div className="font-mono text-[10px] font-semibold tracking-widest text-neutral-400 uppercase">
        {label}
      </div>
      <div className={`mt-2 text-2xl font-bold tracking-tight ${accent}`}>{value}</div>
      <div className="mt-1 text-xs text-neutral-500">{sub}</div>
    </Card>
  )
}

export function AdminKeysAndOrdersSection() {
  const { accessToken, user, refreshUser } = useAuth()
  const [orders, setOrders] = React.useState<AdminPaymentOrder[]>([])
  const [loading, setLoading] = React.useState(true)
  const [targetDiscordId, setTargetDiscordId] = React.useState(user?.discord_id ?? "")
  const [planChoice, setPlanChoice] = React.useState("plus")
  const [grantDays, setGrantDays] = React.useState<number | null>(30)
  const [grantBusy, setGrantBusy] = React.useState(false)
  const [extraSlots, setExtraSlots] = React.useState<number>(user?.extra_slots ?? 0)
  const [slotBusy, setSlotBusy] = React.useState(false)

  React.useEffect(() => {
    setExtraSlots(user?.extra_slots ?? 0)
  }, [user?.extra_slots])

  React.useEffect(() => {
    if (!targetDiscordId && user?.discord_id) {
      setTargetDiscordId(user.discord_id)
    }
  }, [user?.discord_id, targetDiscordId])

  const loadAll = React.useCallback(async () => {
    const token = accessToken()
    if (!token) return
    setLoading(true)
    try {
      const oList = await adminApi.listOrders(token)
      setOrders(oList)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Không thể tải danh sách đơn hàng.")
    } finally {
      setLoading(false)
    }
  }, [accessToken])

  React.useEffect(() => {
    void loadAll()
  }, [loadAll])

  const onGrantPlan = async () => {
    const token = accessToken()
    if (!token) return
    const cleanId = targetDiscordId.trim() || user?.discord_id || ""
    if (!cleanId) {
      toast.error("Vui lòng nhập Discord ID người nhận.")
      return
    }
    setGrantBusy(true)
    try {
      const res = await adminApi.grantPlan(token, {
        discord_id: cleanId,
        plan: planChoice,
        days: grantDays,
      })
      await refreshUser()
      toast.success(
        `Đã cấp gói ${res.plan.toUpperCase()} cho Discord ID ${res.discord_id} (${
          grantDays === null ? "Vĩnh viễn" : `${grantDays} ngày`
        })!`,
      )
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Cấp gói thất bại.")
    } finally {
      setGrantBusy(false)
    }
  }

  const onOrderAction = async (orderId: number, act: "confirm" | "abort") => {
    const token = accessToken()
    if (!token) return
    try {
      if (act === "confirm") {
        await adminApi.confirmOrder(token, orderId)
        toast.success(`Đã duyệt đơn #${orderId} và cộng quyền lợi cho khách!`)
        await refreshUser()
      } else {
        await adminApi.abortOrder(token, orderId)
        toast.info(`Đã hủy đơn #${orderId}.`)
      }
      await loadAll()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Xử lý đơn thất bại.")
    }
  }

  const onSaveSlots = async () => {
    const token = accessToken()
    if (!token || !user) return
    setSlotBusy(true)
    try {
      await adminApi.setExtraSlots(token, user.id, extraSlots)
      await refreshUser()
      toast.success(`Đã cập nhật thêm +${extraSlots} slot tài khoản!`)
    } catch {
      toast.error("Không thể lưu extra slots.")
    } finally {
      setSlotBusy(false)
    }
  }

  const pendingOrders = orders.filter((o) => o.status === "pending").length
  const paidOrders = orders.filter((o) => o.status === "paid").length

  return (
    <div className="flex flex-col gap-6 animate-fade-in">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatMini
          label="Gói hiện tại của bạn"
          value={(user?.plan ?? "free").toUpperCase()}
          sub={user?.plan_expires_at ? `Hết hạn ${user.plan_expires_at.slice(0, 10)}` : "Không giới hạn"}
          tone="emerald"
        />
        <StatMini label="Slot cộng thêm" value={`+${extraSlots}`} sub="20k / slot mua lẻ" tone="sky" />
        <StatMini label="Đơn VietQR chờ duyệt" value={pendingOrders} sub="Cần kiểm tra thanh toán" tone="amber" />
        <StatMini label="Đơn đã hoàn tất" value={paidOrders} sub="Đã cấp plan thành công" />
      </div>

      {/* Direct Plan Grant + Extra Slots */}
      <div className="grid gap-4 lg:grid-cols-[1.4fr_0.9fr]">
        <Card className="rounded-2xl border-white/[0.08] bg-[#0e0f14]/90 p-5">
          <div className="flex items-center gap-2">
            <Crown className="size-4 text-emerald-400" />
            <h3 className="text-base font-semibold text-white">Cấp gói trực tiếp theo Discord ID</h3>
          </div>
          <p className="mt-1 text-xs text-neutral-400">
            Chọn Discord ID người nhận, gói dịch vụ và số ngày sử dụng (hoặc Vĩnh viễn) — đồng bộ ngay lập tức cho cả Web &amp; Bot.
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div>
              <label className="text-[11px] font-semibold tracking-wider text-neutral-400 uppercase">
                Discord ID người nhận
              </label>
              <Input
                type="text"
                value={targetDiscordId}
                onChange={(e) => setTargetDiscordId(e.target.value)}
                placeholder="VD: 1336998398427136043"
                className="mt-1.5 h-9 rounded-xl border-white/10 bg-[#14151c] font-mono text-xs tabular-nums"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold tracking-wider text-neutral-400 uppercase">
                Gói dịch vụ
              </label>
              <select
                value={planChoice}
                onChange={(e) => setPlanChoice(e.target.value)}
                className="mt-1.5 h-9 w-full rounded-xl border border-white/10 bg-[#14151c] px-3 text-xs text-white focus:outline-none"
              >
                {GRANT_PLANS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-semibold tracking-wider text-neutral-400 uppercase">
                Số ngày (trống = Vĩnh viễn)
              </label>
              <Input
                type="number"
                min={1}
                max={3650}
                value={grantDays ?? ""}
                placeholder="Vĩnh viễn"
                onChange={(e) => {
                  const raw = e.target.value.trim()
                  setGrantDays(raw === "" ? null : Math.max(1, Number(raw) || 30))
                }}
                className="mt-1.5 h-9 rounded-xl border-white/10 bg-[#14151c] font-mono text-xs tabular-nums"
              />
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {DURATION_PRESETS.map((preset) => {
              const active = grantDays === preset.value
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setGrantDays(preset.value)}
                  className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    active
                      ? "border-white/30 bg-white text-black"
                      : "border-white/10 bg-white/[0.03] text-neutral-300 hover:bg-white/[0.08] hover:text-white"
                  }`}
                >
                  {preset.label}
                </button>
              )
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <Button
              type="button"
              onClick={() => void onGrantPlan()}
              disabled={grantBusy}
              className="h-9 rounded-xl bg-white px-4 text-xs font-semibold text-black hover:bg-neutral-200"
            >
              <Check className="mr-1.5 size-3.5" />
              {grantBusy ? "Đang cấp gói..." : "Cấp gói ngay"}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void loadAll()}
              className="h-9 rounded-xl border-white/10 text-xs"
            >
              <RefreshCw className={`mr-1.5 size-3.5 ${loading ? "animate-spin" : ""}`} />
              Làm mới
            </Button>
          </div>
        </Card>

        <Card className="rounded-2xl border-white/[0.08] bg-[#0e0f14]/90 p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-white">Cộng/trừ Slot Token phụ</h3>
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-[11px] text-white tabular-nums">
              +{extraSlots} slots
            </span>
          </div>
          <p className="mt-1 text-xs text-neutral-400">
            Cộng trực tiếp slot mua lẻ (20.000đ/slot) cho tài khoản hiện tại mà không cần đổi gói chính.
          </p>
          <div className="mt-5 flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setExtraSlots((s) => Math.max(0, s - 1))}
              className="size-9 rounded-xl border-white/10"
            >
              <Minus className="size-4" />
            </Button>
            <Input
              type="number"
              min={0}
              max={200}
              value={extraSlots}
              onChange={(e) => setExtraSlots(Math.max(0, Number(e.target.value) || 0))}
              className="h-9 rounded-xl border-white/10 bg-[#14151c] text-center font-mono text-sm tabular-nums"
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setExtraSlots((s) => s + 1)}
              className="size-9 rounded-xl border-white/10"
            >
              <Plus className="size-4" />
            </Button>
            <Button
              type="button"
              disabled={slotBusy}
              onClick={() => void onSaveSlots()}
              className="h-9 rounded-xl bg-white px-4 text-xs font-semibold text-black hover:bg-neutral-200"
            >
              Lưu
            </Button>
          </div>
        </Card>
      </div>

      {/* VietQR Orders */}
      <Card className="rounded-2xl border-white/[0.08] bg-[#0e0f14]/90 p-5">
        <div className="flex items-center gap-2">
          <Receipt className="size-4 text-sky-400" />
          <h3 className="text-base font-semibold text-white">Đơn thanh toán VietQR ({orders.length})</h3>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.08] text-neutral-400">
                <th className="py-2.5 pr-4 font-semibold">Mã chuyển khoản</th>
                <th className="px-3 py-2.5 font-semibold">Gói / Tiện ích</th>
                <th className="px-3 py-2.5 font-semibold">Số tiền</th>
                <th className="px-3 py-2.5 font-semibold">Trạng thái</th>
                <th className="py-2.5 pl-3 text-right font-semibold">Duyệt nhanh</th>
              </tr>
            </thead>
            <tbody>
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-neutral-500">
                    Chưa có đơn hàng VietQR nào được tạo.
                  </td>
                </tr>
              ) : (
                orders.map((o) => (
                  <tr key={o.id} className="border-b border-white/[0.05]">
                    <td className="py-2.5 pr-4 font-mono font-semibold text-white">{o.code}</td>
                    <td className="px-3 py-2.5">{o.plan} · {o.months} tháng</td>
                    <td className="px-3 py-2.5 font-mono text-emerald-300">
                      {o.amount_vnd.toLocaleString("vi-VN")}đ
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                          o.status === "paid"
                            ? "bg-emerald-500/15 text-emerald-400"
                            : o.status === "pending"
                              ? "bg-amber-500/15 text-amber-400"
                              : "bg-white/10 text-neutral-400"
                        }`}
                      >
                        {o.status}
                      </span>
                    </td>
                    <td className="py-2.5 pl-3 text-right">
                      {o.status === "pending" ? (
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => void onOrderAction(o.id, "confirm")}
                            className="h-7 rounded-lg bg-emerald-500 px-2.5 text-[11px] font-semibold text-black hover:bg-emerald-400"
                          >
                            <Check className="mr-1 size-3" /> Duyệt
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => void onOrderAction(o.id, "abort")}
                            className="h-7 rounded-lg text-[11px] text-red-400 hover:bg-red-500/10"
                          >
                            Hủy
                          </Button>
                        </div>
                      ) : (
                        <span className="text-neutral-500">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}

export function AdminBotAndSecuritySection() {
  const { accessToken } = useAuth()
  const { t } = useTranslation()
  const [config, setConfig] = React.useState<AdminBotConfig>({
    welcomeChannelId: null,
    welcomeRoleId: null,
    welcomeMessage: "",
    antiRaidMode: "normal",
    logChannelId: null,
    vouchChannelId: null,
    prefix: "at",
  })
  const [giveaways, setGiveaways] = React.useState<AdminGiveawayEntry[]>([])
  const [audit, setAudit] = React.useState<AdminAuditEntry[]>([])
  const [ddos, setDdos] = React.useState<AdminDdosTelemetry | null>(null)
  const [ddosLoading, setDdosLoading] = React.useState(false)
  const [blockIpInput, setBlockIpInput] = React.useState("")
  const [blockReasonInput, setBlockReasonInput] = React.useState("manual_admin_block")
  const [blockDurationSec, setBlockDurationSec] = React.useState("3600")
  const [blockBusy, setBlockBusy] = React.useState(false)
  const [unblockingIp, setUnblockingIp] = React.useState<string | null>(null)
  const [saving, setSaving] = React.useState(false)
  const [fleetBusy, setFleetBusy] = React.useState(false)

  const loadData = React.useCallback(async () => {
    const token = accessToken()
    if (!token) return
    setDdosLoading(true)
    try {
      const [botRes, auditRes, ddosRes] = await Promise.all([
        adminApi.getBotConfig(token),
        adminApi.getAuditLogs(token),
        adminApi.getDdosStats(token).catch(() => null),
      ])
      setConfig(botRes.config)
      setGiveaways(botRes.giveaways)
      setAudit(auditRes)
      if (ddosRes) setDdos(ddosRes)
    } catch {
      toast.error("Không thể tải cấu hình Bot & Audit Logs.")
    } finally {
      setDdosLoading(false)
    }
  }, [accessToken])

  const onRefreshDdos = async () => {
    const token = accessToken()
    if (!token) return
    setDdosLoading(true)
    try {
      const ddosRes = await adminApi.getDdosStats(token)
      setDdos(ddosRes)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Không thể tải thống kê DDoS Shield.")
    } finally {
      setDdosLoading(false)
    }
  }

  const onManualBlockIp = async (e: React.FormEvent) => {
    e.preventDefault()
    const token = accessToken()
    const cleanIp = blockIpInput.trim()
    if (!token || !cleanIp) {
      toast.error("Vui lòng nhập địa chỉ IP cần chặn.")
      return
    }
    setBlockBusy(true)
    try {
      const dur = Math.max(10, Number(blockDurationSec) || 3600)
      await adminApi.blockIp(token, cleanIp, blockReasonInput.trim() || "manual_admin_block", dur)
      toast.success(`Đã chặn IP ${cleanIp} trong ${dur}s`)
      setBlockIpInput("")
      await onRefreshDdos()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Chặn IP thất bại.")
    } finally {
      setBlockBusy(false)
    }
  }

  const onUnblockIp = async (ip: string) => {
    const token = accessToken()
    if (!token) return
    setUnblockingIp(ip)
    try {
      await adminApi.unblockIp(token, ip)
      toast.success(`Đã gỡ chặn IP ${ip}`)
      await onRefreshDdos()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gỡ chặn IP thất bại.")
    } finally {
      setUnblockingIp(null)
    }
  }

  React.useEffect(() => {
    void loadData()
  }, [loadData])

  const onSaveConfig = async (next: Partial<AdminBotConfig> = config) => {
    const token = accessToken()
    if (!token) return
    setSaving(true)
    try {
      const res = await adminApi.patchBotConfig(token, next)
      setConfig(res.config)
      toast.success("Đã đồng bộ cấu hình sang Discord Bot!")
    } catch {
      toast.error("Lưu cấu hình Bot thất bại.")
    } finally {
      setSaving(false)
    }
  }

  const onFleetPower = async (action: "start" | "stop") => {
    const token = accessToken()
    if (!token) return
    setFleetBusy(true)
    try {
      const res = await adminApi.powerAll(token, action)
      toast.success(
        action === "stop"
          ? `Đã dừng khẩn cấp ${res.affected} selfbot!`
          : `Đã khởi động ${res.affected} selfbot!`,
      )
      await loadData()
    } catch {
      toast.error("Không thể điều khiển hàng loạt.")
    } finally {
      setFleetBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-6 animate-fade-in">
      {/* Global Fleet Kill Switch + Anti-Raid Quick Switch */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="rounded-2xl border-white/[0.08] bg-[#0e0f14]/90 p-5">
          <div className="flex items-center gap-2">
            <Activity className="size-4 text-emerald-400" />
            <h3 className="text-base font-semibold text-white">Điều khiển Fleet toàn hệ thống</h3>
          </div>
          <p className="mt-1 text-xs text-neutral-400">
            Bật hoặc ngắt kết nối Gateway khẩn cấp toàn bộ Selfbot đang chạy trên hệ thống ngay lập tức.
          </p>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <Button
              type="button"
              disabled={fleetBusy}
              onClick={() => void onFleetPower("start")}
              className="h-9 gap-1.5 rounded-xl bg-emerald-500 px-4 text-xs font-semibold text-black hover:bg-emerald-400"
            >
              <Play className="size-3.5" /> Khởi động tất cả Selfbot
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={fleetBusy}
              onClick={() => void onFleetPower("stop")}
              className="h-9 gap-1.5 rounded-xl px-4 text-xs font-semibold"
            >
              <Square className="size-3.5" /> Tắt khẩn cấp toàn bộ
            </Button>
          </div>
        </Card>

        <Card className="rounded-2xl border-white/[0.08] bg-[#0e0f14]/90 p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {config.antiRaidMode === "lockdown" ? (
                <ShieldAlert className="size-4 text-red-400" />
              ) : (
                <ShieldCheck className="size-4 text-emerald-400" />
              )}
              <h3 className="text-base font-semibold text-white">Lá chắn Anti-Raid / DDoS Shield</h3>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                config.antiRaidMode === "lockdown"
                  ? "bg-red-500/15 text-red-400"
                  : "bg-emerald-500/15 text-emerald-400"
              }`}
            >
              {config.antiRaidMode}
            </span>
          </div>
          <p className="mt-1 text-xs text-neutral-400">
            Đồng bộ trực tiếp với lệnh `at antiraid` / `/antiraid` và bảng Components V2 trên Discord Bot.
          </p>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <Button
              type="button"
              size="sm"
              disabled={saving}
              onClick={() => void onSaveConfig({ ...config, antiRaidMode: "normal" })}
              variant={config.antiRaidMode === "normal" ? "default" : "outline"}
              className="h-9 rounded-xl text-xs"
            >
              Chế độ Bình thường (Auto)
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={saving}
              onClick={() => void onSaveConfig({ ...config, antiRaidMode: "lockdown" })}
              variant={config.antiRaidMode === "lockdown" ? "destructive" : "outline"}
              className="h-9 rounded-xl text-xs"
            >
              Bật Lockdown chống Raid
            </Button>
          </div>
        </Card>
      </div>

      {/* Anti-DDoS & Edge Rate-Limit Shield */}
      <Card className="rounded-2xl border-white/[0.08] bg-[#0e0f14]/90 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Shield className="mt-0.5 size-4 shrink-0 text-emerald-400" />
            <div>
              <h3 className="text-base font-semibold text-white">
                {t("adminDdos.title", { defaultValue: "Anti-DDoS & Edge Rate-Limit Shield" })}
              </h3>
              <p className="mt-0.5 text-xs text-neutral-400">
                {t("adminDdos.subtitle", {
                  defaultValue: "Giám sát rate-limit theo IP, tự động chặn burst flood, thống kê PoW và quản lý danh sách IP bị chặn.",
                })}
              </p>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={ddosLoading}
            onClick={() => void onRefreshDdos()}
            className="h-8 rounded-xl border-white/10 text-xs"
          >
            <RefreshCw className={`mr-1.5 size-3.5 ${ddosLoading ? "animate-spin" : ""}`} />
            {t("adminDdos.refresh", { defaultValue: "Làm mới Shield" })}
          </Button>
        </div>

        {/* Hairline metric ledger */}
        <div className="mt-4 grid grid-cols-2 divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.08] bg-black/25 sm:grid-cols-5 sm:divide-x sm:divide-y-0">
          <div className="px-3.5 py-2.5">
            <div className="text-[11px] font-medium text-neutral-400">
              {t("adminDdos.totalRequests", { defaultValue: "Tổng Request API" })}
            </div>
            <div className="mt-1 font-mono text-lg font-semibold text-white tabular-nums">
              {ddos ? ddos.totalRequests.toLocaleString() : "—"}
            </div>
          </div>
          <div className="px-3.5 py-2.5">
            <div className="text-[11px] font-medium text-neutral-400">
              {t("adminDdos.rateLimited", { defaultValue: "Bị giới hạn (429)" })}
            </div>
            <div className="mt-1 font-mono text-lg font-semibold text-amber-400 tabular-nums">
              {ddos ? ddos.rateLimitedCount.toLocaleString() : "—"}
            </div>
          </div>
          <div className="px-3.5 py-2.5">
            <div className="text-[11px] font-medium text-neutral-400">
              {t("adminDdos.blockedRequests", { defaultValue: "Đã chặn (403)" })}
            </div>
            <div className="mt-1 font-mono text-lg font-semibold text-red-400 tabular-nums">
              {ddos ? ddos.blockedRequestsCount.toLocaleString() : "—"}
            </div>
          </div>
          <div className="px-3.5 py-2.5">
            <div className="text-[11px] font-medium text-neutral-400">
              {t("adminDdos.powVerified", { defaultValue: "PoW Hợp lệ" })}
            </div>
            <div className="mt-1 font-mono text-lg font-semibold text-emerald-400 tabular-nums">
              {ddos ? ddos.powVerifiedCount.toLocaleString() : "—"}
            </div>
          </div>
          <div className="col-span-2 px-3.5 py-2.5 sm:col-span-1">
            <div className="text-[11px] font-medium text-neutral-400">
              {t("adminDdos.activeIps", { defaultValue: "IP hoạt động (15p)" })}
            </div>
            <div className="mt-1 font-mono text-lg font-semibold text-sky-400 tabular-nums">
              {ddos ? ddos.activeIpCount.toLocaleString() : "—"}
            </div>
          </div>
        </div>

        {/* Manual IP Block form */}
        <form onSubmit={(e) => void onManualBlockIp(e)} className="mt-4 grid gap-2.5 sm:grid-cols-[1.2fr_1.2fr_0.7fr_auto]">
          <Input
            type="text"
            value={blockIpInput}
            onChange={(e) => setBlockIpInput(e.target.value)}
            placeholder={t("adminDdos.ipPlaceholder", { defaultValue: "Nhập IP (VD: 203.0.113.10)" })}
            className="h-9 rounded-xl border-white/10 bg-[#14151c] font-mono text-xs tabular-nums"
          />
          <Input
            type="text"
            value={blockReasonInput}
            onChange={(e) => setBlockReasonInput(e.target.value)}
            placeholder={t("adminDdos.reasonPlaceholder", { defaultValue: "Lý do chặn" })}
            className="h-9 rounded-xl border-white/10 bg-[#14151c] text-xs"
          />
          <Input
            type="number"
            min={10}
            max={2592000}
            value={blockDurationSec}
            onChange={(e) => setBlockDurationSec(e.target.value)}
            placeholder="3600s"
            aria-label="Duration seconds"
            className="h-9 rounded-xl border-white/10 bg-[#14151c] font-mono text-xs tabular-nums"
          />
          <Button
            type="submit"
            variant="destructive"
            disabled={blockBusy || !blockIpInput.trim()}
            className="h-9 rounded-xl px-4 text-xs font-semibold"
          >
            <Ban className="mr-1.5 size-3.5" />
            {blockBusy
              ? t("adminDdos.blocking", { defaultValue: "Đang chặn..." })
              : t("adminDdos.blockBtn", { defaultValue: "Chặn IP" })}
          </Button>
        </form>

        {/* Blocked IPs Table */}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.08] text-neutral-400">
                <th className="py-2 pr-3 font-semibold">{t("adminDdos.colIp", { defaultValue: "Địa chỉ IP" })}</th>
                <th className="px-3 py-2 font-semibold">{t("adminDdos.colReason", { defaultValue: "Lý do" })}</th>
                <th className="px-3 py-2 font-semibold">{t("adminDdos.colHits", { defaultValue: "Lượt chạm" })}</th>
                <th className="px-3 py-2 font-semibold">{t("adminDdos.colExpires", { defaultValue: "Hết hạn" })}</th>
                <th className="py-2 pl-3 text-right font-semibold">{t("adminDdos.colAction", { defaultValue: "Thao tác" })}</th>
              </tr>
            </thead>
            <tbody>
              {!ddos || ddos.blockedIps.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-5 text-center text-neutral-500">
                    {t("adminDdos.emptyBlocked", {
                      defaultValue: "Chưa có IP nào bị chặn. Bộ lọc rate-limit đa tầng và PoW HMAC đang bảo vệ hệ thống.",
                    })}
                  </td>
                </tr>
              ) : (
                ddos.blockedIps.map((entry) => (
                  <tr key={entry.ip} className="border-b border-white/[0.05]">
                    <td className="py-2.5 pr-3 font-mono font-semibold text-white tabular-nums">{entry.ip}</td>
                    <td className="px-3 py-2.5 font-mono text-[11px] text-amber-300">{entry.reason}</td>
                    <td className="px-3 py-2.5 font-mono text-neutral-300 tabular-nums">{entry.hits}</td>
                    <td className="px-3 py-2.5 font-mono text-[11px] text-neutral-400 tabular-nums">
                      {new Date(entry.expiresAt).toLocaleString()}
                    </td>
                    <td className="py-2.5 pl-3 text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={unblockingIp === entry.ip}
                        onClick={() => void onUnblockIp(entry.ip)}
                        className="h-7 rounded-lg border-white/15 px-2.5 text-[11px]"
                      >
                        <Unlock className="mr-1 size-3" />
                        {t("adminDdos.unblockBtn", { defaultValue: "Gỡ chặn" })}
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Bot Config (Prefix at + Channels + Components V2) */}
      <Card className="rounded-2xl border-white/[0.08] bg-[#0e0f14]/90 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bot className="size-4 text-sky-400" />
            <h3 className="text-base font-semibold text-white">
              Cấu hình Discord Support Bot (Components V2 · Prefix <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-sky-300">at</code>)
            </h3>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void loadData()}
            className="h-8 rounded-xl border-white/10 text-xs"
          >
            <RefreshCw className="mr-1.5 size-3.5" /> Tải lại
          </Button>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="text-[11px] font-semibold text-neutral-400 uppercase">Prefix Lệnh</label>
            <Input
              value={config.prefix ?? "at"}
              onChange={(e) => setConfig((c) => ({ ...c, prefix: e.target.value || "at" }))}
              className="mt-1 h-9 rounded-xl border-white/10 bg-[#14151c] font-mono text-xs"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-neutral-400 uppercase">Welcome Channel ID</label>
            <Input
              value={config.welcomeChannelId ?? ""}
              onChange={(e) => setConfig((c) => ({ ...c, welcomeChannelId: e.target.value || null }))}
              placeholder="ID kênh chào mừng..."
              className="mt-1 h-9 rounded-xl border-white/10 bg-[#14151c] font-mono text-xs"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-neutral-400 uppercase">Log Ticket Channel ID</label>
            <Input
              value={config.logChannelId ?? ""}
              onChange={(e) => setConfig((c) => ({ ...c, logChannelId: e.target.value || null }))}
              placeholder="ID kênh log transcript..."
              className="mt-1 h-9 rounded-xl border-white/10 bg-[#14151c] font-mono text-xs"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-neutral-400 uppercase">Vouch Channel ID</label>
            <Input
              value={config.vouchChannelId ?? ""}
              onChange={(e) => setConfig((c) => ({ ...c, vouchChannelId: e.target.value || null }))}
              placeholder="ID kênh báo kích hoạt key..."
              className="mt-1 h-9 rounded-xl border-white/10 bg-[#14151c] font-mono text-xs"
            />
          </div>
        </div>

        <div className="mt-3">
          <label className="text-[11px] font-semibold text-neutral-400 uppercase">Tin nhắn Welcome mặc định</label>
          <Input
            value={config.welcomeMessage}
            onChange={(e) => setConfig((c) => ({ ...c, welcomeMessage: e.target.value }))}
            className="mt-1 h-9 rounded-xl border-white/10 bg-[#14151c] text-xs"
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-neutral-500">
            Giveaways đang lưu: <strong className="text-white">{giveaways.length}</strong> · Hỗ trợ đồng thời Slash (`/help`) &amp; Prefix (`at help`).
          </span>
          <Button
            type="button"
            disabled={saving}
            onClick={() => void onSaveConfig()}
            className="h-9 rounded-xl bg-white px-4 text-xs font-semibold text-black hover:bg-neutral-200"
          >
            {saving ? "Đang lưu..." : "Lưu cấu hình Bot"}
          </Button>
        </div>
      </Card>

      {/* Giveaways + Audit Log Stream */}
      <div className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
        <Card className="rounded-2xl border-white/[0.08] bg-[#0e0f14]/90 p-5">
          <div className="flex items-center gap-2">
            <Gift className="size-4 text-amber-400" />
            <h3 className="text-base font-semibold text-white">Giveaway từ Bot</h3>
          </div>
          <div className="mt-3 flex flex-col gap-2">
            {giveaways.length === 0 ? (
              <p className="py-4 text-xs text-neutral-500">
                Chưa có Giveaway nào. Dùng `at gstart 10 1 Nitro` hoặc `/gstart` trên Discord.
              </p>
            ) : (
              giveaways.slice(0, 6).map((gw) => (
                <div
                  key={gw.id}
                  className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-black/30 px-3 py-2.5 text-xs"
                >
                  <div>
                    <div className="font-semibold text-white">{gw.prize}</div>
                    <div className="text-[11px] text-neutral-400">
                      {gw.entrants.length} người tham gia · {gw.winnersCount} giải
                    </div>
                  </div>
                  <span
                    className={
                      gw.ended
                        ? "rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-neutral-300"
                        : "rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-400"
                    }
                  >
                    {gw.ended ? "Đã kết thúc" : "Đang chạy"}
                  </span>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="rounded-2xl border-white/[0.08] bg-[#0e0f14]/90 p-5">
          <h3 className="text-base font-semibold text-white">Nhật ký Audit toàn hệ thống</h3>
          <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1">
            {audit.length === 0 ? (
              <p className="py-4 text-xs text-neutral-500">Chưa có log hoạt động nào.</p>
            ) : (
              audit.slice(0, 20).map((entry) => (
                <div
                  key={`${entry.id}-${entry.created_at}`}
                  className="flex items-start justify-between gap-3 rounded-xl border border-white/[0.06] bg-black/30 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] text-sky-400 uppercase">{entry.source}</span>
                      <span className="truncate font-semibold text-white">{entry.scope}</span>
                    </div>
                    <div className="mt-0.5 truncate text-neutral-300">
                      {entry.message || entry.action}
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-[10px] text-neutral-500">
                    {new Date(entry.created_at).toLocaleTimeString("vi-VN")}
                  </span>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  )
}
