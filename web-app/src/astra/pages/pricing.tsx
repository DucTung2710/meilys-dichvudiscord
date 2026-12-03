
import { Suspense } from "react";
import Link from "@/astra/next/link";
import { m } from "framer-motion";
import { ArrowLeft, Sparkles } from "lucide-react";
import { Navbar } from "@/astra/components/landing/Navbar";
import { Pricing } from "@/astra/components/landing/Pricing";
import { PricingComparison } from "@/astra/components/pricing/PricingComparison";
import { Footer } from "@/astra/components/landing/Footer";
import { useLanguage } from "@/astra/lib/i18n";

export default function PricingPage() {
  const { lang } = useLanguage();

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="flex-1">
        <section className="pt-12 pb-6 sm:pt-16">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
            <m.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="mb-6 flex justify-center"
            >
              <Link
                href="/"
                prefetch
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-white/35 hover:bg-white/10 hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{lang === "vi" ? "Quay lại Trang chủ" : "Back to Home"}</span>
              </Link>
            </m.div>

            <m.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.45,
                delay: 0.06,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/60 px-3.5 py-1 font-mono text-[11px] uppercase tracking-wider text-zinc-200 backdrop-blur-md"
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>
                {lang === "vi" ? "Bảng giá dichvudiscord.xyz" : "dichvudiscord.xyz Pricing"}
              </span>
            </m.div>

            <m.h1
              initial={{ opacity: 0, y: 20, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{
                duration: 0.55,
                delay: 0.12,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="mt-5 text-4xl font-bold tracking-tight text-white sm:text-5xl"
            >
              {lang === "vi"
                ? "Chọn gói Token phù hợp với bạn"
                : "Choose the Right Token Plan"}
            </m.h1>

            <m.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.5,
                delay: 0.18,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-zinc-400 sm:text-base"
            >
              {lang === "vi"
                ? "Từ Free (Auto Quest) tới Sol 6 Token. Mỗi gói 30 ngày, thanh toán bằng số dư ví."
                : "From Free (Auto Quest) up to Sol with 6 Tokens. Every plan lasts 30 days, paid from your wallet."}
            </m.p>
          </div>
        </section>

        <Suspense
          fallback={
            <div className="mx-auto max-w-6xl px-4 py-12 text-center text-xs text-zinc-400">
              Loading plans...
            </div>
          }
        >
          <Pricing />
        </Suspense>
        <PricingComparison />
      </main>

      <Footer />
    </div>
  );
}
