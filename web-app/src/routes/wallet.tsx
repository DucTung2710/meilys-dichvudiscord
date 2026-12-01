import * as React from "react"
import { Link } from "react-router-dom"
import { toast } from "sonner"
import { ArrowLeft, Check, Copy, CreditCard, Gift as GiftIcon, Loader2, QrCode, Wallet as WalletIcon } from "lucide-react"

import { GiftList } from "@/components/gift-list"
import { QrCanvas } from "@/components/payment/qr-canvas"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { giftApi, type Gift } from "@/lib/api/gift"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ApiError } from "@/lib/api/client"
import {
  CARD_TELCOS,
  walletApi,
  type CardFee,
  type DepositOrder,
  type Wallet,
  type WalletEntry,
} from "@/lib/api/wallet"
import { cn } from "@/lib/utils"

const DEPOSIT_PRESETS = [20_000, 50_000, 100_000, 200_000]
const MIN_DEPOSIT = 10_000
const POLL_MS = 3_000

const vnd = (n: number) => n.toLocaleString("vi-VN") + "đ"
const errorText = (e: unknown, fallback: string) => (e instanceof ApiError || e instanceof Error ? e.message : fallback)

const STATUS_LABEL: Record<WalletEntry["status"], string> = {
  pending: "Đang chờ",
  paid: "Thành công",
  expired: "Hết hạn",
  failed: "Thất bại",
  debit: "Đã trừ",
}
const STATUS_TONE: Record<WalletEntry["status"], string> = {
  pending: "text-amber-300",
  paid: "text-emerald-300",
  expired: "text-zinc-500",
  failed: "text-red-300",
  debit: "text-zinc-300",
}

function CopyValue({ value }: { value: string }) {
  const [copied, setCopied] = React.useState(false)
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard?.writeText(value)
        setCopied(true)
        window.setTimeout(() => setCopied(false), 1500)
      }}
      className="inline-flex items-center gap-1 text-xs text-zinc-400 transition-colors hover:text-white"
      aria-label={`Sao chép ${value}`}
    >
      {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
    </button>
  )
}

function Panel({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-white/[0.08] bg-[#0b0c10]/85 p-6">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
        {icon}
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  )
}

function DepositPanel({ enabled, onPaid }: { enabled: boolean; onPaid: () => void }) {
  const [amount, setAmount] = React.useState(50_000)
  const [busy, setBusy] = React.useState(false)
  const [order, setOrder] = React.useState<DepositOrder | null>(null)
  const [status, setStatus] = React.useState<WalletEntry["status"] | null>(null)

  // Poll the wallet history until this deposit leaves "pending".
  React.useEffect(() => {
    if (!order || status !== "pending") return
    const id = window.setInterval(async () => {
      const wallet = await walletApi.get().catch(() => null)
      const entry = wallet?.history.find((item) => item.id === order.id)
      if (!entry || entry.status === "pending") return
      setStatus(entry.status)
      if (entry.status === "paid") {
        toast.success(`Đã nạp ${vnd(order.amount)} vào ví`)
        onPaid()
      }
    }, POLL_MS)
    return () => window.clearInterval(id)
  }, [order, status, onPaid])

  const create = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      const created = await walletApi.deposit(amount)
      setOrder(created)
      setStatus("pending")
    } catch (err) {
      toast.error(errorText(err, "Không tạo được mã nạp tiền."))
    } finally {
      setBusy(false)
    }
  }

  if (!enabled) return <p className="text-xs text-zinc-400">Chuyển khoản ngân hàng đang tạm tắt.</p>

  if (order) {
    return (
      <div className="grid gap-5 sm:grid-cols-[auto_1fr]">
        <QrCanvas content={order.qr_image} className="max-w-[200px]" />
        <dl className="space-y-2.5 text-xs">
          {[
            ["Chủ tài khoản", order.account_name || "—"],
            ["Số tài khoản", order.account_number],
            ["Số tiền", vnd(order.amount)],
            ["Nội dung chuyển khoản", order.invoice],
          ].map(([label, value]) => (
            <div key={label} className="flex items-center justify-between gap-3 border-b border-white/[0.06] pb-2">
              <dt className="text-zinc-400">{label}</dt>
              <dd className="flex items-center gap-2 font-mono text-white">
                {value}
                {label !== "Chủ tài khoản" && <CopyValue value={label === "Số tiền" ? String(order.amount) : value} />}
              </dd>
            </div>
          ))}
          <p className={cn("pt-1 font-medium", STATUS_TONE[status ?? "pending"])} role="status" aria-live="polite">
            {status === "pending" ? (
              <span className="inline-flex items-center gap-1.5">
                <Loader2 className="size-3.5 animate-spin" /> Đang chờ chuyển khoản, giữ đúng nội dung để được cộng tự động.
              </span>
            ) : (
              STATUS_LABEL[status ?? "pending"]
            )}
          </p>
          <Button
            type="button"
            variant="ghost"
            onClick={() => { setOrder(null); setStatus(null) }}
            className="h-8 rounded-lg px-3 text-xs text-zinc-300 hover:bg-white/[0.08] hover:text-white"
          >
            {status === "pending" ? "Đóng, mã vẫn còn hiệu lực" : "Tạo mã nạp khác"}
          </Button>
        </dl>
      </div>
    )
  }

  return (
    <form onSubmit={create} className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {DEPOSIT_PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => setAmount(preset)}
            className={cn(
              "rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors",
              amount === preset ? "border-white bg-white text-black" : "border-white/12 text-zinc-300 hover:border-white/30",
            )}
          >
            {vnd(preset)}
          </button>
        ))}
      </div>
      <label className="block text-xs text-zinc-400">
        Số tiền khác (tối thiểu {vnd(MIN_DEPOSIT)})
        <Input
          type="number"
          inputMode="numeric"
          min={MIN_DEPOSIT}
          step={1000}
          value={amount}
          onChange={(e) => setAmount(Math.floor(Number(e.target.value) || 0))}
          className="mt-1.5 h-10 rounded-xl border-white/12 bg-black/45 font-mono text-sm text-white"
        />
      </label>
      <Button
        type="submit"
        disabled={busy || amount < MIN_DEPOSIT}
        className="h-10 w-full rounded-xl bg-white text-xs font-semibold text-black hover:bg-zinc-200"
      >
        {busy ? <Loader2 className="size-4 animate-spin" /> : `Tạo mã QR nạp ${vnd(amount)}`}
      </Button>
    </form>
  )
}

function CardPanel({ enabled, onDone }: { enabled: boolean; onDone: () => void }) {
  const [fees, setFees] = React.useState<CardFee[] | null>(null)
  const [telco, setTelco] = React.useState<string>(CARD_TELCOS[0])
  const [amount, setAmount] = React.useState(0)
  const [serial, setSerial] = React.useState("")
  const [code, setCode] = React.useState("")
  const [busy, setBusy] = React.useState(false)

  React.useEffect(() => {
    if (enabled) walletApi.cardFees().then(setFees, () => setFees([]))
  }, [enabled])

  const values = (fees ?? []).filter((fee) => fee.telco === telco)
  const selected = values.find((fee) => fee.value === amount)
  React.useEffect(() => {
    if (fees && !values.some((fee) => fee.value === amount)) setAmount(values[0]?.value ?? 0)
  }, [fees, telco]) // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      const result = await walletApi.card({ telco, amount, serial: serial.trim(), code: code.trim() })
      if (result.status === "failed") toast.error(result.message || "Thẻ bị từ chối.")
      else toast.success(result.status === "paid" ? "Nạp thẻ thành công" : "Đã gửi thẻ, đang chờ nhà mạng xác nhận")
      if (result.status !== "failed") { setSerial(""); setCode("") }
      onDone()
    } catch (err) {
      toast.error(errorText(err, "Không gửi được thẻ."))
    } finally {
      setBusy(false)
    }
  }

  if (!enabled) return <p className="text-xs text-zinc-400">Nạp thẻ cào đang tạm tắt.</p>

  const field = "mt-1.5 h-10 w-full rounded-xl border border-white/12 bg-black/45 px-3 font-mono text-sm text-white"
  return (
    <form onSubmit={submit} className="space-y-3.5">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-xs text-zinc-400">
          Nhà mạng
          <select value={telco} onChange={(e) => setTelco(e.target.value)} className={field}>
            {CARD_TELCOS.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label className="block text-xs text-zinc-400">
          Mệnh giá
          <select value={amount} onChange={(e) => setAmount(Number(e.target.value))} className={field} disabled={!values.length}>
            {values.length ? values.map((fee) => <option key={fee.value} value={fee.value}>{vnd(fee.value)}</option>) : <option>{fees === null ? "Đang tải bảng phí…" : "Không có mệnh giá"}</option>}
          </select>
        </label>
      </div>
      <label className="block text-xs text-zinc-400">
        Serial
        <Input value={serial} onChange={(e) => setSerial(e.target.value)} autoComplete="off" className="mt-1.5 h-10 rounded-xl border-white/12 bg-black/45 font-mono text-sm text-white" />
      </label>
      <label className="block text-xs text-zinc-400">
        Mã thẻ
        <Input value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" className="mt-1.5 h-10 rounded-xl border-white/12 bg-black/45 font-mono text-sm text-white" />
      </label>
      {selected && (
        <p className="text-xs text-zinc-400">
          Phí {selected.fees}% · ví nhận <b className="font-mono text-emerald-300">{vnd(selected.receive)}</b>. Chọn sai mệnh giá có thể mất thẻ.
        </p>
      )}
      <Button
        type="submit"
        disabled={busy || !selected || !serial.trim() || !code.trim()}
        className="h-10 w-full rounded-xl bg-white text-xs font-semibold text-black hover:bg-zinc-200"
      >
        {busy ? <Loader2 className="size-4 animate-spin" /> : "Gửi thẻ"}
      </Button>
    </form>
  )
}

const GIFT_PLANS = [
  { id: "pluna", name: "Luna", price: 35_000 },
  { id: "pterra", name: "Terra", price: 55_000 },
  { id: "psol", name: "Sol", price: 80_000 },
]

function GiftPanel({ balance, onBought }: { balance: number; onBought: () => void }) {
  const [gifts, setGifts] = React.useState<Gift[] | null>(null)
  const [plan, setPlan] = React.useState(GIFT_PLANS[0])
  const [confirming, setConfirming] = React.useState(false)
  const [busy, setBusy] = React.useState(false)
  const requestId = React.useRef<string | null>(null)

  const load = React.useCallback(() => {
    giftApi.list().then(setGifts, () => setGifts([]))
  }, [])
  React.useEffect(load, [load])

  const buy = async () => {
    setBusy(true)
    // One id per purchase attempt so a retry after a network error is not charged twice.
    requestId.current ??= crypto.randomUUID()
    try {
      const result = await giftApi.buy(plan.id, requestId.current)
      requestId.current = null
      setConfirming(false)
      await navigator.clipboard?.writeText(result.url).catch(() => {})
      toast.success(`Đã mua Gift ${plan.name}. Link đã được sao chép.`)
      load()
      onBought()
    } catch (e) {
      toast.error(errorText(e, "Không mua được Gift."))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-zinc-400">
        Mua gói bằng số dư ví và nhận một link để gửi bạn bè. Bạn bè đăng nhập Discord là nhận được gói 30 ngày; mỗi link chỉ dùng được một lần.
      </p>
      <div className="flex flex-wrap items-end gap-3">
        <label className="block text-xs text-zinc-400">
          Gói
          <select
            value={plan.id}
            onChange={(e) => setPlan(GIFT_PLANS.find((p) => p.id === e.target.value) ?? GIFT_PLANS[0])}
            className="mt-1.5 block h-10 rounded-xl border border-white/12 bg-black/45 px-3 text-sm text-white"
          >
            {GIFT_PLANS.map((p) => <option key={p.id} value={p.id}>{p.name} · {vnd(p.price)}</option>)}
          </select>
        </label>
        <Button
          type="button"
          onClick={() => setConfirming(true)}
          disabled={balance < plan.price}
          className="h-10 rounded-xl bg-white px-5 text-xs font-semibold text-black hover:bg-zinc-200"
        >
          {balance < plan.price ? "Số dư không đủ" : "🎁 Mua Link Gift"}
        </Button>
      </div>
      {gifts === null ? <p className="text-xs text-zinc-400">Đang tải…</p> : <GiftList gifts={gifts} />}
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Mua Link Gift ${plan.name}?`}
        description={`Trừ ${vnd(plan.price)} từ ví (còn ${vnd(balance - plan.price)}). Bạn nhận một link tặng gói ${plan.name} 30 ngày.`}
        confirmLabel="Mua Gift"
        busy={busy}
        onConfirm={() => void buy()}
      />
    </div>
  )
}

export default function WalletPage() {
  const [wallet, setWallet] = React.useState<Wallet | null>(null)
  const [error, setError] = React.useState<string | null>(null)

  const refresh = React.useCallback(() => {
    walletApi.get().then((value) => { setWallet(value); setError(null) }, (e) => setError(errorText(e, "Không tải được ví.")))
  }, [])
  React.useEffect(refresh, [refresh])

  return (
    <div className="relative min-h-screen bg-black text-zinc-50">
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-black/75 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-5 md:px-8">
          <Link to="/select" className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white">
            <ArrowLeft className="size-3.5" /> Dashboard
          </Link>
          <Link to="/pricing" className="text-xs font-semibold text-white hover:underline">
            Xem bảng giá
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-5 px-5 py-10 md:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#0b0c10]/85 p-6">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">Số dư ví Meilys</p>
            <p className="mt-1 font-mono text-4xl font-bold text-white">{wallet ? vnd(wallet.balance) : "…"}</p>
          </div>
          <p className="max-w-xs text-xs text-zinc-400">
            Dùng số dư để mua hoặc gia hạn gói ở trang Bảng giá, hoặc mua Link Gift tặng bạn bè.
          </p>
        </div>
        {error && <p role="alert" className="rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-2 text-xs text-red-300">{error}</p>}

        {wallet && (
          <div className="grid gap-5 lg:grid-cols-2">
            <Panel title="Chuyển khoản (VietQR)" icon={<QrCode className="size-4 text-zinc-400" />}>
              <DepositPanel enabled={wallet.sepay} onPaid={refresh} />
            </Panel>
            <Panel title="Thẻ cào" icon={<CreditCard className="size-4 text-zinc-400" />}>
              <CardPanel enabled={wallet.card2k} onDone={refresh} />
            </Panel>
          </div>
        )}

        {wallet && (
          <Panel title="Tặng bạn bè (Link Gift)" icon={<GiftIcon className="size-4 text-zinc-400" />}>
            <GiftPanel balance={wallet.balance} onBought={refresh} />
          </Panel>
        )}

        <Panel title="Lịch sử giao dịch" icon={<WalletIcon className="size-4 text-zinc-400" />}>
          {!wallet?.history.length ? (
            <p className="text-xs text-zinc-400">Chưa có giao dịch.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-xs">
                <thead className="text-zinc-500">
                  <tr>
                    <th className="pb-2 font-medium">Thời gian</th>
                    <th className="pb-2 font-medium">Loại</th>
                    <th className="pb-2 font-medium">Nội dung</th>
                    <th className="pb-2 text-right font-medium">Số tiền</th>
                    <th className="pb-2 text-right font-medium">Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {wallet.history.map((item) => (
                    <tr key={item.id} className="border-t border-white/[0.06]">
                      <td className="py-2 text-zinc-400">{new Date(item.created_at).toLocaleString("vi-VN")}</td>
                      <td className="py-2 text-zinc-300">{item.kind === "plan" ? "Mua gói (QR)" : item.kind === "debit" ? "Trừ ví" : item.provider === "card2k" ? "Thẻ cào" : "Nạp tiền"}</td>
                      <td className="py-2 font-mono text-zinc-300">{item.invoice}</td>
                      <td className={cn("py-2 text-right font-mono", item.amount < 0 ? "text-zinc-300" : "text-white")}>{(item.kind === "topup" ? "+" : "") + vnd(item.amount)}</td>
                      <td className={cn("py-2 text-right", STATUS_TONE[item.status])} title={item.message ?? undefined}>{STATUS_LABEL[item.status]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </main>
    </div>
  )
}
