
import { useEffect, useState, type PointerEvent } from "react";
import Image from "@/astra/next/image";
import { AnimatePresence, m, useMotionValue, useSpring } from "framer-motion";
import {
  Gamepad2,
  Headphones,
  Moon,
  Radio,
  Sparkles,
  SunMoon,
  Tv,
} from "lucide-react";
import {
  parseDiscordEmojiInput,
  type ActivityKind,
  type DiscordStatus,
  type PlatformBadge,
  type PresenceConfig,
  type RpcSlotItem,
} from "@/astra/lib/dashboard-store";
import { applyFieldFont } from "@/astra/lib/fonts";
import { formatElapsed } from "@/astra/lib/presets";
import { resolveVariablesText } from "@/astra/lib/variables";
import { cn } from "@/astra/lib/cn";

export type PreviewTheme = "dark" | "midnight";

export interface LiveDiscordProfileCardProps {
  config: PresenceConfig;
  rpcSlots?: RpcSlotItem[];
  activeRpcId?: string;
  onSelectRpcSlot?: (rpcId: string) => void;
  displayName: string;
  username: string;
  avatarUrl: string;
  bannerUrl?: string | null;
  bannerColor?: string | null;
  planBadge: string;
  discordId?: string;
  slotsText?: string;
  sheenKey?: number;
  compact?: boolean;
  lang: "vi" | "en";
}

const PLATFORM_META: Record<
  Exclude<PlatformBadge, "none">,
  { icon: string; label: string }
> = {
  ps5: { icon: "/astra/playing/playstation.svg", label: "PS5" },
  xbox: { icon: "/astra/playing/xbox.svg", label: "Xbox" },
  meta_quest: { icon: "/astra/playing/metaquest.svg", label: "Meta Quest" },
  spotify: { icon: "/astra/playing/spotify.svg", label: "Spotify" },
  youtube: { icon: "/astra/playing/youtube.svg", label: "YouTube" },
  twitch: { icon: "/astra/playing/twitch.svg", label: "Twitch" },
};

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

function activityHeaderText(
  kind: ActivityKind,
  platformBadge: PlatformBadge,
  lang: "vi" | "en"
): string {
  const suffix =
    platformBadge !== "none"
      ? ` ON ${PLATFORM_META[platformBadge].label.toUpperCase()}`
      : "";

  switch (kind) {
    case "listening":
      return (lang === "vi" ? "ĐANG NGHE" : "LISTENING TO") + suffix;
    case "watching":
      return (lang === "vi" ? "ĐANG XEM" : "WATCHING") + suffix;
    case "streaming":
      return (lang === "vi" ? "ĐANG STREAM" : "STREAMING") + suffix;
    case "competing":
      return (lang === "vi" ? "ĐANG THI ĐẤU" : "COMPETING IN") + suffix;
    default:
      return (lang === "vi" ? "ĐANG CHƠI GAME" : "PLAYING A GAME") + suffix;
  }
}

function ActivityFallbackIcon({ kind }: { kind: ActivityKind }) {
  switch (kind) {
    case "listening":
      return <Headphones className="h-6 w-6 text-zinc-400" aria-hidden="true" />;
    case "watching":
      return <Tv className="h-6 w-6 text-zinc-400" aria-hidden="true" />;
    case "streaming":
      return <Radio className="h-6 w-6 text-zinc-400" aria-hidden="true" />;
    default:
      return <Gamepad2 className="h-6 w-6 text-zinc-400" aria-hidden="true" />;
  }
}

function StatusIndicator({
  status,
  borderClass,
}: {
  status: DiscordStatus;
  borderClass: string;
}) {
  if (status === "idle") {
    return (
      <span
        title="Idle"
        className={cn(
          "absolute bottom-0 right-0 flex h-5 w-5 items-center justify-center rounded-full border-[3.5px] bg-[#f0b232]",
          borderClass
        )}
      >
        <span className="h-2 w-2 -translate-x-0.5 -translate-y-0.5 rounded-full bg-[#111214]" />
      </span>
    );
  }
  if (status === "dnd") {
    return (
      <span
        title="Do Not Disturb"
        className={cn(
          "absolute bottom-0 right-0 flex h-5 w-5 items-center justify-center rounded-full border-[3.5px] bg-[#f23f43]",
          borderClass
        )}
      >
        <span className="h-[2.5px] w-2.5 rounded-full bg-[#111214]" />
      </span>
    );
  }
  if (status === "invisible") {
    return (
      <span
        title="Invisible"
        className={cn(
          "absolute bottom-0 right-0 flex h-5 w-5 items-center justify-center rounded-full border-[3.5px] bg-[#80848e]",
          borderClass
        )}
      >
        <span className="h-2 w-2 rounded-full bg-[#111214]" />
      </span>
    );
  }
  return (
    <span
      title="Online"
      className={cn(
        "absolute bottom-0 right-0 h-5 w-5 rounded-full border-[3.5px] bg-[#23a55a]",
        borderClass
      )}
    />
  );
}

export function LiveDiscordProfileCard({
  config,
  rpcSlots,
  activeRpcId,
  onSelectRpcSlot,
  displayName,
  username,
  avatarUrl,
  bannerUrl,
  bannerColor,
  planBadge,
  discordId,
  slotsText,
  sheenKey = 0,
  compact = false,
  lang,
}: LiveDiscordProfileCardProps) {
  const [tickSec, setTickSec] = useState(5058); // 01:24:18
  const [nowMs, setNowMs] = useState(1796039040000);
  const [theme, setTheme] = useState<PreviewTheme>("dark");

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTickSec((s) => s + 1);
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const rotateXRaw = useMotionValue(0);
  const rotateYRaw = useMotionValue(0);
  const rotateX = useSpring(rotateXRaw, { stiffness: 240, damping: 24 });
  const rotateY = useSpring(rotateYRaw, { stiffness: 240, damping: 24 });

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    e.currentTarget.style.setProperty("--mx", `${x}px`);
    e.currentTarget.style.setProperty("--my", `${y}px`);
    rotateYRaw.set(((x / Math.max(rect.width, 1) - 0.5) * 2) * 3.8);
    rotateXRaw.set(-((y / Math.max(rect.height, 1) - 0.5) * 2) * 3.8);
  };

  const handlePointerLeave = () => {
    rotateXRaw.set(0);
    rotateYRaw.set(0);
  };

  const varOpts = {
    now: new Date(nowMs),
    uptimeSec: tickSec,
    username: displayName,
    userTag: username,
    discordId,
    plan: planBadge,
    slots: slotsText,
  };

  const resolveAndStyle = (raw: string) =>
    applyFieldFont(config.font, resolveVariablesText(raw, varOpts));

  const resolvedTitle = resolveAndStyle(config.title.trim() || "dichvudiscord.xyz");
  const resolvedDetails = resolveAndStyle(config.details);
  const baseState = resolveAndStyle(config.state);
  const hasParty =
    config.partySize !== null &&
    config.partyMax !== null &&
    config.partySize > 0 &&
    config.partyMax > 0;
  const resolvedState = hasParty
    ? `${baseState}${baseState ? " " : ""}(${config.partySize} of ${config.partyMax})`
    : baseState;

  const hasCustomBannerImg = isRenderableImageSrc(bannerUrl);
  const hasBannerHex = isValidHexColor(bannerColor);

  const validLargeImg = isRenderableImageSrc(config.largeImageUrl);
  const validSmallImg = isRenderableImageSrc(config.smallImageUrl);

  const validLines = config.statusRotatorLines.filter(
    (l) => l.trim().length > 0
  );
  const rotatorInterval = Math.max(5, config.statusRotatorIntervalSec || 15);
  const activeStatusRaw =
    config.statusRotatorEnabled && validLines.length > 0
      ? validLines[Math.floor(tickSec / rotatorInterval) % validLines.length]
      : config.customStatusText;
  const resolvedStatusLine = resolveAndStyle(activeStatusRaw);

  const showBubble =
    config.customStatusEmoji.trim().length > 0 ||
    resolvedStatusLine.trim().length > 0;
  const parsedCustomEmoji = parseDiscordEmojiInput(config.customStatusEmoji);

  const countdownRemaining = Math.max(0, 7200 - (tickSec % 7200));

  const visibleButtons = [
    config.button1Label.trim()
      ? applyFieldFont(
          config.fontButton,
          resolveVariablesText(config.button1Label.trim(), varOpts)
        )
      : null,
    config.button2Label.trim()
      ? applyFieldFont(
          config.fontButton,
          resolveVariablesText(config.button2Label.trim(), varOpts)
        )
      : null,
  ].filter((b): b is string => Boolean(b));

  const platformMeta =
    config.platformBadge !== "none"
      ? PLATFORM_META[config.platformBadge]
      : null;

  const activeRpcSlot = rpcSlots?.find((s) => s.id === activeRpcId);
  const activeSlotDisabled = activeRpcSlot ? !activeRpcSlot.enabled : false;
  const extraEnabledSlots = (rpcSlots ?? []).filter(
    (s) => s.enabled && s.id !== activeRpcId
  );

  const isMidnight = theme === "midnight";
  const cardBgClass = isMidnight ? "bg-[#050507]" : "bg-[#111214]";
  const borderMatchClass = isMidnight
    ? "border-[#050507]"
    : "border-[#111214]";
  const innerCardBgClass = isMidnight ? "bg-[#0b0c10]" : "bg-[#1a1b1f]";
  const bubbleBgClass = isMidnight ? "bg-[#0e1015]" : "bg-[#1c1d22]";
  const bannerFadeClass = isMidnight
    ? "from-[#050507] via-[#050507]/35 to-transparent"
    : "from-[#111214] via-[#111214]/35 to-transparent";

  return (
    <div className="space-y-2.5">
      {/* Compact Header with Dark | Midnight Preview Toggle */}
      <div className="flex items-center justify-between gap-2 px-1">
        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
          <SunMoon className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
          <span>{lang === "vi" ? "Xem trước Profile" : "Profile Preview"}</span>
        </span>

        <div className="inline-flex rounded-full border border-white/12 bg-[#0a0b10] p-0.5">
          {(
            [
              { id: "dark" as const, label: "Dark" },
              { id: "midnight" as const, label: "Midnight" },
            ] as const
          ).map((item) => {
            const active = theme === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTheme(item.id)}
                className={cn(
                  "relative rounded-full px-3 py-1 text-[11px] font-medium transition-colors",
                  active
                    ? "text-[#050505]"
                    : "text-zinc-400 hover:text-zinc-200"
                )}
              >
                {active && (
                  <m.span
                    layoutId="preview-theme-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-white shadow-sm"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3D Tilted Discord Card */}
      <div style={{ perspective: 1000 }}>
        <m.div
          style={{ rotateX, rotateY }}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          className={cn(
            "group/preview relative overflow-hidden rounded-2xl border border-white/18 shadow-[0_28px_90px_rgba(0,0,0,0.88)] transition-colors duration-300",
            cardBgClass
          )}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 opacity-0 transition-opacity duration-300 group-hover/preview:opacity-100"
            style={{
              background:
                "radial-gradient(280px circle at var(--mx, 50%) var(--my, 30%), rgba(255,255,255,0.08), transparent 65%)",
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-20 h-px bg-gradient-to-r from-transparent via-white/75 to-transparent"
          />

          {/* Light-sweep sheen on save / update trigger */}
          {sheenKey > 0 && (
            <m.div
              key={sheenKey}
              aria-hidden="true"
              initial={{ x: "-120%", opacity: 0.7 }}
              animate={{ x: "220%", opacity: 0 }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute inset-y-0 left-0 z-30 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent"
            />
          )}

          {/* Full Discord Profile Banner (Real Banner -> Hex Accent -> Cosmic Noir Fallback) */}
          <div
            className={cn(
              "relative overflow-hidden bg-[#18191e]",
              compact ? "h-20" : "h-24"
            )}
            style={
              !hasCustomBannerImg && hasBannerHex
                ? {
                    background: `radial-gradient(circle at 25% 20%, rgba(255,255,255,0.18), transparent 55%), linear-gradient(135deg, ${bannerColor}, #111214)`,
                  }
                : undefined
            }
          >
            {hasCustomBannerImg ? (
              <Image
                src={bannerUrl}
                alt={`${displayName} banner`}
                fill
                unoptimized
                className={cn(
                  "object-cover transition-all duration-500",
                  !config.enabled && "opacity-45 grayscale"
                )}
              />
            ) : !hasBannerHex ? (
              <Image
                src="/astra/rpc-art-2.jpg"
                alt="Meilys cosmic backdrop"
                fill
                unoptimized
                className={cn(
                  "object-cover transition-all duration-500",
                  config.enabled
                    ? "opacity-45"
                    : "opacity-20 grayscale"
                )}
              />
            ) : null}

            <div
              aria-hidden="true"
              className={cn("absolute inset-0 bg-gradient-to-t", bannerFadeClass)}
            />

            <span
              className={cn(
                "absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold backdrop-blur-md",
                config.enabled
                  ? "border-emerald-500/35 bg-black/75 text-emerald-300"
                  : "border-white/15 bg-black/75 text-zinc-400"
              )}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  config.enabled ? "animate-pulse bg-emerald-400" : "bg-zinc-500"
                )}
              />
              <span>{config.enabled ? "LIVE RPC" : "PAUSED"}</span>
            </span>
          </div>

          {/* Profile Avatar + Identity + Status Bubble */}
          <div className="relative z-10 px-5 pb-5">
            <div className="-mt-10 flex items-end gap-3">
              <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
                {config.enabled && (
                  <m.div
                    aria-hidden="true"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                    className="absolute inset-0 rounded-full bg-gradient-to-tr from-emerald-400/75 via-white/45 to-transparent p-[2px]"
                  >
                    <div
                      className={cn("h-full w-full rounded-full", cardBgClass)}
                    />
                  </m.div>
                )}

                <div
                  className={cn(
                    "relative h-20 w-20 rounded-full border-[5px] bg-zinc-900 shadow-lg",
                    borderMatchClass
                  )}
                >
                  <Image
                    src={
                      isRenderableImageSrc(avatarUrl)
                        ? avatarUrl
                        : "/astra/astra-avatar.png"
                    }
                    alt={displayName}
                    width={80}
                    height={80}
                    unoptimized
                    className="h-full w-full rounded-full object-cover"
                  />
                  <StatusIndicator
                    status={config.discordStatus}
                    borderClass={borderMatchClass}
                  />
                </div>
              </div>

              {showBubble && (
                <div className="mb-1 min-w-0 flex-1">
                  <AnimatePresence mode="wait">
                    <m.div
                      key={`${config.customStatusEmoji}-${resolvedStatusLine}`}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.2 }}
                      className={cn(
                        "inline-flex max-w-full items-center gap-1.5 rounded-2xl rounded-bl-sm border border-white/12 px-3 py-1.5 text-xs text-zinc-200 shadow-md",
                        bubbleBgClass
                      )}
                    >
                      {config.customStatusEmoji.trim() && (
                        parsedCustomEmoji ? (
                          <Image
                            src={parsedCustomEmoji.url}
                            alt={parsedCustomEmoji.name}
                            width={16}
                            height={16}
                            unoptimized
                            className="h-4 w-4 shrink-0 object-contain"
                          />
                        ) : (
                          <span className="shrink-0">
                            {config.customStatusEmoji.trim()}
                          </span>
                        )
                      )}
                      <span className="truncate">{resolvedStatusLine}</span>
                    </m.div>
                  </AnimatePresence>
                </div>
              )}
            </div>

            <div className="mt-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="truncate text-lg font-bold text-white">
                    {displayName}
                  </p>
                  <span className="shrink-0 rounded bg-white px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#050505]">
                    {planBadge}
                  </span>
                  {config.onlineAsVr && (
                    <span className="shrink-0 rounded border border-emerald-400/40 bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-emerald-300">
                      VR
                    </span>
                  )}
                </div>
                <p className="truncate text-xs text-zinc-400">@{username}</p>
              </div>
            </div>

            <div className="my-3.5 h-px bg-white/10" />

            {/* Discord Activity Card (Primary Active RPC + Additional Active RPCs) */}
            <AnimatePresence mode="wait">
              {config.enabled ? (
                <div className="space-y-2.5">
                  <m.div
                    key="rpc-active"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className={cn(
                      "rounded-xl border border-white/10 p-3.5 transition-opacity",
                      innerCardBgClass,
                      activeSlotDisabled && "opacity-60"
                    )}
                  >
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {platformMeta && (
                          <Image
                            src={platformMeta.icon}
                            alt={platformMeta.label}
                            width={14}
                            height={14}
                            unoptimized
                            className="h-3.5 w-3.5 shrink-0 object-contain"
                          />
                        )}
                        <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-300">
                          {activityHeaderText(
                            config.activityKind,
                            config.platformBadge,
                            lang
                          )}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {activeSlotDisabled && (
                          <span className="rounded-full border border-white/15 bg-black/50 px-2 py-0.5 font-mono text-[9px] text-zinc-400">
                            {lang === "vi" ? "Slot đang tắt" : "Slot Off"}
                          </span>
                        )}
                        {config.rotatingRpcEnabled && (
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-zinc-400">
                            <Sparkles
                              className="h-2.5 w-2.5"
                              aria-hidden="true"
                            />
                            {config.presenceMode === "random"
                              ? "Random"
                              : "Loop"}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3.5">
                      <div
                        title={config.largeImageText || resolvedTitle}
                        className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-black"
                      >
                        {validLargeImg ? (
                          <Image
                            src={config.largeImageUrl}
                            alt={resolvedTitle || "Large RPC Artwork"}
                            width={64}
                            height={64}
                            unoptimized
                            className="h-full w-full rounded-xl object-cover"
                          />
                        ) : (
                          <ActivityFallbackIcon kind={config.activityKind} />
                        )}

                        {validSmallImg && (
                          <div
                            title={config.smallImageText || "Small Icon"}
                            className={cn(
                              "absolute -bottom-1.5 -right-1.5 h-6 w-6 overflow-hidden rounded-full border-2 bg-black shadow",
                              isMidnight
                                ? "border-[#0b0c10]"
                                : "border-[#1a1b1f]"
                            )}
                          >
                            <Image
                              src={config.smallImageUrl}
                              alt={config.smallImageText || "Small Icon"}
                              width={24}
                              height={24}
                              unoptimized
                              className="h-full w-full object-cover"
                            />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-white">
                          {resolvedTitle}
                        </p>
                        {resolvedDetails.trim() && (
                          <p className="truncate text-xs text-zinc-300">
                            {resolvedDetails}
                          </p>
                        )}
                        {resolvedState.trim() && (
                          <p className="truncate text-xs text-zinc-400">
                            {resolvedState}
                          </p>
                        )}
                        {config.timestampMode !== "none" && (
                          <p className="mt-1 font-mono text-[11px] font-medium tabular-nums text-[#23a55a]">
                            {config.timestampMode === "elapsed"
                              ? `${formatElapsed(tickSec)} elapsed`
                              : `${formatElapsed(countdownRemaining)} left`}
                          </p>
                        )}
                      </div>
                    </div>

                    {visibleButtons.length > 0 && (
                      <div
                        className={cn(
                          "mt-3 grid gap-2",
                          visibleButtons.length === 2
                            ? "grid-cols-2"
                            : "grid-cols-1"
                        )}
                      >
                        {visibleButtons.map((label, idx) => (
                          <span
                            key={`${label}-${idx}`}
                            className="truncate rounded-md bg-[#2b2d31] px-2 py-2 text-center text-xs font-medium text-white"
                          >
                            {label}
                          </span>
                        ))}
                      </div>
                    )}
                  </m.div>

                  {extraEnabledSlots.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="px-1 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                        + {extraEnabledSlots.length}{" "}
                        {lang === "vi"
                          ? "hoạt động khác đang phát"
                          : "more active RPCs"}
                      </p>

                      <div className="astra-scrollbar max-h-48 space-y-1.5 overflow-y-auto pr-0.5">
                        {extraEnabledSlots.map((slot) => {
                          const slotTitle = applyFieldFont(
                            slot.font,
                            resolveVariablesText(
                              slot.title.trim() || "dichvudiscord.xyz",
                              varOpts
                            )
                          );
                          const slotDetails = applyFieldFont(
                            slot.font,
                            resolveVariablesText(slot.details, varOpts)
                          );
                          const hasImg = isRenderableImageSrc(
                            slot.largeImageUrl
                          );
                          return (
                            <button
                              key={slot.id}
                              type="button"
                              onClick={() => onSelectRpcSlot?.(slot.id)}
                              className={cn(
                                "flex w-full items-center gap-2.5 rounded-xl border border-white/10 p-2.5 text-left transition-colors hover:border-white/30",
                                innerCardBgClass
                              )}
                            >
                              <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/15 bg-black">
                                {hasImg ? (
                                  <Image
                                    src={slot.largeImageUrl}
                                    alt={slotTitle}
                                    width={40}
                                    height={40}
                                    unoptimized
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <ActivityFallbackIcon
                                    kind={slot.activityKind}
                                  />
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-semibold text-white">
                                  {slotTitle}
                                </p>
                                <p className="truncate text-[11px] text-zinc-400">
                                  {slotDetails ||
                                    applyFieldFont(
                                      slot.font,
                                      resolveVariablesText(slot.state, varOpts)
                                    )}
                                </p>
                              </div>
                              <span className="shrink-0 rounded border border-white/12 bg-black/40 px-1.5 py-0.5 font-mono text-[9px] text-zinc-300">
                                {slot.label.trim() || "RPC"}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <m.div
                  key="rpc-paused"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                  className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/12 bg-[#0d0e11] px-4 py-6 text-center"
                >
                  <Moon className="mb-2 h-5 w-5 text-zinc-500" aria-hidden="true" />
                  <p className="text-xs font-semibold text-zinc-300">
                    {lang === "vi"
                      ? "Presence đang tạm dừng"
                      : "Presence is Paused"}
                  </p>
                  <p className="mt-1 text-[11px] text-zinc-500">
                    {lang === "vi"
                      ? "Bật công tắc Cloud Engine để hiển thị lại hoạt động này."
                      : "Enable Cloud Engine switch to broadcast this activity."}
                  </p>
                </m.div>
              )}
            </AnimatePresence>
          </div>
        </m.div>
      </div>
    </div>
  );
}
