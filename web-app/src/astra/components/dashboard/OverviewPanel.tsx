
import { useEffect, useState } from "react";
import Image from "@/astra/next/image";
import Link from "@/astra/next/link";
import { AnimatePresence, m } from "framer-motion";
import {
  ArrowUpRight,
  Clock,
  ImageIcon,
  Layers,
  MessageSquareText,
  Sliders,
  Sparkles,
  Users,
} from "lucide-react";
import {
  ActivitySparkChart,
  SpotlightTiltCard,
} from "@/astra/components/dashboard/DashboardMotion";
import {
  BUILTIN_ASSETS,
  BUILTIN_TEMPLATES,
  togglePresenceEnabled,
  updatePresenceConfig,
  type DashboardWorkspaceData,
  type PresenceMode,
} from "@/astra/lib/dashboard-store";
import { formatElapsed } from "@/astra/lib/presets";
import { cn } from "@/astra/lib/cn";

export type OverviewNavTarget = "studio" | "templates" | "assets";
export type OverviewStudioSubTab = "rpc" | "status" | "rotate" | "schedule";

export interface OverviewPanelProps {
  workspaceKey: string;
  data: DashboardWorkspaceData;
  displayName: string;
  username: string;
  avatarUrl: string;
  bannerUrl?: string | null;
  bannerColor?: string | null;
  discordId: string;
  mode: "personal" | "group";
  groupTokenCount?: number;
  planName: string;
  isPaidPlan: boolean;
  usedSlots: number;
  quotaSlots: number;
  lang: "vi" | "en";
  onNavigate: (tab: OverviewNavTarget) => void;
  onNavigateStudioSubTab?: (sub: OverviewStudioSubTab) => void;
}

function RollingDigit({
  char,
  enabled,
}: {
  char: string;
  enabled: boolean;
}) {
  if (char === ":") {
    return (
      <span
        className={cn(
          "inline-block w-[0.45em] text-center font-mono",
          enabled ? "text-emerald-400/75" : "text-zinc-500"
        )}
      >
        :
      </span>
    );
  }
  return (
    <span className="relative inline-flex h-[1.35em] w-[0.65em] items-center justify-center overflow-hidden font-mono tabular-nums">
      <AnimatePresence mode="popLayout" initial={false}>
        <m.span
          key={char}
          initial={{ y: "100%", opacity: 0 }}
          animate={{ y: "0%", opacity: 1 }}
          exit={{ y: "-100%", opacity: 0 }}
          transition={{ type: "spring", stiffness: 420, damping: 30 }}
          className="absolute inset-0 flex items-center justify-center"
        >
          {char}
        </m.span>
      </AnimatePresence>
    </span>
  );
}

function RollingTimer({
  seconds,
  enabled,
}: {
  seconds: number;
  enabled: boolean;
}) {
  const formatted = formatElapsed(seconds);
  return (
    <div
      className={cn(
        "inline-flex items-center font-mono text-[11px] font-semibold tracking-tight transition-colors",
        enabled ? "text-emerald-300" : "text-zinc-500"
      )}
    >
      {formatted.split("").map((ch, idx) => (
        <RollingDigit key={idx} char={ch} enabled={enabled} />
      ))}
    </div>
  );
}

function isRenderableImageSrc(url?: string | null): url is string {
  if (!url) return false;
  const clean = url.trim();
  if (!clean) return false;
  return (
    clean.startsWith("/") ||
    clean.startsWith("https://") ||
    clean.startsWith("http://") ||
    clean.startsWith("data:image/")
  );
}

function isValidHexColor(color?: string | null): color is string {
  if (!color) return false;
  return /^#[0-9a-fA-F]{6}$/.test(color.trim());
}

export function OverviewPanel({
  workspaceKey,
  data,
  displayName,
  username,
  avatarUrl,
  bannerUrl,
  bannerColor,
  discordId,
  mode,
  groupTokenCount,
  planName,
  isPaidPlan,
  usedSlots,
  quotaSlots,
  lang,
  onNavigate,
  onNavigateStudioSubTab,
}: OverviewPanelProps) {
  const { presence, rpcSlots, customTemplates, customAssets } = data;
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    if (!presence.enabled) return;
    const syncMissing = !presence.enabledSince
      ? window.setTimeout(() => {
          updatePresenceConfig(workspaceKey, { enabledSince: Date.now() });
        }, 0)
      : null;
    const first = window.setTimeout(() => setNowMs(Date.now()), 0);
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => {
      if (syncMissing !== null) {
        window.clearTimeout(syncMissing);
      }
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [presence.enabled, presence.enabledSince, workspaceKey]);

  const elapsedSec =
    presence.enabled && presence.enabledSince && nowMs !== null
      ? Math.max(0, Math.floor((nowMs - presence.enabledSince) / 1000))
      : 0;

  const enabledRpcCount = rpcSlots.filter((s) => s.enabled).length;
  const totalRpcCount = rpcSlots.length;
  const totalTemplates = BUILTIN_TEMPLATES.length + customTemplates.length;
  const totalAssets = BUILTIN_ASSETS.length + customAssets.length;
  const combinedAssets = [...customAssets, ...BUILTIN_ASSETS].filter((a) =>
    isRenderableImageSrc(a.url)
  );

  const hasCustomBanner = isRenderableImageSrc(bannerUrl);
  const hasBannerHex = isValidHexColor(bannerColor);

  const validArtwork = isRenderableImageSrc(presence.largeImageUrl)
    ? presence.largeImageUrl
    : "/astra/astra-avatar.png";

  const quotaBars = [
    {
      label: lang === "vi" ? "Token Slots" : "Token Slots",
      valueText: `${usedSlots}/${Math.max(1, quotaSlots)}`,
      pct: Math.min(100, Math.round((usedSlots / Math.max(1, quotaSlots)) * 100)),
    },
    {
      label: lang === "vi" ? "Templates" : "Templates",
      valueText: `${totalTemplates}/20`,
      pct: Math.min(100, Math.round((totalTemplates / 20) * 100)),
    },
    {
      label: lang === "vi" ? "Thư viện ảnh" : "Assets CDN",
      valueText: `${totalAssets}/50`,
      pct: Math.min(100, Math.round((totalAssets / 50) * 100)),
    },
  ];

  const modePills: Array<{ id: PresenceMode; labelVi: string; labelEn: string }> = [
    { id: "static", labelVi: "Tĩnh", labelEn: "Static" },
    { id: "loop", labelVi: "Vòng", labelEn: "Loop" },
    { id: "random", labelVi: "Ngẫu nhiên", labelEn: "Random" },
  ];

  const openStudioSub = (sub: OverviewStudioSubTab) => {
    if (onNavigateStudioSubTab) {
      onNavigateStudioSubTab(sub);
    } else {
      onNavigate("studio");
    }
  };

  return (
    <div className="mx-auto max-w-6xl">
      <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12">
        {/* LEFT 5 COLS: Full Token Identity (Banner + Avatar) + Master Presence 24/7 + Quota Bars */}
        <m.div
          initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-5"
        >
          <SpotlightTiltCard disableTilt className="flex h-full flex-col justify-between p-0">
            <div>
              {/* Full Discord Token Banner Backdrop */}
              <div
                className="relative h-24 w-full overflow-hidden border-b border-white/[0.06] bg-[#14161c]"
                style={
                  !hasCustomBanner && hasBannerHex
                    ? {
                        background: `radial-gradient(circle at 25% 20%, rgba(255,255,255,0.2), transparent 55%), linear-gradient(135deg, ${bannerColor}, #08090e)`,
                      }
                    : undefined
                }
              >
                {hasCustomBanner ? (
                  <Image
                    src={bannerUrl}
                    alt={`${displayName} Discord banner`}
                    fill
                    unoptimized
                    className={cn(
                      "object-cover transition-all duration-500",
                      !presence.enabled && "opacity-50 grayscale"
                    )}
                  />
                ) : !hasBannerHex ? (
                  <Image
                    src="/astra/rpc-art-2.jpg"
                    alt="Meilys Cosmic Banner"
                    fill
                    unoptimized
                    className={cn(
                      "object-cover transition-all duration-500",
                      presence.enabled ? "opacity-45" : "opacity-20 grayscale"
                    )}
                  />
                ) : null}

                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#08090e] via-[#08090e]/40 to-transparent"
                />

                <div className="relative z-10 flex items-center justify-between px-4 pt-3">
                  <span className="rounded-full border border-white/15 bg-black/65 px-2.5 py-0.5 font-mono text-[10px] font-medium text-zinc-200 backdrop-blur-md">
                    {mode === "group"
                      ? `${groupTokenCount ?? 0} TOKENS`
                      : `ID · ${discordId.slice(0, 6)}•••${discordId.slice(-4)}`}
                  </span>
                </div>
              </div>

              {/* Overlapping Token Avatar + Username + Plan Badge */}
              <div className="relative z-10 px-5 pb-4">
                <div className="-mt-10 flex items-end gap-3.5">
                  <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
                    {presence.enabled && (
                      <m.div
                        aria-hidden="true"
                        animate={{ rotate: 360 }}
                        transition={{
                          duration: 12,
                          repeat: Infinity,
                          ease: "linear",
                        }}
                        className="absolute inset-0 rounded-full bg-gradient-to-tr from-emerald-400/80 via-white/55 to-transparent p-[2px]"
                      >
                        <div className="h-full w-full rounded-full bg-[#08090e]" />
                      </m.div>
                    )}

                    <div className="relative h-18 w-18 overflow-hidden rounded-full border-[4px] border-[#08090e] bg-zinc-900 shadow-[0_0_24px_rgba(255,255,255,0.12)]">
                      {mode === "group" ? (
                        <div className="flex h-full w-full items-center justify-center rounded-full bg-white/[0.06] text-white">
                          <Users className="h-7 w-7" aria-hidden="true" />
                        </div>
                      ) : (
                        <Image
                          src={
                            isRenderableImageSrc(avatarUrl)
                              ? avatarUrl
                              : "/astra/astra-avatar.png"
                          }
                          alt={displayName}
                          width={72}
                          height={72}
                          unoptimized
                          className="h-full w-full rounded-full object-cover"
                        />
                      )}
                    </div>

                    <span
                      className={cn(
                        "absolute bottom-0.5 right-0.5 h-4 w-4 rounded-full border-[3px] border-[#08090e]",
                        presence.enabled ? "bg-[#23a55a]" : "bg-zinc-500"
                      )}
                    />
                  </div>

                  <div className="min-w-0 flex-1 pb-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h2 className="truncate text-lg font-bold tracking-tight text-white">
                        {displayName}
                      </h2>
                      <span
                        className={cn(
                          "rounded px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wide",
                          isPaidPlan
                            ? "border border-white/25 bg-white text-[#050505]"
                            : "border border-white/15 bg-white/[0.08] text-zinc-200"
                        )}
                      >
                        {planName}
                      </span>
                    </div>
                    <p className="truncate font-mono text-[11px] text-zinc-400">
                      {mode === "group"
                        ? `${groupTokenCount ?? 0} Tokens · Shared Engine`
                        : `@${username}`}
                    </p>
                  </div>
                </div>

                {/* Minimal "Bật selfbot" Row + Quick RPC Snapshot with Real Odometer Timer */}
                <div className="mt-4 space-y-2.5">
                  <div className="relative flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0b0c11] px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <m.span
                        animate={{
                          scale: presence.enabled ? [1, 1.35, 1] : 1,
                          opacity: presence.enabled ? [0.85, 1, 0.85] : 0.45,
                        }}
                        transition={
                          presence.enabled
                            ? { duration: 2, repeat: Infinity, ease: "easeInOut" }
                            : { duration: 0.25 }
                        }
                        className={cn(
                          "h-2 w-2 rounded-full transition-colors",
                          presence.enabled ? "bg-[#23a55a]" : "bg-zinc-500"
                        )}
                      />
                      <span className="text-xs font-semibold text-white">
                        {lang === "vi" ? "Bật selfbot" : "Enable selfbot"}
                      </span>
                    </div>

                    <div className="relative flex items-center">
                      {/* Dual-direction Toggle Pulse Flash (both ON and OFF) */}
                      <m.span
                        key={presence.enabled ? "switch-flash-on" : "switch-flash-off"}
                        aria-hidden="true"
                        initial={{ scale: 0.9, opacity: 0.6 }}
                        animate={{ scale: 1.35, opacity: 0 }}
                        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                        className={cn(
                          "pointer-events-none absolute inset-0 rounded-full border",
                          presence.enabled
                            ? "border-emerald-400/65"
                            : "border-white/35"
                        )}
                      />

                      <m.button
                        type="button"
                        role="switch"
                        aria-checked={presence.enabled}
                        aria-label={
                          lang === "vi" ? "Bật selfbot" : "Enable selfbot"
                        }
                        whileTap={{ scale: 0.94 }}
                        onClick={() => togglePresenceEnabled(workspaceKey)}
                        className={cn(
                          "relative z-10 flex h-7 w-12 cursor-pointer items-center rounded-full border p-1 transition-colors duration-300",
                          presence.enabled
                            ? "justify-end border-emerald-400/50 bg-[#23a55a]/30 shadow-[0_0_20px_rgba(35,165,90,0.3)]"
                            : "justify-start border-white/15 bg-[#24262d]"
                        )}
                      >
                        <m.span
                          layout
                          transition={{
                            type: "spring",
                            stiffness: 520,
                            damping: 32,
                          }}
                          className={cn(
                            "h-5 w-5 rounded-full shadow transition-colors duration-200",
                            presence.enabled
                              ? "bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.7)]"
                              : "bg-zinc-200"
                          )}
                        />
                      </m.button>
                    </div>
                  </div>

                  {/* Quick RPC Snapshot Card with Real Rolling Odometer Timer */}
                  <div className="relative overflow-hidden rounded-xl border border-white/[0.09] bg-[#0a0b10] px-3 py-2.5">
                    {presence.enabled && (
                      <m.div
                        aria-hidden="true"
                        animate={{ x: ["-120%", "260%"] }}
                        transition={{
                          duration: 3.6,
                          repeat: Infinity,
                          repeatDelay: 1.5,
                          ease: "easeInOut",
                        }}
                        className="pointer-events-none absolute inset-y-0 left-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-emerald-400/[0.07] to-transparent"
                      />
                    )}

                    <div className="relative z-10 flex items-center justify-between gap-2.5">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-white/15 bg-black">
                          <Image
                            src={validArtwork}
                            alt={presence.title || "RPC Art"}
                            width={36}
                            height={36}
                            unoptimized
                            className={cn(
                              "h-full w-full object-cover transition-all duration-300",
                              !presence.enabled && "opacity-45 grayscale"
                            )}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-white">
                            {presence.title || "dichvudiscord.xyz"}
                          </p>
                          <p className="truncate text-[10px] text-zinc-400">
                            {presence.details || presence.state}
                          </p>
                        </div>
                      </div>

                      <m.button
                        type="button"
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.94 }}
                        onClick={() => openStudioSub("rpc")}
                        className="shrink-0 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[10px] font-semibold text-white transition-colors hover:border-white/40 hover:bg-white/[0.12]"
                      >
                        {lang === "vi" ? "Sửa" : "Edit"}
                      </m.button>
                    </div>

                    {/* Live Odometer Runtime Strip */}
                    <div className="relative z-10 mt-2 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-2">
                      <div className="flex items-center gap-1.5">
                        <Clock
                          className={cn(
                            "h-3 w-3 shrink-0 transition-colors",
                            presence.enabled
                              ? "text-emerald-400"
                              : "text-zinc-500"
                          )}
                          aria-hidden="true"
                        />
                        <RollingTimer
                          seconds={elapsedSec}
                          enabled={presence.enabled}
                        />
                      </div>

                      <span className="rounded-full border border-white/12 bg-white/[0.04] px-2 py-0.5 font-mono text-[9px] text-zinc-300">
                        {enabledRpcCount}/{totalRpcCount} RPC
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom 3 Compact Quota Progress Bars + Actions */}
            <div className="space-y-3 border-t border-white/[0.08] px-5 py-4">
              <div className="space-y-2">
                {quotaBars.map((bar, idx) => (
                  <div key={bar.label}>
                    <div className="mb-1 flex items-center justify-between text-[11px]">
                      <span className="text-zinc-400">{bar.label}</span>
                      <span className="font-mono font-semibold text-zinc-200">
                        {bar.valueText}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                      <m.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.max(8, bar.pct)}%` }}
                        transition={{
                          duration: 0.7,
                          delay: 0.1 + idx * 0.08,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="h-full rounded-full bg-white"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-1">
                <Link
                  href="/pricing"
                  prefetch
                  className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-full bg-white px-3 text-[11px] font-semibold text-[#050505] transition-colors hover:bg-zinc-200"
                >
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  <span>{lang === "vi" ? "Nâng cấp gói" : "Upgrade"}</span>
                </Link>
              </div>
            </div>
          </SpotlightTiltCard>
        </m.div>

        {/* RIGHT 7 COLS: 7-Day Activity Spark Chart + 2x2 Interactive Module Matrix */}
        <div className="flex flex-col gap-4 lg:col-span-7">
          {/* Top Card: 7-Day Presence Activity Chart with Inline KPIs */}
          <m.div
            initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{
              duration: 0.35,
              delay: 0.06,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <SpotlightTiltCard disableTilt className="p-5">
              <div className="relative z-10 mb-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-white">
                    {lang === "vi"
                      ? "Hoạt động Presence 7 ngày"
                      : "7-Day Presence Activity"}
                  </h3>
                  <p className="text-[11px] text-zinc-400">
                    {lang === "vi"
                      ? "Rê chuột qua từng ngày để xem uptime & thời lượng phát."
                      : "Hover each day to inspect cloud uptime & active hours."}
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <div>
                    <p className="font-mono text-sm font-bold text-white">
                      99.98%
                    </p>
                    <p className="text-[10px] text-zinc-500">Uptime</p>
                  </div>
                  <div className="h-6 w-px bg-white/10" aria-hidden="true" />
                  <div>
                    <p className="flex items-center gap-1.5 font-mono text-sm font-bold text-white">
                      <span>24/7</span>
                      <span
                        className={cn(
                          "h-1.5 w-1.5 rounded-full",
                          presence.enabled ? "bg-[#23a55a]" : "bg-zinc-500"
                        )}
                      />
                    </p>
                    <p className="text-[10px] text-zinc-500">
                      {presence.enabled
                        ? lang === "vi"
                          ? "Online"
                          : "Online"
                        : lang === "vi"
                          ? "Tạm dừng"
                          : "Paused"}
                    </p>
                  </div>
                  <div className="h-6 w-px bg-white/10" aria-hidden="true" />
                  <div>
                    <p className="font-mono text-sm font-bold text-white">
                      14ms
                    </p>
                    <p className="text-[10px] text-zinc-500">Ping</p>
                  </div>
                </div>
              </div>

              <div className="relative z-10">
                <ActivitySparkChart enabled={presence.enabled} lang={lang} />
              </div>
            </SpotlightTiltCard>
          </m.div>

          {/* Bottom 2x2 Interactive Module Matrix */}
          <div className="grid flex-1 grid-cols-1 gap-3.5 sm:grid-cols-2">
            {/* Tile 1: Rich Presence + Interactive Mode Pill */}
            <m.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.1 }}
            >
              <SpotlightTiltCard
                onClick={() => openStudioSub("rpc")}
                className="flex h-full flex-col justify-between p-4"
              >
                <div className="relative z-10 flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-white/[0.05] text-white">
                      <Sliders className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <h4 className="text-xs font-bold text-white">
                        Rich Presence
                      </h4>
                      <p className="text-[10px] text-zinc-400">
                        {enabledRpcCount}/{totalRpcCount} RPC · Font:{" "}
                        {presence.font}
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight
                    className="h-4 w-4 text-zinc-500 transition-transform group-hover/spot:translate-x-0.5 group-hover/spot:-translate-y-0.5 group-hover/spot:text-white"
                    aria-hidden="true"
                  />
                </div>

                {/* Quick 3-Way Mode Switch Pill */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="relative z-10 mt-3.5 inline-flex w-fit rounded-full border border-white/12 bg-black/75 p-0.5"
                >
                  {modePills.map((mItem) => {
                    const active = presence.presenceMode === mItem.id;
                    return (
                      <button
                        key={mItem.id}
                        type="button"
                        onClick={() =>
                          updatePresenceConfig(workspaceKey, {
                            presenceMode: mItem.id,
                            rotatingRpcEnabled: mItem.id !== "static",
                          })
                        }
                        className={cn(
                          "relative rounded-full px-2.5 py-1 text-[10px] font-medium transition-colors",
                          active
                            ? "text-[#050505]"
                            : "text-zinc-400 hover:text-zinc-200"
                        )}
                      >
                        {active && (
                          <m.span
                            layoutId="overview-mode-pill"
                            transition={{
                              type: "spring",
                              stiffness: 440,
                              damping: 32,
                            }}
                            className="absolute inset-0 rounded-full bg-white shadow-sm"
                          />
                        )}
                        <span className="relative z-10">
                          {lang === "vi" ? mItem.labelVi : mItem.labelEn}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </SpotlightTiltCard>
            </m.div>

            {/* Tile 2: Custom Status */}
            <m.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.14 }}
            >
              <SpotlightTiltCard
                onClick={() => openStudioSub("status")}
                className="flex h-full flex-col justify-between p-4"
              >
                <div className="relative z-10 flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-white/[0.05] text-white">
                      <MessageSquareText
                        className="h-4 w-4"
                        aria-hidden="true"
                      />
                    </span>
                    <div>
                      <h4 className="text-xs font-bold text-white">
                        Custom Status
                      </h4>
                      <p className="text-[10px] text-zinc-400">
                        {presence.statusRotatorEnabled
                          ? lang === "vi"
                            ? "Đang xoay vòng Status"
                            : "Auto Status Rotator"
                          : lang === "vi"
                            ? "Bong bóng & Emoji"
                            : "Bio bubble & VR badge"}
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight
                    className="h-4 w-4 text-zinc-500 transition-transform group-hover/spot:translate-x-0.5 group-hover/spot:-translate-y-0.5 group-hover/spot:text-white"
                    aria-hidden="true"
                  />
                </div>

                <div className="relative z-10 mt-3.5 truncate rounded-xl border border-white/10 bg-black/55 px-3 py-1.5 text-[11px] text-zinc-300">
                  {presence.customStatusEmoji ? `${presence.customStatusEmoji} ` : ""}
                  {presence.customStatusText ||
                    (lang === "vi" ? "Chưa đặt Custom Status" : "No custom bio set")}
                </div>
              </SpotlightTiltCard>
            </m.div>

            {/* Tile 3: Templates */}
            <m.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.18 }}
            >
              <SpotlightTiltCard
                onClick={() => onNavigate("templates")}
                className="flex h-full flex-col justify-between p-4"
              >
                <div className="relative z-10 flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-white/[0.05] text-white">
                      <Layers className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <h4 className="text-xs font-bold text-white">
                        {lang === "vi" ? "Mẫu có sẵn" : "Templates"}
                      </h4>
                      <p className="text-[10px] text-zinc-400">
                        {lang === "vi"
                          ? "Áp dụng 1 chạm & JSON"
                          : "1-click presets & JSON"}
                      </p>
                    </div>
                  </div>

                  <span className="rounded-md border border-white/15 bg-white/[0.06] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                    {totalTemplates}
                  </span>
                </div>

                <p className="relative z-10 mt-3.5 text-[11px] text-zinc-400">
                  {lang === "vi"
                    ? "Bấm để duyệt hoặc nhập Template mới →"
                    : "Click to browse or import JSON presets →"}
                </p>
              </SpotlightTiltCard>
            </m.div>

            {/* Tile 4: Assets Gallery */}
            <m.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.22 }}
            >
              <SpotlightTiltCard
                onClick={() => onNavigate("assets")}
                className="flex h-full flex-col justify-between p-4"
              >
                <div className="relative z-10 flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-white/[0.05] text-white">
                      <ImageIcon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <h4 className="text-xs font-bold text-white">
                        {lang === "vi" ? "Thư viện ảnh" : "Assets Gallery"}
                      </h4>
                      <p className="text-[10px] text-zinc-400">
                        {lang === "vi"
                          ? `${totalAssets} ảnh đã đồng bộ`
                          : `${totalAssets} synced media icons`}
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight
                    className="h-4 w-4 text-zinc-500 transition-transform group-hover/spot:translate-x-0.5 group-hover/spot:-translate-y-0.5 group-hover/spot:text-white"
                    aria-hidden="true"
                  />
                </div>

                {/* Stacked 3-Thumbnail Strip */}
                <div className="relative z-10 mt-3 flex items-center justify-between gap-2">
                  <div className="flex -space-x-2">
                    {combinedAssets.slice(0, 4).map((asset) => (
                      <div
                        key={asset.id}
                        className="relative h-7 w-7 overflow-hidden rounded-lg border border-white/25 bg-black"
                      >
                        <Image
                          src={asset.url}
                          alt={asset.name}
                          width={28}
                          height={28}
                          unoptimized
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                  <span className="font-mono text-[10px] text-zinc-400">
                    PNG • GIF • URL
                  </span>
                </div>
              </SpotlightTiltCard>
            </m.div>
          </div>
        </div>
      </div>
    </div>
  );
}
