import { useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { toast } from "sonner"
import { ArrowLeft, ArrowUpRight, Check, Minus, Sparkles } from "lucide-react"

import { ObsidianAuroraBackdrop } from "@/components/obsidian-aurora-backdrop"
import { LanguageSwitcher } from "@/components/language-switcher"
import { Button } from "@/components/ui/button"
import { CheckoutDialog } from "@/components/payment/checkout-dialog"
import type { CreateOrderBody } from "@/lib/api/payment"
import { useAuth } from "@/lib/auth/context"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { walletApi } from "@/lib/api/wallet"
import { cn } from "@/lib/utils"

type BillingCycle = {
  months: number
  label: string
  discount: number
}

// Meilys sells each plan for 30 days at a time, so there is one billing cycle.
const CYCLES: BillingCycle[] = [{ months: 1, label: "30 ngày", discount: 0 }]

type SuperPlan = {
  id: "free" | "pluna" | "pterra" | "psol"
  name: string
  price: number
  tagline: string
  popular?: boolean
  slots: number
  scenes: string
  statuses: string
  poolTokens: string
  mediaMb: string
  quest: string
  highlights: string[]
}

const SUPER_PLANS: SuperPlan[] = [
  {
    id: "free",
    name: "Free",
    price: 0,
    tagline: "Trải nghiệm miễn phí Auto Quest nhận Orbs & Decor.",
    slots: 1,
    scenes: "—",
    statuses: "—",
    poolTokens: "—",
    mediaMb: "—",
    quest: "Thủ công",
    highlights: [
      "1 Token Slot miễn phí vĩnh viễn",
      "Chạy Auto Quest thủ công nhận Orbs & Decor",
      "Truy cập Dashboard Studio",
    ],
  },
  {
    id: "pluna",
    name: "Luna",
    price: 35_000,
    tagline: "Gói tiêu chuẩn gọn nhẹ cho nhu cầu cá nhân 24/7.",
    slots: 2,
    scenes: "1 scene",
    statuses: "5 status",
    poolTokens: "10 tokens",
    mediaMb: "10 MB",
    quest: "Tự động 24h",
    highlights: [
      "2 Token Slots chạy song song",
      "1 Scene Rich Presence + 56+ biến động",
      "5 dòng Custom Status & Lyric Sync",
      "Voice Camping, Video Stream & Huy hiệu",
      "Lịch Auto Quest 24h · 10 MB Kho ảnh",
    ],
  },
  {
    id: "pterra",
    name: "Terra",
    price: 55_000,
    popular: true,
    tagline: "Cân bằng nhất cho đa tài khoản & đa scene xoay vòng.",
    slots: 4,
    scenes: "3 scenes",
    statuses: "15 status",
    poolTokens: "20 tokens",
    mediaMb: "20 MB",
    quest: "Tự động 24h",
    highlights: [
      "4 Token Slots chạy song song",
      "3 Scenes Rich Presence (xoay vòng / đồng thời)",
      "15 dòng Custom Status & Lyric Sync",
      "Đầy đủ Voice, Stream, Huy hiệu, Auto Chat/Reply",
      "20 MB Kho ảnh · 20 Multi-Chat tokens",
    ],
  },
  {
    id: "psol",
    name: "Sol",
    price: 80_000,
    tagline: "Hiệu năng cao nhất cho power-user & quản lý nhiều acc.",
    slots: 6,
    scenes: "5 scenes",
    statuses: "25 status",
    poolTokens: "30 tokens",
    mediaMb: "30 MB",
    quest: "Tự động 24h",
    highlights: [
      "6 Token Slots chạy song song",
      "5 Scenes Rich Presence song song",
      "25 dòng Custom Status & Lyric Sync",
      "Ưu tiên node độ trễ thấp 24/7",
      "30 MB Kho ảnh · 30 Multi-Chat tokens",
    ],
  },
]

const COMPARE_ROWS: { label: string; values: (string | boolean)[] }[] = [
  { label: "Số Token Slot đồng thời", values: ["1 slot", "2 slots", "4 slots", "6 slots"] },
  { label: "Rich Presence (Scene / Slot)", values: [false, "1 scene", "3 scenes", "5 scenes"] },
  { label: "Custom Status & Lyric Sync", values: [false, "5 dòng", "15 dòng", "25 dòng"] },
  { label: "Treo Voice (Mic / Loa / Cam / Live)", values: [false, true, true, true] },
  { label: "Video Stream trực tiếp vào Voice", values: [false, true, true, true] },
  { label: "Auto Quest (Orbs & Avatar Decor)", values: ["Thủ công", "Lịch 24h", "Lịch 24h", "Lịch 24h"] },
  { label: "Huy hiệu Discord (5000h+ / 100+ game)", values: [false, true, true, true] },
  { label: "Auto Chat / Auto Reply Mention", values: [false, true, true, true] },
  { label: "Multi Chat (Token Pool)", values: [false, "10 tokens", "20 tokens", "30 tokens"] },
  { label: "Kho ảnh riêng (Media CDN)", values: [false, "10 MB", "20 MB", "30 MB"] },
]

function formatVnd(n: number) {
  return n.toLocaleString("vi-VN") + "đ"
}

export default function PricingPage() {
  const [cycleIdx, setCycleIdx] = useState(0)
  const cycle = CYCLES[cycleIdx]
  const navigate = useNavigate()
  const { status: authStatus, refreshUser } = useAuth()
  const [orderBody, setOrderBody] = useState<CreateOrderBody | null>(null)
  const [balance, setBalance] = useState<number | null>(null)
  const [balancePlan, setBalancePlan] = useState<SuperPlan | null>(null)
  const [paying, setPaying] = useState(false)
  useEffect(() => {
    if (authStatus === "authed") walletApi.get().then((w) => setBalance(w.balance), () => setBalance(null))
  }, [authStatus])
  const payWithBalance = async () => {
    if (!balancePlan) return
    setPaying(true)
    try {
      const result = await walletApi.buyPlan(balancePlan.id)
      setBalance(result.balance)
      toast.success(`Đã mua gói ${balancePlan.name} bằng số dư`)
      setBalancePlan(null)
      void refreshUser()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Không mua được gói.")
    } finally {
      setPaying(false)
    }
  }
  const choosePlan = (plan: SuperPlan) => {
    if (plan.price === 0) return navigate("/select")
    if (authStatus !== "authed") return navigate("/login")
    setOrderBody({ plan: plan.id, months: cycle.months, amount_vnd: plan.price * cycle.months })
  }

  return (
    <div className="relative min-h-screen overflow-x-clip bg-black text-zinc-50">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-65"
        style={{
          maskImage: "radial-gradient(ellipse 90% 80% at 50% 25%, black 35%, transparent 100%)",
          WebkitMaskImage: "radial-gradient(ellipse 90% 80% at 50% 25%, black 35%, transparent 100%)",
        }}
      >
        <ObsidianAuroraBackdrop contained intensity="subtle" />
      </div>

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-black/75 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5 md:px-8">
          <div className="flex items-center gap-4">
            <Link to="/" className="flex items-center gap-2.5">
              <img
                src="/superutils-logo.png"
                alt="Meilys"
                className="size-7 rounded-full object-cover ring-1 ring-white/15"
              />
              <span className="font-mono text-base font-bold tracking-tight text-white">
                meilys<span className="text-emerald-400">.</span>
              </span>
            </Link>
            <Link
              to="/"
              className="hidden items-center gap-1 text-xs text-zinc-400 transition-colors hover:text-white sm:inline-flex"
            >
              <ArrowLeft className="size-3.5" /> Trang chủ
            </Link>
          </div>

          <div className="flex items-center gap-2.5">
            <LanguageSwitcher />
            <Link
              to="/select"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-white px-3.5 text-xs font-semibold text-black transition-colors hover:bg-zinc-200"
            >
              Mở Dashboard <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-24">
        {/* Title + Billing Cycle Toggle */}
        <div className="text-center">
          <span className="su-champagne-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-semibold uppercase">
            <Sparkles className="size-3" /> Bảng giá minh bạch Meilys
          </span>
          <h1 className="mt-4 text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Bắt đầu miễn phí, nâng cấp khi bạn cần.
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm text-zinc-400 sm:text-base">
            Tất cả gói trả phí đều mở khóa trọn bộ hệ sinh thái Discord Cloud 24/7 — không phụ phí ẩn.
          </p>

          <div className="mt-7 flex flex-col items-center gap-3">
            {/* Billing Cycle Switcher */}
            {CYCLES.length > 1 && (
            <div className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] p-1">
            {CYCLES.map((c, idx) => {
              const active = idx === cycleIdx
              return (
                <button
                  key={c.months}
                  type="button"
                  onClick={() => setCycleIdx(idx)}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                    active
                      ? "bg-white text-black"
                      : "text-zinc-400 hover:text-white",
                  )}
                >
                  <span>{c.label}</span>
                  {c.discount > 0 && (
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold",
                        active
                          ? "bg-emerald-500/20 text-emerald-800"
                          : "bg-[#e4d4b7]/15 text-[#e4d4b7]",
                      )}
                    >
                      -{Math.round(c.discount * 100)}%
                    </span>
                  )}
                </button>
              )
            })}
            </div>
            )}
          </div>
        </div>

        <div key="pricing-personal" className="su-tab-enter mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {SUPER_PLANS.map((plan) => {
            const perMonth = Math.round(plan.price * (1 - cycle.discount))
            const total = perMonth * cycle.months
            return (
              <div
                key={plan.id}
                className={cn(
                  "relative flex flex-col rounded-2xl p-6 transition-all",
                  plan.popular
                    ? "su-champagne-card border bg-[#111219]/95"
                    : "border border-white/[0.08] bg-[#0b0c10]/85 hover:border-white/[0.16]",
                )}
              >
                {plan.popular && (
                  <span className="su-champagne-pill absolute -top-3 left-6 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase">
                    Phổ biến nhất
                  </span>
                )}

                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-white">{plan.name}</h2>
                  <span className="font-mono text-[11px] text-zinc-400">
                    {plan.slots} slot{plan.slots > 1 ? "s" : ""}
                  </span>
                </div>

                <div className="mt-3 flex items-baseline gap-1.5">
                  <span className="font-mono text-3xl font-bold text-white">
                    {formatVnd(perMonth)}
                  </span>
                  <span className="text-xs text-zinc-400">
                    {plan.price === 0 ? "/ mãi mãi" : "/ tháng"}
                  </span>
                </div>
                {plan.price > 0 && cycle.months > 1 && (
                  <div className="mt-1 font-mono text-[11px] text-[#e4d4b7]">
                    Tổng {cycle.months} tháng: {formatVnd(total)}
                  </div>
                )}

                <p className="mt-2.5 text-xs leading-relaxed text-zinc-400">
                  {plan.tagline}
                </p>

                <ul className="mt-5 flex-1 space-y-2.5 border-t border-white/[0.07] pt-5 text-xs text-zinc-300">
                  {plan.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2">
                      <Check
                        className={cn(
                          "mt-0.5 size-3.5 shrink-0",
                          plan.popular ? "text-[#e4d4b7]" : "text-emerald-400",
                        )}
                      />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>

                <Button
                  className={cn(
                    "mt-6 h-10 w-full rounded-xl text-xs font-semibold",
                    plan.popular
                      ? "bg-white text-black hover:bg-zinc-200"
                      : "border border-white/12 bg-white/[0.06] text-white hover:bg-white/[0.12]",
                  )}
                  onClick={() => choosePlan(plan)}
                >
                  {plan.price === 0 ? "Dùng gói Free" : `Chọn gói ${plan.name}`}
                </Button>
                {plan.price > 0 && balance !== null && balance >= plan.price && (
                  <button
                    type="button"
                    onClick={() => setBalancePlan(plan)}
                    className="mt-2 text-xs text-zinc-400 underline-offset-2 hover:text-white hover:underline"
                  >
                    Trả bằng số dư ({formatVnd(balance)})
                  </button>
                )}
              </div>
            )
          })}
        </div>

        {/* Comparison Table */}
        <section className="mt-20">
          <div className="mb-6">
            <h2 className="text-2xl font-bold tracking-tight text-white">
              So sánh chi tiết giới hạn từng gói
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              Hỗ trợ thanh toán tự động qua VietQR (SePay) và thẻ cào ngay trong Dashboard.
            </p>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#0b0c10]/85">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.08] text-zinc-400">
                  <th className="px-5 py-4 font-medium">Tính năng</th>
                  {SUPER_PLANS.map((p) => (
                    <th
                      key={p.id}
                      className={cn(
                        "px-4 py-4 text-center font-semibold",
                        p.popular ? "text-[#e4d4b7]" : "text-white",
                      )}
                    >
                      {p.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {COMPARE_ROWS.map((row) => (
                  <tr key={row.label} className="hover:bg-white/[0.02]">
                    <td className="px-5 py-3.5 text-zinc-300">{row.label}</td>
                    {row.values.map((val, i) => (
                      <td key={i} className="px-4 py-3.5 text-center">
                        {typeof val === "boolean" ? (
                          val ? (
                            <Check className="mx-auto size-4 text-emerald-400" />
                          ) : (
                            <Minus className="mx-auto size-4 text-zinc-600" />
                          )
                        ) : (
                          <span className="font-mono text-zinc-200">{val}</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
      <ConfirmDialog
        open={balancePlan !== null}
        onOpenChange={(open) => { if (!open) setBalancePlan(null) }}
        title={balancePlan ? `Mua gói ${balancePlan.name} bằng số dư?` : ""}
        description={balancePlan && balance !== null ? `Trừ ${formatVnd(balancePlan.price)} từ ví (còn ${formatVnd(balance - balancePlan.price)}). Thời hạn gói được cộng thêm 30 ngày.` : ""}
        confirmLabel="Thanh toán"
        busy={paying}
        onConfirm={() => void payWithBalance()}
      />
      <CheckoutDialog open={orderBody !== null} onOpenChange={(open) => { if (!open) setOrderBody(null) }} orderBody={orderBody} />
    </div>
  )
}
