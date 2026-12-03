
import { useEffect, useState, type PointerEvent } from "react";
import Image from "@/astra/next/image";
import {
  AnimatePresence,
  m,
  useMotionValue,
  useSpring,
} from "framer-motion";
import { Code2, Gamepad2, Headphones, Sparkles, User } from "lucide-react";
import { ScrollReveal } from "@/astra/components/ui/ScrollReveal";
import { useLanguage } from "@/astra/lib/i18n";
import { formatElapsed } from "@/astra/lib/presets";
import { cn } from "@/astra/lib/cn";

interface DuelPreset {
  id: "gaming" | "coding" | "music";
  tabVi: string;
  tabEn: string;
  activityHeaderVi: string;
  activityHeaderEn: string;
  bannerSrc: string;
  artworkSrc: string;
  badgeText: string;
  title: string;
  details: string;
  state: string;
  baseSeconds: number;
  buttonsVi: [string, string];
  buttonsEn: [string, string];
  Icon: typeof Gamepad2;
}

const DUEL_PRESETS: DuelPreset[] = [
  {
    id: "gaming",
    tabVi: "Gaming",
    tabEn: "Gaming",
    activityHeaderVi: "ĐANG CHƠI GAME",
    activityHeaderEn: "PLAYING A GAME",
    bannerSrc: "/astra/rpc-art-3.jpg",
    artworkSrc: "/astra/rpc-art-3.jpg",
    badgeText: "LIVE",
    title: "VALORANT",
    details: "Competitive · Ascent",
    state: "Party (3 of 5)",
    baseSeconds: 1945,
    buttonsVi: ["Xem Tracker", "Vào Discord"],
    buttonsEn: ["View Tracker", "Join Discord"],
    Icon: Gamepad2,
  },
  {
    id: "coding",
    tabVi: "Coding",
    tabEn: "Coding",
    activityHeaderVi: "ĐANG LẬP TRÌNH",
    activityHeaderEn: "CODING IN VS CODE",
    bannerSrc: "/astra/rpc-art-2.jpg",
    artworkSrc: "/astra/astra-avatar.png",
    badgeText: "IDE",
    title: "Visual Studio Code",
    details: "Building dichvudiscord.xyz Studio",
    state: "Branch: main · 0 errors",
    baseSeconds: 5058,
    buttonsVi: ["Portfolio", "GitHub"],
    buttonsEn: ["Portfolio", "GitHub"],
    Icon: Code2,
  },
  {
    id: "music",
    tabVi: "Chill / Music",
    tabEn: "Chill / Music",
    activityHeaderVi: "ĐANG NGHE NHẠC",
    activityHeaderEn: "LISTENING TO",
    bannerSrc: "/astra/pin-1.jpg",
    artworkSrc: "/astra/pin-1.jpg",
    badgeText: "HIFI",
    title: "Midnight Echoes",
    details: "Nujabes — Luv(sic) pt. 3",
    state: "Lossless · 24-bit Audio",
    baseSeconds: 168,
    buttonsVi: ["Nghe cùng", "Playlist"],
    buttonsEn: ["Listen Along", "Playlist"],
    Icon: Headphones,
  },
];

export function BeforeAfterShowcase() {
  const { lang } = useLanguage();
  const [presetId, setPresetId] = useState<DuelPreset["id"]>("gaming");
  const [tickOffset, setTickOffset] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTickOffset((t) => t + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const activePreset =
    DUEL_PRESETS.find((p) => p.id === presetId) ?? DUEL_PRESETS[0];
  const buttons = lang === "vi" ? activePreset.buttonsVi : activePreset.buttonsEn;

  const rotateXRaw = useMotionValue(0);
  const rotateYRaw = useMotionValue(0);
  const rotateX = useSpring(rotateXRaw, { stiffness: 250, damping: 24 });
  const rotateY = useSpring(rotateYRaw, { stiffness: 250, damping: 24 });

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    event.currentTarget.style.setProperty("--mx", `${x}px`);
    event.currentTarget.style.setProperty("--my", `${y}px`);
    rotateYRaw.set(((x / Math.max(rect.width, 1) - 0.5) * 2) * 4);
    rotateXRaw.set(-((y / Math.max(rect.height, 1) - 0.5) * 2) * 4);
  };

  const handlePointerLeave = () => {
    rotateXRaw.set(0);
    rotateYRaw.set(0);
  };

  return (
    <section id="compare" className="scroll-mt-20 py-20">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <ScrollReveal className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1 font-mono text-[11px] uppercase tracking-wider text-zinc-300">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            <span>
              {lang === "vi" ? "Đối chiếu trực quan" : "Side-by-Side Comparison"}
            </span>
          </span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {lang === "vi"
              ? "Sự khác biệt trên Discord Profile"
              : "See the Discord Profile Upgrade"}
          </h2>
          <p className="mt-3 text-sm text-zinc-400 sm:text-base">
            {lang === "vi"
              ? "Đặt cạnh nhau giữa một thẻ Discord mặc định trống trải và hồ sơ được nâng cấp trọn vẹn bởi dichvudiscord.xyz."
              : "Compare an empty default Discord card directly against a custom Rich Presence showcase built with dichvudiscord.xyz."}
          </p>
        </ScrollReveal>

        <ScrollReveal delay={0.08} className="mt-8">
          {/* Interactive Preset Switcher */}
          <div className="mb-8 flex justify-center">
            <div
              role="group"
              aria-label={
                lang === "vi"
                  ? "Chọn mẫu Rich Presence"
                  : "Choose Rich Presence preset"
              }
              className="inline-flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-white/15 bg-black/65 p-1.5 backdrop-blur-md"
            >
              {DUEL_PRESETS.map((preset) => {
                const active = preset.id === activePreset.id;
                const Icon = preset.Icon;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setPresetId(preset.id)}
                    className={cn(
                      "relative inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition-colors",
                      active
                        ? "text-[#050505]"
                        : "text-zinc-400 hover:text-white"
                    )}
                  >
                    {active && (
                      <m.span
                        layoutId="compare-preset-pill"
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 32,
                        }}
                        className="absolute inset-0 rounded-full bg-white shadow-[0_0_18px_rgba(255,255,255,0.22)]"
                      />
                    )}
                    <Icon
                      className="relative z-10 h-3.5 w-3.5"
                      aria-hidden="true"
                    />
                    <span className="relative z-10">
                      {lang === "vi" ? preset.tabVi : preset.tabEn}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Side-by-Side Discord Dark Profile Duel */}
          <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2">
            {/* LEFT CARD: BEFORE (DEFAULT DISCORD) */}
            <div className="flex flex-col">
              <div className="mb-2.5 flex items-center justify-between px-1">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 font-mono text-[11px] text-zinc-400">
                  {lang === "vi" ? "Trước · Mặc định" : "Before · Default"}
                </span>
                <span className="font-mono text-[11px] text-zinc-500">
                  Plain Profile
                </span>
              </div>

              <div className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#111214] opacity-80 shadow-[0_18px_50px_rgba(0,0,0,0.6)]">
                {/* Blank Grey Banner */}
                <div className="h-24 bg-[#1c1e22]" />

                <div className="flex flex-1 flex-col px-5 pb-5">
                  <div className="-mt-10 flex items-end justify-between">
                    <div className="relative flex h-20 w-20 items-center justify-center rounded-full border-[5px] border-[#111214] bg-[#2b2d31] text-zinc-500">
                      <User className="h-8 w-8" aria-hidden="true" />
                      <span className="absolute bottom-0 right-0 h-4 w-4 rounded-full border-[3px] border-[#111214] bg-[#80848e]" />
                    </div>
                  </div>

                  <div className="mt-3">
                    <p className="text-lg font-bold text-zinc-300">dichvudiscord.xyz</p>
                    <p className="text-xs text-zinc-500">@dichvudiscord.xyz</p>
                  </div>

                  <div className="my-4 h-px bg-white/[0.08]" />

                  <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-[#0b0c0e]/70 p-6 text-center">
                    <p className="text-xs font-medium text-zinc-400">
                      {lang === "vi"
                        ? "Không có hoạt động nào"
                        : "No activity currently playing"}
                    </p>
                    <p className="mt-1.5 text-[11px] text-zinc-600">
                      {lang === "vi"
                        ? "Không banner · Không timer · Không nút liên kết"
                        : "No banner · No live timer · No custom buttons"}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT CARD: AFTER (DICHVUDISCORD.XYZ RICH PRESENCE) */}
            <div style={{ perspective: 1000 }} className="flex flex-col">
              <div className="mb-2.5 flex items-center justify-between px-1">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/12 px-3 py-1 font-mono text-[11px] font-medium text-emerald-300">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                  <span>
                    {lang === "vi" ? "Sau · dichvudiscord.xyz" : "After · dichvudiscord.xyz"}
                  </span>
                </span>
                <span className="font-mono text-[11px] text-zinc-300">
                  Custom RPC + Banner
                </span>
              </div>

              <m.div
                style={{ rotateX, rotateY }}
                whileHover={{ y: -4 }}
                onPointerMove={handlePointerMove}
                onPointerLeave={handlePointerLeave}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="group/duel relative flex flex-1 flex-col overflow-hidden rounded-2xl border border-white/25 bg-[#111214] shadow-[0_28px_80px_rgba(255,255,255,0.08)]"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-20 opacity-0 transition-opacity duration-300 group-hover/duel:opacity-100"
                  style={{
                    background:
                      "radial-gradient(300px circle at var(--mx, 50%) var(--my, 30%), rgba(255,255,255,0.09), transparent 65%)",
                  }}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 z-20 h-px bg-gradient-to-r from-transparent via-white/80 to-transparent"
                />

                {/* Artwork Banner */}
                <div className="relative h-24 overflow-hidden bg-zinc-900">
                  <AnimatePresence mode="wait">
                    <m.div
                      key={activePreset.bannerSrc}
                      initial={{ opacity: 0, scale: 1.04 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.3 }}
                      className="absolute inset-0"
                    >
                      <Image
                        src={activePreset.bannerSrc}
                        alt="Enhanced Discord profile banner"
                        fill
                        sizes="(max-width: 1024px) 100vw, 500px"
                        className="object-cover opacity-75"
                      />
                    </m.div>
                  </AnimatePresence>
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#111214] via-[#111214]/25 to-transparent"
                  />
                </div>

                <div className="relative z-10 flex flex-1 flex-col px-5 pb-5">
                  <div className="-mt-10 flex items-end justify-between">
                    <div className="relative h-20 w-20 rounded-full border-[5px] border-[#111214] bg-zinc-900 shadow-lg">
                      <Image
                        src="/astra/pin-4.jpg"
                        alt="dichvudiscord.xyz profile avatar"
                        width={80}
                        height={80}
                        className="h-full w-full rounded-full object-cover"
                      />
                      <span className="absolute bottom-0 right-0 flex h-4 w-4 items-center justify-center rounded-full border-[3px] border-[#111214] bg-[#23a55a]" />
                    </div>

                    <span className="mb-1 rounded-full bg-white px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#050505] shadow-[0_0_14px_rgba(255,255,255,0.28)]">
                      PRO
                    </span>
                  </div>

                  <div className="mt-3">
                    <div className="flex items-center gap-2">
                      <p className="text-lg font-bold text-white">dichvudiscord.xyz</p>
                      <span className="rounded border border-white/15 bg-white/[0.07] px-1.5 py-0.5 font-mono text-[9px] text-zinc-200">
                        MEILYS
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400">@dichvudiscord.xyz</p>
                  </div>

                  <div className="my-4 h-px bg-white/10" />

                  {/* Authentic Discord Rich Presence Module */}
                  <AnimatePresence mode="wait">
                    <m.div
                      key={activePreset.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className="flex flex-1 flex-col justify-between rounded-xl border border-white/10 bg-[#1a1b1f] p-4"
                    >
                      <div>
                        <p className="mb-3 text-[10px] font-bold uppercase tracking-wider text-zinc-300">
                          {lang === "vi"
                            ? activePreset.activityHeaderVi
                            : activePreset.activityHeaderEn}
                        </p>

                        <div className="flex items-center gap-3.5">
                          <div className="relative h-16 w-16 shrink-0 rounded-xl border border-white/15 bg-black">
                            <Image
                              src={activePreset.artworkSrc}
                              alt={activePreset.title}
                              width={64}
                              height={64}
                              className="h-full w-full rounded-xl object-cover"
                            />
                            <span className="absolute -bottom-1.5 -right-1.5 rounded-md border border-[#1a1b1f] bg-white px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#050505] shadow">
                              {activePreset.badgeText}
                            </span>
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-white">
                              {activePreset.title}
                            </p>
                            <p className="truncate text-xs text-zinc-300">
                              {activePreset.details}
                            </p>
                            <p className="truncate text-xs text-zinc-400">
                              {activePreset.state}
                            </p>
                            <p className="mt-1 font-mono text-[11px] font-medium tabular-nums text-[#23a55a]">
                              {formatElapsed(activePreset.baseSeconds + tickOffset)}{" "}
                              elapsed
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-2">
                        {buttons.map((btnLabel) => (
                          <span
                            key={btnLabel}
                            className="rounded-md bg-[#2b2d31] py-2 text-center text-xs font-medium text-white transition-colors hover:bg-[#35373c]"
                          >
                            {btnLabel}
                          </span>
                        ))}
                      </div>
                    </m.div>
                  </AnimatePresence>
                </div>
              </m.div>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
