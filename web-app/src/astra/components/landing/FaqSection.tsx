
import { useState } from "react";
import Link from "@/astra/next/link";
import { AnimatePresence, m } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { DiscordIcon } from "@/astra/components/ui/DiscordIcon";
import { ScrollReveal } from "@/astra/components/ui/ScrollReveal";
import { useLanguage } from "@/astra/lib/i18n";

export function FaqSection() {
  const { lang } = useLanguage();
  const [openId, setOpenId] = useState<string | null>("safe");

  const faqItems =
    lang === "vi"
      ? [
          {
            id: "safe",
            question: "Token của tôi được dùng thế nào?",
            answer:
              "Token chỉ được gửi tới server Meilys qua HTTPS để chạy Rich Presence, Custom Status và Auto Quest cho đúng tài khoản đó. Bạn gỡ token bất cứ lúc nào ở trang /select. Lưu ý: dùng token tài khoản (selfbot) là trái điều khoản của Discord, hãy cân nhắc.",
          },
          {
            id: "browser",
            question: "Có cần mở trình duyệt hay bật máy liên tục không?",
            answer:
              "Không. Sau khi bật trên Dashboard, mọi thứ chạy trên server 24/7 kể cả khi bạn tắt máy.",
          },
          {
            id: "mobile",
            question: "Tôi chỉnh trên điện thoại được không?",
            answer: "Được. Dashboard chạy trên mọi trình duyệt, thay đổi được lưu lên server ngay.",
          },
        ]
      : [
          {
            id: "safe",
            question: "How is my token used?",
            answer:
              "Your token is sent only to the Meilys server over HTTPS to run Rich Presence, Custom Status and Auto Quest for that account. Remove it anytime on /select. Note: using an account token (selfbot) is against Discord's Terms, so weigh the risk.",
          },
          {
            id: "browser",
            question: "Do I need to keep my browser or PC on?",
            answer: "No. Once switched on in the dashboard, everything runs on our servers 24/7.",
          },
          {
            id: "mobile",
            question: "Can I edit from my phone?",
            answer: "Yes. The dashboard works in any browser and saves to the server right away.",
          },
        ];

  return (
    <section id="faq" className="scroll-mt-20 py-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <ScrollReveal className="mx-auto max-w-2xl text-center">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-zinc-400">
            FAQ
          </p>
          <h2 className="mt-2.5 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {lang === "vi" ? "Câu hỏi thường gặp" : "Frequently Asked Questions"}
          </h2>
        </ScrollReveal>

        <div className="mt-10 space-y-3">
          {faqItems.map((item, idx) => {
            const isOpen = openId === item.id;
            const panelId = `faq-panel-${item.id}`;
            return (
              <ScrollReveal key={item.id} delay={idx * 0.05}>
                <div className="mono-card overflow-hidden rounded-xl transition-colors hover:border-white/25">
                  <h3>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenId(isOpen ? null : item.id)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium text-white transition-colors hover:bg-white/[0.03] sm:text-base"
                    >
                      <span>{item.question}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200 ${
                          isOpen ? "rotate-180 text-white" : ""
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </h3>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <m.div
                        id={panelId}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{
                          duration: 0.24,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="overflow-hidden"
                      >
                        <div className="border-t border-white/10 px-5 py-4 text-sm leading-relaxed text-zinc-400">
                          {item.answer}
                        </div>
                      </m.div>
                    )}
                  </AnimatePresence>
                </div>
              </ScrollReveal>
            );
          })}
        </div>

        {/* Final CTA Banner */}
        <ScrollReveal delay={0.1}>
          <m.div
            whileHover={{ y: -3 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="mono-card relative mt-16 overflow-hidden rounded-2xl border-white/20 bg-gradient-to-b from-white/[0.08] to-black/65 px-6 py-12 text-center sm:px-10"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/70 to-transparent"
            />
            <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {lang === "vi"
                ? "Nâng cấp Profile Discord của bạn ngay hôm nay"
                : "Upgrade Your Discord Profile Today"}
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm text-zinc-400">
              {lang === "vi"
                ? "Đăng nhập bằng Discord để mở khóa RPC Studio và đồng bộ cùng Companion App."
                : "Sign in with Discord to unlock your custom RPC Studio and live companion sync."}
            </p>
            <div className="mt-7">
              <Link
                href="/login"
                prefetch
                className="group relative inline-flex items-center gap-2 overflow-hidden rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#050505] shadow-[0_0_24px_rgba(255,255,255,0.18)] transition-all duration-200 hover:scale-[1.03] hover:bg-zinc-200 active:scale-[0.98]"
              >
                <span
                  aria-hidden="true"
                  className="animate-btn-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-black/15 to-transparent opacity-0 group-hover:opacity-100"
                />
                <DiscordIcon className="relative z-10 h-4 w-4" />
                <span className="relative z-10">
                  {lang === "vi" ? "Đăng nhập với Discord" : "Login with Discord"}
                </span>
              </Link>
            </div>
          </m.div>
        </ScrollReveal>
      </div>
    </section>
  );
}
