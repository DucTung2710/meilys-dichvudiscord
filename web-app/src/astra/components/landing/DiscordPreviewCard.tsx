
import { useEffect, useState, type PointerEvent } from "react";
import Image from "@/astra/next/image";
import {
  AnimatePresence,
  m,
  useMotionValue,
  useSpring,
} from "framer-motion";
import { PresetIcon } from "@/astra/components/ui/PresetIcon";
import { useLanguage } from "@/astra/lib/i18n";
import { formatElapsed, type RpcPreset } from "@/astra/lib/presets";

interface DiscordPreviewCardProps {
  preset: RpcPreset;
  customDetails?: string;
}

export function DiscordPreviewCard({
  preset,
  customDetails,
}: DiscordPreviewCardProps) {
  const { lang } = useLanguage();
  const [elapsedOffset, setElapsedOffset] = useState(0);
  const [clickedButton, setClickedButton] = useState<string | null>(null);

  const rotateXRaw = useMotionValue(0);
  const rotateYRaw = useMotionValue(0);
  const rotateX = useSpring(rotateXRaw, { stiffness: 240, damping: 24 });
  const rotateY = useSpring(rotateYRaw, { stiffness: 240, damping: 24 });

  useEffect(() => {
    const interval = window.setInterval(() => {
      setElapsedOffset((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const displayDetails =
    customDetails && customDetails.trim().length > 0
      ? customDetails.trim()
      : preset.details;

  const formattedTime = formatElapsed(preset.initialSeconds + elapsedOffset);

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    event.currentTarget.style.setProperty("--mx", `${x}px`);
    event.currentTarget.style.setProperty("--my", `${y}px`);

    const px = (x / Math.max(rect.width, 1) - 0.5) * 2;
    const py = (y / Math.max(rect.height, 1) - 0.5) * 2;
    rotateYRaw.set(px * 6);
    rotateXRaw.set(-py * 6);
  };

  const handlePointerLeave = () => {
    rotateXRaw.set(0);
    rotateYRaw.set(0);
  };

  const handlePreviewButtonClick = (label: string) => {
    setClickedButton(label);
    window.setTimeout(() => {
      setClickedButton((curr) => (curr === label ? null : curr));
    }, 1400);
  };

  return (
    <div style={{ perspective: 1000 }}>
      <m.div
        style={{ rotateX, rotateY }}
        whileHover={{ y: -6 }}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        className="mono-card group/preview relative overflow-hidden rounded-2xl border-white/20 shadow-[0_28px_90px_rgba(0,0,0,0.75)] transition-colors hover:border-white/35"
      >
        {/* Cursor Specular Sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 opacity-0 transition-opacity duration-300 group-hover/preview:opacity-100"
          style={{
            background:
              "radial-gradient(300px circle at var(--mx, 50%) var(--my, 30%), rgba(255,255,255,0.12), transparent 65%)",
          }}
        />

        {/* Metallic Top Rim Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-px bg-gradient-to-r from-transparent via-white/75 to-transparent"
        />

        {/* Monochrome Banner */}
        <div className="relative h-24 w-full overflow-hidden border-b border-white/10 bg-gradient-to-br from-zinc-800 via-zinc-900 to-[#070708]">
          <div
            className="absolute inset-0 opacity-30"
            style={{
              backgroundImage:
                "radial-gradient(circle at 78% 28%, rgba(255,255,255,0.48), transparent 55%)",
            }}
          />
          <span className="absolute right-3 top-3 rounded-full border border-white/15 bg-black/65 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-zinc-200 backdrop-blur-sm">
            {lang === "vi" ? "Xem trước trực tiếp" : "Live Preview"}
          </span>
        </div>

        <div className="relative z-10 px-5 pb-5">
          {/* Real Profile Avatar + Online Status */}
          <div className="-mt-10 mb-3 flex items-end justify-between">
            <div className="relative h-[72px] w-[72px] rounded-full border-4 border-[#0c0c0e] bg-zinc-900 shadow-lg transition-transform duration-300 group-hover/preview:scale-105">
              <Image
                src="/astra/pin-4.jpg"
                alt="dichvudiscord.xyz profile avatar"
                width={72}
                height={72}
                className="h-full w-full rounded-full object-cover"
              />
              <span
                title="Online"
                className="absolute bottom-0 right-0 h-4 w-4 rounded-full border-[3px] border-[#0c0c0e] bg-[#23a55a]"
              />
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/[0.05] px-2 py-1 font-mono text-[11px] text-zinc-200">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#23a55a]" />
              <span>RPC · LIVE</span>
            </span>
          </div>

          {/* Display Name */}
          <div className="mb-4">
            <div className="flex items-center gap-2">
              <span className="text-base font-semibold text-white">
                dichvudiscord.xyz
              </span>
              <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-200">
                STUDIO
              </span>
            </div>
            <p className="text-xs text-zinc-400">@dichvudiscord.xyz</p>
          </div>

          {/* Rich Presence Inset Widget with Blur-Fade Switch */}
          <div className="min-h-[172px] rounded-xl border border-white/10 bg-[#08080a]/90 p-3.5">
            <AnimatePresence mode="wait">
              <m.div
                key={preset.id}
                initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -10, filter: "blur(4px)" }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              >
                <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  {preset.activityType}
                </p>

                <div className="flex items-start gap-3.5">
                  <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-gradient-to-br from-white/15 via-zinc-900 to-black text-white shadow-md">
                    {preset.artwork ? (
                      <Image
                        src={preset.artwork}
                        alt={preset.title}
                        width={64}
                        height={64}
                        className="h-full w-full rounded-xl object-cover"
                      />
                    ) : (
                      <PresetIcon iconKey={preset.iconKey} className="h-7 w-7" />
                    )}
                    <span className="absolute -bottom-1.5 -right-1.5 rounded-md border border-[#08080a] bg-white px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#050505]">
                      {preset.badgeText}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-white">
                      {preset.title}
                    </p>
                    <p className="truncate text-xs text-zinc-300">
                      {displayDetails}
                    </p>
                    <p className="truncate text-xs text-zinc-400">
                      {preset.state}
                    </p>
                    <p className="mt-1 font-mono text-[11px] tabular-nums text-zinc-400">
                      {formattedTime}{" "}
                      {lang === "vi" ? "đã trôi qua" : "elapsed"}
                    </p>
                  </div>
                </div>

                <div className="mt-3.5 grid grid-cols-2 gap-2">
                  {preset.buttons.map((btnLabel) => (
                    <button
                      key={btnLabel}
                      type="button"
                      onClick={() => handlePreviewButtonClick(btnLabel)}
                      className="truncate rounded-lg border border-white/10 bg-white/[0.06] px-3 py-2 text-xs font-medium text-zinc-200 transition-all hover:border-white/30 hover:bg-white/[0.14] hover:text-white active:scale-[0.98]"
                    >
                      {clickedButton === btnLabel
                        ? lang === "vi"
                          ? "Link mẫu"
                          : "Preview Link"
                        : btnLabel}
                    </button>
                  ))}
                </div>
              </m.div>
            </AnimatePresence>
          </div>
        </div>
      </m.div>
    </div>
  );
}
