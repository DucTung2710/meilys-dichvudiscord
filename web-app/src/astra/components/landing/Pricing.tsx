
import { useEffect, useState, type PointerEvent } from "react";
import { useRouter, useSearchParams } from "@/astra/next/navigation";
import {
  AnimatePresence,
  m,
  useMotionValue,
  useSpring,
} from "framer-motion";
import { ArrowRight, Check, KeyRound, Sparkles } from "lucide-react";
import { CheckoutDialog } from "@/components/payment/checkout-dialog";
import type { CreateOrderBody } from "@/lib/api/payment";
import { useAuthSession } from "@/astra/lib/auth-client";
import { loginUrl } from "@/astra/lib/meilys";
import { useLanguage } from "@/astra/lib/i18n";
import {
  BILLING_CYCLES,
  formatKPrice,
  PERSONAL_TO_CHECKOUT,
  type BillingCycle,
} from "@/astra/lib/plans";
import { cn } from "@/astra/lib/cn";

interface PricingPlan {
  id: string;
  name: string;
  monthlyPriceK: number;
  periodVi: string;
  periodEn: string;
  tokens: string;
  badgeVi?: string;
  badgeEn?: string;
  featured?: boolean;
  premium?: boolean;
  descVi: string;
  descEn: string;
  featuresVi: string[];
  featuresEn: string[];
  ctaVi: string;
  ctaEn: string;
}

// Real Meilys plans (src/web/plans.ts): 30 days each, paid by SePay QR or wallet balance.
const PERSONAL_PLANS: PricingPlan[] = [
  {
    id: "free",
    name: "Free",
    monthlyPriceK: 0,
    periodVi: "/ mãi mãi",
    periodEn: "/ forever",
    tokens: "1 Token",
    descVi: "Dùng thử Auto Quest miễn phí.",
    descEn: "Try Auto Quest for free.",
    featuresVi: ["1 Token Discord", "Auto Quest 24/7", "Không gồm Rich Presence"],
    featuresEn: ["1 Discord Token", "Auto Quest 24/7", "Rich Presence not included"],
    ctaVi: "Bắt đầu Free",
    ctaEn: "Start Free",
  },
  {
    id: "basic",
    name: "Luna",
    monthlyPriceK: 35,
    periodVi: "/ 30 ngày",
    periodEn: "/ 30 days",
    tokens: "2 Token",
    descVi: "Rich Presence 24/7 cho 2 tài khoản.",
    descEn: "24/7 Rich Presence for 2 accounts.",
    featuresVi: ["2 Token Discord", "1 RPC chạy cùng lúc / token", "5 dòng Custom Status xoay vòng", "10MB ảnh tải lên"],
    featuresEn: ["2 Discord Tokens", "1 live RPC per token", "5 rotating Custom Status lines", "10MB uploads"],
    ctaVi: "Chọn gói Luna",
    ctaEn: "Choose Luna",
  },
  {
    id: "plus",
    name: "Terra",
    monthlyPriceK: 55,
    periodVi: "/ 30 ngày",
    periodEn: "/ 30 days",
    tokens: "4 Token",
    badgeVi: "Phổ biến",
    badgeEn: "Popular",
    featured: true,
    descVi: "Xoay vòng nhiều RPC cho creator.",
    descEn: "Rotate several RPCs for creators.",
    featuresVi: ["4 Token Discord", "3 RPC xoay vòng / token", "15 dòng Custom Status", "20MB ảnh tải lên"],
    featuresEn: ["4 Discord Tokens", "3 rotating RPCs per token", "15 Custom Status lines", "20MB uploads"],
    ctaVi: "Chọn gói Terra",
    ctaEn: "Choose Terra",
  },
  {
    id: "max",
    name: "Sol",
    monthlyPriceK: 80,
    periodVi: "/ 30 ngày",
    periodEn: "/ 30 days",
    tokens: "6 Token",
    badgeVi: "Cao cấp",
    badgeEn: "Max Power",
    premium: true,
    descVi: "Đầy đủ nhất cho nhiều tài khoản.",
    descEn: "The full set for many accounts.",
    featuresVi: ["6 Token Discord", "5 RPC xoay vòng / token", "25 dòng Custom Status", "30MB ảnh tải lên"],
    featuresEn: ["6 Discord Tokens", "5 rotating RPCs per token", "25 Custom Status lines", "30MB uploads"],
    ctaVi: "Nâng cấp Sol",
    ctaEn: "Upgrade to Sol",
  },
];

function PricingCard({
  plan,
  onChoose,
  billingCycle,
  index,
  lang,
}: {
  plan: PricingPlan;
  onChoose: (planId: string) => void;
  billingCycle: BillingCycle;
  index: number;
  lang: "vi" | "en";
}) {
  const rotateXRaw = useMotionValue(0);
  const rotateYRaw = useMotionValue(0);
  const rotateX = useSpring(rotateXRaw, { stiffness: 260, damping: 24 });
  const rotateY = useSpring(rotateYRaw, { stiffness: 260, damping: 24 });

  const isPaid = plan.monthlyPriceK > 0;
  const isDiscounted = isPaid && billingCycle.months > 1;
  const discountedMonthlyK = isPaid
    ? plan.monthlyPriceK * (1 - billingCycle.discountPct / 100)
    : 0;
  const totalK = discountedMonthlyK * billingCycle.months;
  const savedK = plan.monthlyPriceK * billingCycle.months - totalK;

  const displayPrice = formatKPrice(discountedMonthlyK);
  const originalPrice = formatKPrice(plan.monthlyPriceK);
  const badge = lang === "vi" ? plan.badgeVi : plan.badgeEn;
  const features = lang === "vi" ? plan.featuresVi : plan.featuresEn;

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    event.currentTarget.style.setProperty("--mx", `${x}px`);
    event.currentTarget.style.setProperty("--my", `${y}px`);

    const px = (x / Math.max(rect.width, 1) - 0.5) * 2;
    const py = (y / Math.max(rect.height, 1) - 0.5) * 2;
    rotateYRaw.set(px * 4);
    rotateXRaw.set(-py * 4);
  };

  const handlePointerLeave = () => {
    rotateXRaw.set(0);
    rotateYRaw.set(0);
  };

  return (
    <m.div
      initial={{ opacity: 0, y: 24, filter: "blur(4px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{
        duration: 0.45,
        delay: index * 0.07,
        ease: [0.22, 1, 0.36, 1],
      }}
      style={{ perspective: 900 }}
      className="group/card relative flex"
    >
      <m.div
        style={{ rotateX, rotateY }}
        whileHover={{ y: -8 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        className="relative flex w-full"
      >
        {plan.featured && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-[1.5px] overflow-hidden rounded-[17px]"
          >
            <div
              className="animate-pricing-border absolute -inset-[80%] opacity-85 transition-opacity duration-300 group-hover/card:opacity-100"
              style={{
                background:
                  "conic-gradient(from 0deg, transparent 0deg, transparent 220deg, rgba(255,255,255,0.45) 300deg, #ffffff 345deg, transparent 360deg)",
              }}
            />
          </div>
        )}

        <article
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          className={cn(
            "mono-card relative flex w-full flex-col justify-between overflow-hidden rounded-2xl p-6 transition-colors duration-300",
            plan.featured
              ? "border-transparent bg-[#0a0a0d]/95 shadow-[0_24px_75px_rgba(255,255,255,0.14)]"
              : plan.premium
                ? "border-white/25 bg-[#09090c]/90 shadow-[0_18px_55px_rgba(255,255,255,0.08)] hover:border-white/50"
                : "hover:border-white/30"
          )}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover/card:opacity-100"
            style={{
              background:
                "radial-gradient(280px circle at var(--mx, 50%) var(--my, 20%), rgba(255,255,255,0.13), transparent 65%)",
            }}
          />

          {(plan.featured || plan.premium) && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/80 to-transparent"
            />
          )}

          <div className="relative z-10">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-white">{plan.name}</h2>
              {badge && (
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                    plan.featured
                      ? "bg-white text-[#050505] shadow-[0_0_16px_rgba(255,255,255,0.35)]"
                      : "border border-white/25 bg-white/10 text-white"
                  )}
                >
                  {plan.featured && (
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                  )}
                  <span>{badge}</span>
                </span>
              )}
            </div>

            <div className="mt-5">
              <div className="flex h-11 items-baseline gap-2 overflow-hidden">
                {isDiscounted && (
                  <span className="font-mono text-sm text-zinc-500 line-through">
                    {originalPrice}
                  </span>
                )}
                <AnimatePresence mode="wait">
                  <m.span
                    key={`${plan.id}-${billingCycle.months}`}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    className="text-3xl font-bold tracking-tight text-white tabular-nums sm:text-4xl"
                  >
                    {displayPrice}
                  </m.span>
                </AnimatePresence>
                <span className="text-xs text-zinc-400">
                  {lang === "vi" ? plan.periodVi : plan.periodEn}
                </span>
              </div>

              <div className="mt-1 min-h-[18px] text-[11px] font-mono">
                {isDiscounted ? (
                  <span className="text-emerald-300">
                    {lang === "vi"
                      ? `Tổng ${formatKPrice(totalK)} cho ${billingCycle.months} tháng · Tiết kiệm ${formatKPrice(savedK)}`
                      : `Total ${formatKPrice(totalK)} for ${billingCycle.months} mo · Save ${formatKPrice(savedK)}`}
                  </span>
                ) : isPaid ? (
                  <span className="text-zinc-500">
                    {lang === "vi"
                      ? "Thanh toán 1 tháng linh hoạt"
                      : "Flexible 1-month billing"}
                  </span>
                ) : (
                  <span className="text-zinc-500">
                    {lang === "vi"
                      ? "Miễn phí trọn đời 1 Token"
                      : "Free forever for 1 Token"}
                  </span>
                )}
              </div>
            </div>

            <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 font-mono text-xs text-white transition-colors duration-200 group-hover/card:border-white/40 group-hover/card:bg-white/[0.12]">
              <KeyRound
                className="h-3.5 w-3.5 text-zinc-200"
                aria-hidden="true"
              />
              <span>{plan.tokens}</span>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-zinc-400">
              {lang === "vi" ? plan.descVi : plan.descEn}
            </p>

            <div className="my-5 h-px bg-white/10" />

            <ul className="space-y-2.5">
              {features.map((feat) => (
                <li
                  key={feat}
                  className="flex items-start gap-2 text-xs leading-relaxed text-zinc-300 transition-colors duration-200 group-hover/card:text-zinc-100"
                >
                  <Check
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-white"
                    aria-hidden="true"
                  />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative z-10 mt-7">
            <button
              type="button"
              onClick={() => onChoose(plan.id)}
              className={cn(
                "group relative inline-flex w-full items-center justify-center gap-1.5 overflow-hidden rounded-full px-4 py-2.5 text-xs font-semibold transition-all duration-200 active:scale-[0.98]",
                plan.featured
                  ? "bg-white text-[#050505] shadow-[0_0_24px_rgba(255,255,255,0.22)] hover:bg-zinc-200"
                  : plan.premium
                    ? "border border-white/35 bg-white/10 text-white hover:bg-white hover:text-[#050505]"
                    : "border border-white/20 bg-white/[0.04] text-white hover:border-white/40 hover:bg-white/10"
              )}
            >
              <span
                aria-hidden="true"
                className="animate-btn-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/35 to-transparent opacity-0 group-hover:opacity-100"
              />
              <span className="relative z-10">
                {lang === "vi" ? plan.ctaVi : plan.ctaEn}
              </span>
              <ArrowRight
                className="relative z-10 h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </button>
          </div>
        </article>
      </m.div>
    </m.div>
  );
}

export function Pricing() {
  const { lang } = useLanguage();
  const searchParams = useSearchParams();
  const router = useRouter();
  const session = useAuthSession();
  const selectedCycle = BILLING_CYCLES[0];
  const [checkoutPlan, setCheckoutPlan] = useState<string | null>(null);

  const choose = (planId: string) => {
    if (planId === "free") {
      router.push(session ? "/select" : "/login");
      return;
    }
    if (!session) {
      window.location.href = loginUrl(`/pricing?checkout=${encodeURIComponent(planId)}`);
      return;
    }
    setCheckoutPlan(planId);
  };

  // Coming back from Discord sign-in with a plan picked: open its checkout.
  const checkoutParam = searchParams.get("checkout");
  useEffect(() => {
    if (session && checkoutParam && checkoutParam in PERSONAL_TO_CHECKOUT) setCheckoutPlan(checkoutParam);
  }, [session, checkoutParam]);

  const plan = PERSONAL_PLANS.find((item) => item.id === checkoutPlan);
  const orderBody: CreateOrderBody | null = plan
    ? {
        plan: PERSONAL_TO_CHECKOUT[plan.id as keyof typeof PERSONAL_TO_CHECKOUT],
        months: 1,
        amount_vnd: plan.monthlyPriceK * 1000,
      }
    : null;

  return (
    <section className="pb-16 pt-4">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PERSONAL_PLANS.map((item, idx) => (
            <PricingCard
              key={item.id}
              plan={item}
              onChoose={choose}
              billingCycle={selectedCycle}
              index={idx}
              lang={lang}
            />
          ))}
        </div>
      </div>
      <CheckoutDialog
        open={orderBody !== null}
        onOpenChange={(open) => {
          if (!open) setCheckoutPlan(null);
        }}
        orderBody={orderBody}
      />
    </section>
  );
}
