
import { useRef, useState, type PointerEvent } from "react";
import Image from "@/astra/next/image";
import Link from "@/astra/next/link";
import {
  AnimatePresence,
  m,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowRight, RotateCcw } from "lucide-react";
import { DiscordIcon } from "@/astra/components/ui/DiscordIcon";
import { DiscordPreviewCard } from "@/astra/components/landing/DiscordPreviewCard";
import { useAuthSession } from "@/astra/lib/auth-client";
import { useLanguage } from "@/astra/lib/i18n";
import { HERO_PRESETS } from "@/astra/lib/presets";
import { cn } from "@/astra/lib/cn";

export function Hero() {
  const { lang } = useLanguage();
  const session = useAuthSession();
  const heroRef = useRef<HTMLElement | null>(null);
  const [viewMode, setViewMode] = useState<"preview" | "real">("preview");
  const [activeProfile, setActiveProfile] = useState<"dark" | "light">("dark");
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    HERO_PRESETS[0].id
  );
  const [customDetails, setCustomDetails] = useState("");

  // Scroll-linked subtle depth parallax
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const cardParallaxY = useTransform(scrollYProgress, [0, 1], [0, -28]);

  // 3D pointer tilt for Real Profile showcase deck
  const deckRotateXRaw = useMotionValue(0);
  const deckRotateYRaw = useMotionValue(0);
  const deckRotateX = useSpring(deckRotateXRaw, { stiffness: 220, damping: 24 });
  const deckRotateY = useSpring(deckRotateYRaw, { stiffness: 220, damping: 24 });

  const handleDeckPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 2;
    const py = ((event.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 2;
    deckRotateYRaw.set(px * 8);
    deckRotateXRaw.set(-py * 8);
  };

  const handleDeckPointerLeave = () => {
    deckRotateXRaw.set(0);
    deckRotateYRaw.set(0);
  };

  const activePreset =
    HERO_PRESETS.find((p) => p.id === selectedPresetId) ?? HERO_PRESETS[0];

  const isDarkFront = activeProfile === "dark";

  return (
    <section ref={heroRef} className="relative pt-14 pb-16 sm:pt-20 sm:pb-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left Column */}
          <div className="lg:col-span-6">
            <m.div
              initial={{ opacity: 0, y: 16, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/60 px-3.5 py-1.5 text-xs font-medium text-zinc-100 backdrop-blur-md"
            >
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
              <span>
                {lang === "vi"
                  ? "Chạy 24/7 trên cloud · Không cần bật máy"
                  : "Runs 24/7 in the cloud · No PC needed"}
              </span>
            </m.div>

            <m.h1
              initial={{ opacity: 0, y: 22, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{
                duration: 0.55,
                delay: 0.08,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="text-4xl font-bold tracking-tight text-white drop-shadow-[0_4px_20px_rgba(0,0,0,0.85)] sm:text-5xl lg:text-[3.35rem] lg:leading-[1.06]"
            >
              {lang === "vi"
                ? "Tùy biến Discord Rich Presence đẳng cấp"
                : "Customize Your Discord Rich Presence"}
            </m.h1>

            <m.p
              initial={{ opacity: 0, y: 20, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{
                duration: 0.55,
                delay: 0.16,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="mt-5 max-w-xl text-base leading-relaxed text-zinc-200 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] sm:text-lg"
            >
              {lang === "vi"
                ? "Thiết kế, xem trước và đồng bộ trạng thái Discord trực tiếp trên trình duyệt cùng dichvudiscord.xyz—không cần đụng vào Developer Portal."
                : "Build, preview, and sync monochrome or custom Discord statuses straight from your browser with dichvudiscord.xyz—no Developer Portal required."}
            </m.p>

            <m.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.55,
                delay: 0.24,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="mt-8 flex flex-wrap items-center gap-3.5"
            >
              <Link
                href={session ? "/select" : "/login"}
                prefetch
                className="group relative inline-flex items-center gap-2 overflow-hidden rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#050505] shadow-[0_0_26px_rgba(255,255,255,0.18)] transition-all duration-200 hover:scale-[1.03] hover:bg-zinc-200 active:scale-[0.98]"
              >
                <span
                  aria-hidden="true"
                  className="animate-btn-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-black/15 to-transparent opacity-0 group-hover:opacity-100"
                />
                <span className="relative z-10">
                  {session
                    ? lang === "vi"
                      ? "Vào Workspace"
                      : "Open Workspace"
                    : lang === "vi"
                      ? "Bắt đầu"
                      : "Get Started"}
                </span>
                <ArrowRight
                  className="relative z-10 h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>

              <a
                href="https://discord.gg/rennii"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/60 px-6 py-3 text-sm font-medium text-white backdrop-blur-md transition-all duration-200 hover:scale-[1.03] hover:border-white/45 hover:bg-white/15 active:scale-[0.98]"
              >
                <DiscordIcon className="h-4 w-4" />
                <span>Discord</span>
              </a>
            </m.div>

            <m.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.34 }}
              className="mt-4 text-xs text-zinc-300 drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]"
            >
              {lang === "vi"
                ? "Rich Presence · Custom Status · Auto Quest"
                : "Rich Presence · Custom Status · Auto Quest"}
            </m.p>
          </div>

          {/* Right Column: Mode Switcher + 3D Motion Showcase */}
          <m.div
            style={{ y: cardParallaxY }}
            initial={{ opacity: 0, y: 28, scale: 0.96, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            transition={{
              duration: 0.65,
              delay: 0.14,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="lg:col-span-6"
          >
            <div className="mx-auto max-w-md lg:ml-auto lg:mr-0">
              {/* Top View Switcher: Live Preview vs Ảnh Profile thật */}
              <div className="mb-4 flex justify-center">
                <div
                  className="inline-flex items-center rounded-full border border-white/15 bg-black/65 p-1 backdrop-blur-md"
                  role="tablist"
                  aria-label="Hero card display mode"
                >
                  {(
                    [
                      {
                        id: "preview",
                        label: lang === "vi" ? "Live Preview" : "Live Preview",
                      },
                      {
                        id: "real",
                        label:
                          lang === "vi" ? "Ảnh Profile thật" : "Real Profiles",
                      },
                    ] as const
                  ).map((tab) => {
                    const active = viewMode === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setViewMode(tab.id)}
                        className={cn(
                          "relative rounded-full px-4 py-1.5 text-xs font-medium transition-colors",
                          active
                            ? "text-[#050505]"
                            : "text-zinc-400 hover:text-white"
                        )}
                      >
                        {active && (
                          <m.span
                            layoutId="hero-view-mode"
                            transition={{
                              type: "spring",
                              stiffness: 420,
                              damping: 32,
                            }}
                            className="absolute inset-0 rounded-full bg-white shadow-[0_0_18px_rgba(255,255,255,0.22)]"
                          />
                        )}
                        <span className="relative z-10">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <AnimatePresence mode="wait">
                {viewMode === "preview" ? (
                  <m.div
                    key="preview-mode"
                    initial={{ opacity: 0, y: 14, scale: 0.97, filter: "blur(4px)" }}
                    animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -14, scale: 0.97, filter: "blur(4px)" }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <DiscordPreviewCard
                      preset={activePreset}
                      customDetails={customDetails}
                    />

                    {/* Preset Switcher Pills */}
                    <div
                      className="mt-4 flex flex-wrap items-center justify-center gap-1.5"
                      role="group"
                      aria-label="Switch preview preset"
                    >
                      {HERO_PRESETS.map((preset) => {
                        const isActive = preset.id === activePreset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => setSelectedPresetId(preset.id)}
                            className={cn(
                              "relative rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                              isActive
                                ? "border-transparent text-[#050505]"
                                : "border-white/15 bg-white/[0.04] text-zinc-300 hover:border-white/30 hover:text-white"
                            )}
                          >
                            {isActive && (
                              <m.span
                                layoutId="hero-preset-pill"
                                transition={{
                                  type: "spring",
                                  stiffness: 420,
                                  damping: 34,
                                }}
                                className="absolute inset-0 rounded-full bg-white shadow-[0_0_18px_rgba(255,255,255,0.22)]"
                              />
                            )}
                            <span className="relative z-10">{preset.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Live Custom Status Input */}
                    <div className="mt-3 flex items-center gap-2">
                      <label htmlFor="hero-live-status" className="sr-only">
                        Custom status preview input
                      </label>
                      <input
                        id="hero-live-status"
                        type="text"
                        maxLength={48}
                        value={customDetails}
                        onChange={(e) => setCustomDetails(e.target.value)}
                        placeholder={
                          lang === "vi"
                            ? "Gõ thử 1 dòng status để xem trực tiếp..."
                            : "Type a custom status line to preview..."
                        }
                        className="w-full rounded-full border border-white/15 bg-black/65 px-4 py-2 text-xs text-white backdrop-blur-md placeholder:text-zinc-500 focus:border-white/45 focus:outline-none"
                      />
                      {customDetails && (
                        <button
                          type="button"
                          onClick={() => setCustomDetails("")}
                          title="Reset custom text"
                          aria-label="Reset custom text"
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-zinc-300 transition-colors hover:bg-white/15 hover:text-white"
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </m.div>
                ) : (
                  <m.div
                    key="real-mode"
                    initial={{ opacity: 0, y: 14, scale: 0.97, filter: "blur(4px)" }}
                    animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -14, scale: 0.97, filter: "blur(4px)" }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {/* Interactive 3D Pointer-Tilted Real Profile Deck */}
                    <div
                      style={{ perspective: 1100 }}
                      onPointerMove={handleDeckPointerMove}
                      onPointerLeave={handleDeckPointerLeave}
                      className="relative mx-auto flex h-[470px] w-full items-center justify-center"
                    >
                      <m.div
                        style={{ rotateX: deckRotateX, rotateY: deckRotateY }}
                        animate={{ y: [0, -6, 0] }}
                        transition={{
                          y: {
                            duration: 5.5,
                            repeat: Infinity,
                            ease: "easeInOut",
                          },
                        }}
                        className="relative flex h-full w-full items-center justify-center"
                      >
                        {/* Ambient Rim Glow behind Deck */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute h-[340px] w-[260px] rounded-full bg-white/[0.08] blur-2xl"
                        />

                        {/* Dark Profile Card */}
                        <m.button
                          type="button"
                          aria-label="Show Dark Discord Profile screenshot"
                          onClick={() => setActiveProfile("dark")}
                          whileHover={{ scale: isDarkFront ? 1.03 : 0.92 }}
                          animate={{
                            x: isDarkFront ? -20 : 68,
                            y: isDarkFront ? 0 : 18,
                            rotate: isDarkFront ? -2 : 8,
                            scale: isDarkFront ? 1 : 0.88,
                            opacity: isDarkFront ? 1 : 0.68,
                            zIndex: isDarkFront ? 20 : 10,
                          }}
                          transition={{
                            type: "spring",
                            stiffness: 260,
                            damping: 22,
                          }}
                          className="group/deck absolute h-[430px] w-[235px] overflow-hidden rounded-[26px] border border-white/30 bg-[#09090b] shadow-[0_28px_80px_rgba(0,0,0,0.88)] focus-visible:outline-none sm:w-[248px]"
                        >
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 top-0 z-10 h-px bg-gradient-to-r from-transparent via-white/80 to-transparent"
                          />
                          <Image
                            src="/astra/rpc-profile.jpg"
                            alt="Real Discord Dark Profile RPC preview"
                            width={496}
                            height={860}
                            className="h-full w-full object-cover object-top transition-transform duration-500 group-hover/deck:scale-[1.03]"
                          />
                          <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-white/20 bg-black/80 px-3 py-0.5 font-mono text-[10px] text-white backdrop-blur-md">
                            Dark Theme
                          </span>
                        </m.button>

                        {/* Light Profile Card */}
                        <m.button
                          type="button"
                          aria-label="Show Light Discord Profile screenshot"
                          onClick={() => setActiveProfile("light")}
                          whileHover={{ scale: !isDarkFront ? 1.03 : 0.92 }}
                          animate={{
                            x: !isDarkFront ? -20 : 68,
                            y: !isDarkFront ? 0 : 18,
                            rotate: !isDarkFront ? -2 : 8,
                            scale: !isDarkFront ? 1 : 0.88,
                            opacity: !isDarkFront ? 1 : 0.68,
                            zIndex: !isDarkFront ? 20 : 10,
                          }}
                          transition={{
                            type: "spring",
                            stiffness: 260,
                            damping: 22,
                          }}
                          className="group/deck absolute h-[430px] w-[235px] overflow-hidden rounded-[26px] border border-white/30 bg-[#f4f4f6] shadow-[0_28px_80px_rgba(0,0,0,0.88)] focus-visible:outline-none sm:w-[248px]"
                        >
                          <Image
                            src="/astra/rpc-profile-2.png"
                            alt="Real Discord Light Profile RPC preview"
                            width={496}
                            height={860}
                            className="h-full w-full object-cover object-top transition-transform duration-500 group-hover/deck:scale-[1.03]"
                          />
                          <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-black/15 bg-black/80 px-3 py-0.5 font-mono text-[10px] text-white backdrop-blur-md">
                            Light Theme
                          </span>
                        </m.button>
                      </m.div>
                    </div>

                    {/* Profile Theme Switcher Pills */}
                    <div className="mt-2 flex items-center justify-center gap-2">
                      {(
                        [
                          { id: "dark", label: "Dark Profile" },
                          { id: "light", label: "Light Profile" },
                        ] as const
                      ).map((item) => {
                        const selected = activeProfile === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setActiveProfile(item.id)}
                            className={cn(
                              "relative rounded-full border px-4 py-1.5 text-xs font-medium transition-colors",
                              selected
                                ? "border-transparent text-[#050505]"
                                : "border-white/15 bg-white/[0.04] text-zinc-300 hover:border-white/30 hover:text-white"
                            )}
                          >
                            {selected && (
                              <m.span
                                layoutId="hero-real-profile-pill"
                                transition={{
                                  type: "spring",
                                  stiffness: 420,
                                  damping: 32,
                                }}
                                className="absolute inset-0 rounded-full bg-white shadow-[0_0_16px_rgba(255,255,255,0.2)]"
                              />
                            )}
                            <span className="relative z-10">{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </m.div>
                )}
              </AnimatePresence>
            </div>
          </m.div>
        </div>
      </div>
    </section>
  );
}
