
import { useEffect, useState, type PointerEvent } from "react";
import { AnimatePresence, m } from "framer-motion";
import { Check, Copy, ImagePlus, Layers, Upload } from "lucide-react";
import { ScrollReveal } from "@/astra/components/ui/ScrollReveal";
import { useLanguage } from "@/astra/lib/i18n";
import { cn } from "@/astra/lib/cn";

const DYNAMIC_VARIABLES = [
  { tag: "{time}", sample: "23:45 ICT" },
  { tag: "{cpu}", sample: "14% Load" },
  { tag: "{ram}", sample: "6.2 / 16 GB" },
  { tag: "{weather}", sample: "24°C Clear" },
];

const ROTATING_SLIDES = [
  { title: "Coding · VS Code", detail: "src/app/page.tsx", badge: "01/03" },
  { title: "Listening · Noir Beats", detail: "Midnight Loop", badge: "02/03" },
  { title: "Focus · Pomodoro", detail: "24:10 remaining", badge: "03/03" },
];

const WEBHOOK_SNIPPET = `{
  "app": "Visual Studio Code",
  "details": "Building dichvudiscord.xyz",
  "state": "{cpu} · {time}"
}`;

export function BentoFeatures() {
  const { lang } = useLanguage();
  const [selectedVar, setSelectedVar] = useState(DYNAMIC_VARIABLES[0]);
  const [slideIndex, setSlideIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const [sampleLoaded, setSampleLoaded] = useState(false);

  useEffect(() => {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motionQuery.matches) return;

    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % ROTATING_SLIDES.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, []);

  const handleCopySnippet = async () => {
    try {
      await navigator.clipboard.writeText(WEBHOOK_SNIPPET);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const handleCardPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty(
      "--mx",
      `${event.clientX - rect.left}px`
    );
    event.currentTarget.style.setProperty(
      "--my",
      `${event.clientY - rect.top}px`
    );
  };

  const activeSlide = ROTATING_SLIDES[slideIndex];

  return (
    <section id="features" className="scroll-mt-20 py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <ScrollReveal className="mx-auto max-w-2xl text-center">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-zinc-400">
            {lang === "vi" ? "Tính năng" : "Capabilities"}
          </p>
          <h2 className="mt-2.5 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {lang === "vi"
              ? "Tối ưu cho người dùng nâng cao"
              : "Built for Power Users"}
          </h2>
          <p className="mt-3 text-sm text-zinc-400 sm:text-base">
            {lang === "vi"
              ? "Mọi chi tiết được thiết kế để profile Discord của bạn luôn nổi bật mà không cần cấu hình rườm rà."
              : "Every detail crafted to keep your Discord profile sharp without touching the Developer Portal."}
          </p>
        </ScrollReveal>

        <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-12">
          {/* Card 1: Zero-Setup Assets */}
          <ScrollReveal delay={0.04} className="md:col-span-6 md:row-span-2">
            <m.div
              whileHover={{ y: -4 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              onPointerMove={handleCardPointerMove}
              className="mono-card group/bento relative flex h-full flex-col justify-between overflow-hidden rounded-2xl p-6 transition-colors hover:border-white/25"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover/bento:opacity-100"
                style={{
                  background:
                    "radial-gradient(320px circle at var(--mx, 50%) var(--my, 30%), rgba(255,255,255,0.08), transparent 65%)",
                }}
              />
              <div className="relative z-10">
                <h3 className="text-lg font-semibold text-white">
                  {lang === "vi"
                    ? "Upload Ảnh / GIF trực tiếp"
                    : "Zero-Setup Assets"}
                </h3>
                <p className="mt-1.5 text-sm text-zinc-400">
                  {lang === "vi"
                    ? "Kéo thả ảnh PNG, JPG hoặc GIF dùng ngay trên kho Hosted Pool, không cần tự tạo App trên Developer Portal."
                    : "Drop PNG, JPG, or GIF icons directly into our hosted asset pool. No manual Discord Developer app configuration."}
                </p>
              </div>

              <div className="relative z-10 mt-6">
                <button
                  type="button"
                  onClick={() => setSampleLoaded((prev) => !prev)}
                  className="group flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-white/20 bg-black/50 px-6 py-10 text-center transition-colors hover:border-white/40 hover:bg-white/[0.03]"
                >
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-white/15 bg-white/[0.06] text-white transition-transform duration-200 group-hover:scale-110">
                    {sampleLoaded ? (
                      <Check className="h-5 w-5" aria-hidden="true" />
                    ) : (
                      <ImagePlus className="h-5 w-5" aria-hidden="true" />
                    )}
                  </div>
                  <p className="text-sm font-medium text-white">
                    {sampleLoaded
                      ? lang === "vi"
                        ? "astra-mono-icon.gif đã sẵn sàng"
                        : "astra-mono-icon.gif ready"
                      : lang === "vi"
                        ? "Thả ảnh PNG, JPG hoặc GIF vào đây"
                        : "Drop PNG, JPG, or GIF assets here"}
                  </p>
                  <p className="mt-1 text-xs text-zinc-400">
                    {sampleLoaded
                      ? lang === "vi"
                        ? "Bấm để hoàn tác"
                        : "Click to toggle preview state"
                      : lang === "vi"
                        ? "Bấm để mô phỏng tải ảnh CDN"
                        : "Click to simulate instant CDN upload"}
                  </p>
                </button>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {["PNG", "JPG", "GIF", "256x256"].map((fmt) => (
                    <span
                      key={fmt}
                      className="inline-flex items-center gap-1 rounded-md border border-white/12 bg-white/[0.04] px-2.5 py-1 font-mono text-[11px] text-zinc-300"
                    >
                      <Upload
                        className="h-3 w-3 text-zinc-400"
                        aria-hidden="true"
                      />
                      {fmt}
                    </span>
                  ))}
                </div>
              </div>
            </m.div>
          </ScrollReveal>

          {/* Card 2: Dynamic Variables */}
          <ScrollReveal delay={0.1} className="md:col-span-6">
            <m.div
              whileHover={{ y: -4 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              onPointerMove={handleCardPointerMove}
              className="mono-card group/bento relative flex h-full flex-col justify-between overflow-hidden rounded-2xl p-6 transition-colors hover:border-white/25"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover/bento:opacity-100"
                style={{
                  background:
                    "radial-gradient(280px circle at var(--mx, 50%) var(--my, 30%), rgba(255,255,255,0.08), transparent 65%)",
                }}
              />
              <div className="relative z-10">
                <h3 className="text-lg font-semibold text-white">
                  {lang === "vi"
                    ? "Biến động thời gian thực"
                    : "Dynamic Variables"}
                </h3>
                <p className="mt-1.5 text-sm text-zinc-400">
                  {lang === "vi"
                    ? "Chèn thông số máy thật và đồng hồ tự cập nhật vào bất kỳ dòng RPC nào."
                    : "Inject live system metrics and local clock tags straight into any RPC status line."}
                </p>
              </div>

              <div className="relative z-10 mt-5">
                <div className="flex flex-wrap gap-2">
                  {DYNAMIC_VARIABLES.map((item) => {
                    const active = item.tag === selectedVar.tag;
                    return (
                      <button
                        key={item.tag}
                        type="button"
                        onClick={() => setSelectedVar(item)}
                        className={cn(
                          "relative rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors",
                          active
                            ? "border-transparent text-[#050505]"
                            : "border-white/15 bg-black/50 text-zinc-300 hover:border-white/35 hover:text-white"
                        )}
                      >
                        {active && (
                          <m.span
                            layoutId="dynamic-var-pill"
                            transition={{
                              type: "spring",
                              stiffness: 420,
                              damping: 32,
                            }}
                            className="absolute inset-0 rounded-lg bg-white"
                          />
                        )}
                        <span className="relative z-10">{item.tag}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3 flex items-center justify-between rounded-lg border border-white/10 bg-black/55 px-3.5 py-2 font-mono text-xs">
                  <span className="text-zinc-500">
                    {lang === "vi" ? "Kết quả mẫu" : "Live output"}
                  </span>
                  <AnimatePresence mode="wait">
                    <m.span
                      key={selectedVar.tag}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18 }}
                      className="text-white"
                    >
                      {selectedVar.sample}
                    </m.span>
                  </AnimatePresence>
                </div>
              </div>
            </m.div>
          </ScrollReveal>

          {/* Card 3: Rotating RPC */}
          <ScrollReveal delay={0.16} className="md:col-span-3">
            <m.div
              whileHover={{ y: -4 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              onPointerMove={handleCardPointerMove}
              className="mono-card group/bento relative flex h-full flex-col justify-between overflow-hidden rounded-2xl p-6 transition-colors hover:border-white/25"
            >
              <div className="relative z-10">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-white">
                    Rotating RPC
                  </h3>
                  <Layers className="h-4 w-4 text-zinc-400" aria-hidden="true" />
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                  {lang === "vi"
                    ? "Tự động xoay vòng nhiều khung trạng thái theo chu kỳ."
                    : "Cycle through curated status frames automatically on an interval."}
                </p>
              </div>

              <div className="relative z-10 mt-5 overflow-hidden rounded-xl border border-white/12 bg-black/60 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                    Frame {activeSlide.badge}
                  </span>
                  <div className="flex gap-1">
                    {ROTATING_SLIDES.map((s, idx) => (
                      <button
                        key={s.title}
                        type="button"
                        aria-label={`Show frame ${idx + 1}`}
                        onClick={() => setSlideIndex(idx)}
                        className={`h-1.5 rounded-full transition-all duration-300 ${
                          idx === slideIndex
                            ? "w-4 bg-white"
                            : "w-1.5 bg-zinc-700"
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <div className="mt-2 min-h-[34px]">
                  <AnimatePresence mode="wait">
                    <m.div
                      key={activeSlide.title}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.22 }}
                    >
                      <p className="truncate text-xs font-semibold text-white">
                        {activeSlide.title}
                      </p>
                      <p className="truncate font-mono text-[11px] text-zinc-400">
                        {activeSlide.detail}
                      </p>
                    </m.div>
                  </AnimatePresence>
                </div>
              </div>
            </m.div>
          </ScrollReveal>

          {/* Card 4: Webhook & API */}
          <ScrollReveal delay={0.22} className="md:col-span-3">
            <m.div
              whileHover={{ y: -4 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              onPointerMove={handleCardPointerMove}
              className="mono-card group/bento relative flex h-full flex-col justify-between overflow-hidden rounded-2xl p-6 transition-colors hover:border-white/25"
            >
              <div className="relative z-10 flex items-center justify-between">
                <h3 className="text-base font-semibold text-white">
                  Webhook &amp; API
                </h3>
                <button
                  type="button"
                  onClick={handleCopySnippet}
                  aria-label="Copy JSON webhook example"
                  className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/[0.04] px-2 py-1 font-mono text-[10px] text-zinc-300 transition-colors hover:border-white/30 hover:text-white"
                >
                  {copied ? (
                    <>
                      <Check className="h-3 w-3" aria-hidden="true" />
                      <span>{lang === "vi" ? "Đã chép" : "Copied"}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" aria-hidden="true" />
                      <span>{lang === "vi" ? "Chép" : "Copy"}</span>
                    </>
                  )}
                </button>
              </div>

              <pre className="relative z-10 mt-4 overflow-x-auto rounded-xl border border-white/10 bg-black/70 p-3 font-mono text-[11px] leading-relaxed text-zinc-300">
                <code>{WEBHOOK_SNIPPET}</code>
              </pre>
            </m.div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
