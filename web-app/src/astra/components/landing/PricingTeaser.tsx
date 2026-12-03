
import Link from "@/astra/next/link";
import { m } from "framer-motion";
import { ArrowRight, KeyRound, Sparkles, Users } from "lucide-react";
import { ScrollReveal } from "@/astra/components/ui/ScrollReveal";
import { useLanguage } from "@/astra/lib/i18n";
import { cn } from "@/astra/lib/cn";

const TIER_PREVIEWS = [
  { name: "Free", price: "0đ", tokens: "1 Token", featured: false },
  { name: "Luna", price: "35k", tokens: "2 Token", featured: false },
  { name: "Terra", price: "55k", tokens: "4 Token", featured: true },
  { name: "Sol", price: "80k", tokens: "6 Token", featured: false },
];

export function PricingTeaser() {
  const { lang } = useLanguage();

  return (
    <section id="pricing" className="scroll-mt-20 py-20">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <ScrollReveal>
          <div className="mono-card relative overflow-hidden rounded-3xl border-white/20 p-7 sm:p-10">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/70 to-transparent"
            />

            <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-lg">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-zinc-200">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  <span>
                    {lang === "vi"
                      ? "Gói Cá nhân & Gói Nhóm"
                      : "Solo & Group Plans"}
                  </span>
                </span>
                <h2 className="mt-4 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  {lang === "vi"
                    ? "Từ Free 1 Token đến Gói Nhóm 50 Token"
                    : "From Free 1 Token to Group 50 Tokens"}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  {lang === "vi"
                    ? "Hỗ trợ đầy đủ gói Cá nhân (Free–Max), gói Nhóm (150k–300k · 20–50 Token) và mua lẻ thêm Token chỉ 10k/Token."
                    : "Choose from Solo plans (Free–Max), Group plans (150k–300k · 20–50 Tokens), or add extra Tokens anytime at 10k/Token."}
                </p>
              </div>

              <Link
                href="/pricing"
                prefetch
                className="group relative inline-flex shrink-0 items-center gap-2 overflow-hidden rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#050505] shadow-[0_0_24px_rgba(255,255,255,0.2)] transition-all duration-200 hover:scale-[1.03] hover:bg-zinc-200 active:scale-[0.98]"
              >
                <span
                  aria-hidden="true"
                  className="animate-btn-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-black/15 to-transparent opacity-0 group-hover:opacity-100"
                />
                <span className="relative z-10">
                  {lang === "vi"
                    ? "Xem chi tiết Bảng giá"
                    : "View Full Pricing"}
                </span>
                <ArrowRight
                  className="relative z-10 h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {TIER_PREVIEWS.map((tier, idx) => (
                <m.div
                  key={tier.name}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  whileHover={{ y: -4 }}
                  transition={{
                    duration: 0.35,
                    delay: idx * 0.06,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className={cn(
                    "rounded-2xl border p-4 transition-colors",
                    tier.featured
                      ? "border-white/40 bg-white/[0.08] shadow-[0_0_30px_rgba(255,255,255,0.08)]"
                      : "border-white/10 bg-black/50 hover:border-white/25"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-zinc-300">
                      {tier.name}
                    </span>
                    {tier.featured && (
                      <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-[#050505]">
                        Hot
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-2xl font-bold text-white">
                    {tier.price}
                  </p>
                  <p className="mt-1 inline-flex items-center gap-1.5 font-mono text-[11px] text-zinc-300">
                    <KeyRound className="h-3 w-3" aria-hidden="true" />
                    <span>{tier.tokens}</span>
                  </p>
                </m.div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/45 px-4 py-3 text-xs text-zinc-300">
              <span className="inline-flex items-center gap-2">
                <Users className="h-3.5 w-3.5 text-white" aria-hidden="true" />
                <span>
                  {lang === "vi"
                    ? "Gói Nhóm: Plus 20 Token (150k) · Pro 35 Token (250k) · Max 50 Token (300k)"
                    : "Group Plans: Plus 20 Tokens (150k) · Pro 35 Tokens (250k) · Max 50 Tokens (300k)"}
                </span>
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] text-emerald-300">
                  {lang === "vi"
                    ? "Giảm đến 25% khi đăng ký 3–12 tháng"
                    : "Save up to 25% on 3–12 month plans"}
                </span>
                <span className="rounded-full border border-white/15 bg-white/[0.05] px-2.5 py-0.5 font-mono text-[11px] text-white">
                  +1 Token = 10k
                </span>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
