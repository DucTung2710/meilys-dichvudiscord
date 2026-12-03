
import { m } from "framer-motion";
import { LayoutTemplate, Monitor, Zap } from "lucide-react";
import { ScrollReveal } from "@/astra/components/ui/ScrollReveal";
import { useLanguage } from "@/astra/lib/i18n";

export function HowItWorks() {
  const { lang } = useLanguage();

  const steps =
    lang === "vi"
      ? [
          {
            number: "01",
            title: "Thiết kế trên Web",
            description:
              "Chỉnh icon, dòng trạng thái, biến thời gian thực và nút link ngay trên trình duyệt.",
            Icon: LayoutTemplate,
          },
          {
            number: "02",
            title: "Gắn tài khoản",
            description:
              "Thêm token Discord của tài khoản ở trang /select (script Console hoặc dán trực tiếp).",
            Icon: Monitor,
          },
          {
            number: "03",
            title: "Đồng bộ tức thì",
            description:
              "Bấm Lưu trên Dashboard và xem Profile Discord cập nhật theo thời gian thực.",
            Icon: Zap,
          },
        ]
      : [
          {
            number: "01",
            title: "Design on Web",
            description:
              "Configure icons, status lines, dynamic variables, and action buttons directly in your browser.",
            Icon: LayoutTemplate,
          },
          {
            number: "02",
            title: "Link your account",
            description:
              "Add the account's Discord token on /select (Console script or paste it directly).",
            Icon: Monitor,
          },
          {
            number: "03",
            title: "Sync Instantly",
            description:
              "Save any preset on the dashboard and watch your Discord Rich Presence update in real time.",
            Icon: Zap,
          },
        ];

  return (
    <section id="how-it-works" className="scroll-mt-20 py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <ScrollReveal className="mx-auto max-w-2xl text-center">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-zinc-400">
            {lang === "vi" ? "Kiến trúc" : "Architecture"}
          </p>
          <h2 className="mt-2.5 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {lang === "vi" ? "Cách hoạt động" : "How It Works"}
          </h2>
          <p className="mt-3 text-sm text-zinc-400 sm:text-base">
            {lang === "vi"
              ? "3 bước: đăng nhập, gắn token, bấm bật. Server chạy thay bạn 24/7."
              : "Three steps: sign in, link a token, switch it on. Our servers keep it running 24/7."}
          </p>
        </ScrollReveal>

        <div className="relative mt-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-[16%] right-[16%] top-12 hidden h-px overflow-hidden bg-white/10 md:block"
          >
            <m.div
              animate={{ x: ["-40%", "140%"] }}
              transition={{
                duration: 3.4,
                repeat: Infinity,
                ease: "linear",
              }}
              className="h-full w-1/3 bg-gradient-to-r from-transparent via-white/80 to-transparent"
            />
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {steps.map(({ number, title, description, Icon }, idx) => (
              <ScrollReveal key={number} delay={idx * 0.1}>
                <m.article
                  whileHover={{ y: -6 }}
                  transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  className="mono-card group relative flex h-full flex-col justify-between rounded-2xl p-6 transition-colors hover:border-white/25"
                >
                  <div className="mb-8 flex h-14 w-14 items-center justify-center rounded-xl border border-white/15 bg-white/[0.05] text-white transition-transform duration-300 group-hover:scale-110 group-hover:border-white/35">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </div>

                  <div>
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-mono text-xs text-zinc-500">
                        {number}
                      </span>
                      <h3 className="text-lg font-semibold text-white">
                        {title}
                      </h3>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                      {description}
                    </p>
                  </div>
                </m.article>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
