
import {
  useEffect,
  useMemo,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { AnimatePresence, m, useMotionValue, useSpring } from "framer-motion";
import {
  CalendarClock,
  Check,
  Command,
  CornerDownLeft,
  ImageIcon,
  KeyRound,
  Layers,
  LayoutDashboard,
  Power,
  RefreshCw,
  Search,
  Sliders,
  Sparkles,
} from "lucide-react";
import {
  BUILTIN_TEMPLATES,
  updatePresenceConfig,
  type DiscordStatus,
} from "@/astra/lib/dashboard-store";
import { cn } from "@/astra/lib/cn";

export interface SpotlightTiltCardProps {
  children: ReactNode;
  className?: string;
  spotlightSize?: number;
  disableTilt?: boolean;
  onClick?: () => void;
}

export function SpotlightTiltCard({
  children,
  className,
  spotlightSize = 280,
  disableTilt = false,
  onClick,
}: SpotlightTiltCardProps) {
  const rotateXRaw = useMotionValue(0);
  const rotateYRaw = useMotionValue(0);
  const rotateX = useSpring(rotateXRaw, { stiffness: 260, damping: 24 });
  const rotateY = useSpring(rotateYRaw, { stiffness: 260, damping: 24 });

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    e.currentTarget.style.setProperty("--mx", `${x}px`);
    e.currentTarget.style.setProperty("--my", `${y}px`);
    if (!disableTilt) {
      rotateYRaw.set(((x / Math.max(rect.width, 1) - 0.5) * 2) * 3.2);
      rotateXRaw.set(-((y / Math.max(rect.height, 1) - 0.5) * 2) * 3.2);
    }
  };

  const handlePointerLeave = () => {
    if (!disableTilt) {
      rotateXRaw.set(0);
      rotateYRaw.set(0);
    }
  };

  return (
    <div style={disableTilt ? undefined : { perspective: 1000 }} className="h-full">
      <m.div
        style={disableTilt ? undefined : { rotateX, rotateY }}
        whileHover={disableTilt ? { y: -2 } : undefined}
        transition={{ duration: 0.2 }}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onClick={onClick}
        className={cn(
          "mono-card group/spot relative overflow-hidden rounded-2xl border-white/12 bg-[#08090e]/95 transition-colors hover:border-white/28",
          onClick && "cursor-pointer",
          className
        )}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 opacity-0 transition-opacity duration-300 group-hover/spot:opacity-100"
          style={{
            background: `radial-gradient(${spotlightSize}px circle at var(--mx, 50%) var(--my, 25%), rgba(255,255,255,0.09), transparent 68%)`,
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-px bg-gradient-to-r from-transparent via-white/65 to-transparent opacity-70"
        />
        {children}
      </m.div>
    </div>
  );
}

interface SparkDay {
  dayVi: string;
  dayEn: string;
  uptime: number;
  hours: string;
}

const SPARK_DAYS: SparkDay[] = [
  { dayVi: "T2", dayEn: "Mon", uptime: 95.8, hours: "23.0h" },
  { dayVi: "T3", dayEn: "Tue", uptime: 98.4, hours: "23.6h" },
  { dayVi: "T4", dayEn: "Wed", uptime: 97.2, hours: "23.3h" },
  { dayVi: "T5", dayEn: "Thu", uptime: 99.1, hours: "23.8h" },
  { dayVi: "T6", dayEn: "Fri", uptime: 98.9, hours: "23.7h" },
  { dayVi: "T7", dayEn: "Sat", uptime: 99.9, hours: "24h" },
  { dayVi: "CN", dayEn: "Sun", uptime: 99.98, hours: "24h" },
];

const CHART_W = 560;
const CHART_H = 132;
const PAD_X = 18;
const PAD_TOP = 18;
const PAD_BOTTOM = 16;

function buildSparkGeometry() {
  const minVal = 93.5;
  const maxVal = 100.4;
  const plotW = CHART_W - PAD_X * 2;
  const plotH = CHART_H - PAD_TOP - PAD_BOTTOM;

  const coords = SPARK_DAYS.map((pt, i) => {
    const x = PAD_X + (i / (SPARK_DAYS.length - 1)) * plotW;
    const norm = (pt.uptime - minVal) / (maxVal - minVal);
    const y = PAD_TOP + (1 - norm) * plotH;
    return { x, y, ...pt };
  });

  let linePath = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const curr = coords[i];
    const next = coords[i + 1];
    const midX = ((curr.x + next.x) / 2).toFixed(1);
    linePath += ` C ${midX} ${curr.y.toFixed(1)}, ${midX} ${next.y.toFixed(1)}, ${next.x.toFixed(1)} ${next.y.toFixed(1)}`;
  }

  const bottomY = CHART_H - PAD_BOTTOM;
  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${bottomY} L ${coords[0].x.toFixed(1)} ${bottomY} Z`;

  return { coords, linePath, areaPath };
}

const SPARK_GEOMETRY = buildSparkGeometry();

export function ActivitySparkChart({
  enabled,
  lang,
}: {
  enabled: boolean;
  lang: "vi" | "en";
}) {
  const [activeIdx, setActiveIdx] = useState(5);
  const activePoint = SPARK_GEOMETRY.coords[activeIdx] ?? SPARK_GEOMETRY.coords[6];
  const leftPct = (activePoint.x / CHART_W) * 100;
  const topPct = (activePoint.y / CHART_H) * 100;

  return (
    <div className="relative select-none">
      {/* Interactive SVG Area Sparkline */}
      <div className="relative h-[132px] w-full">
        {/* Floating Dark Glass Tooltip */}
        <m.div
          animate={{
            left: `${Math.min(82, Math.max(18, leftPct))}%`,
            top: `${Math.max(4, topPct - 24)}%`,
          }}
          transition={{ type: "spring", stiffness: 360, damping: 28 }}
          className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full rounded-lg border border-white/15 bg-[#0e1017]/95 px-2.5 py-1 font-mono text-[10px] font-semibold text-white shadow-[0_10px_28px_rgba(0,0,0,0.85)] backdrop-blur-md whitespace-nowrap"
        >
          <span>{activePoint.uptime}%</span>
          <span className="mx-1 text-zinc-500">•</span>
          <span className={enabled ? "text-emerald-300" : "text-zinc-400"}>
            {activePoint.hours}
          </span>
        </m.div>

        <svg
          viewBox={`0 0 ${CHART_W} ${CHART_H}`}
          preserveAspectRatio="none"
          className="h-full w-full overflow-visible"
          role="img"
          aria-label={
            lang === "vi"
              ? "Biểu đồ hoạt động Presence 7 ngày"
              : "7-Day Presence Activity chart"
          }
        >
          <defs>
            <linearGradient id="astra-spark-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity={enabled ? "0.24" : "0.1"} />
              <stop offset="75%" stopColor="#ffffff" stopOpacity="0.04" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="astra-beam-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Subtle horizontal dashed gridlines */}
          {[0.25, 0.52, 0.8].map((ratio) => {
            const y = (CHART_H * ratio).toFixed(1);
            return (
              <line
                key={ratio}
                x1={PAD_X}
                x2={CHART_W - PAD_X}
                y1={y}
                y2={y}
                stroke="rgba(255,255,255,0.06)"
                strokeDasharray="3 4"
              />
            );
          })}

          {/* Vertical glow beam on active point */}
          <line
            x1={activePoint.x}
            x2={activePoint.x}
            y1={activePoint.y}
            y2={CHART_H - PAD_BOTTOM}
            stroke="url(#astra-beam-grad)"
            strokeWidth={6}
            className="transition-all duration-200"
          />

          {/* Area Gradient Fill */}
          <m.path
            d={SPARK_GEOMETRY.areaPath}
            fill="url(#astra-spark-fill)"
            initial={{ opacity: 0 }}
            animate={{ opacity: enabled ? 1 : 0.45 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          />

          {/* Smooth Monochrome White Line */}
          <m.path
            d={SPARK_GEOMETRY.linePath}
            fill="none"
            stroke="#ffffff"
            strokeWidth={2.2}
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0.3 }}
            animate={{ pathLength: 1, opacity: enabled ? 1 : 0.45 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          />

          {/* Interactive Hit Targets */}
          {SPARK_GEOMETRY.coords.map((pt, idx) => {
            const isSelected = idx === activeIdx;
            return (
              <g key={pt.dayEn}>
                {isSelected && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={9}
                    fill={enabled ? "rgba(52,211,153,0.18)" : "rgba(255,255,255,0.12)"}
                  />
                )}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isSelected ? 4 : 2.2}
                  fill={isSelected ? "#ffffff" : "rgba(255,255,255,0.45)"}
                  stroke={isSelected ? "#050507" : "none"}
                  strokeWidth={1.5}
                />
                <rect
                  x={pt.x - 28}
                  y={0}
                  width={56}
                  height={CHART_H}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => setActiveIdx(idx)}
                />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Day Axis Labels */}
      <div className="mt-1 grid grid-cols-7 px-2 text-center font-mono text-[10px]">
        {SPARK_GEOMETRY.coords.map((pt, idx) => (
          <button
            key={pt.dayEn}
            type="button"
            onClick={() => setActiveIdx(idx)}
            onMouseEnter={() => setActiveIdx(idx)}
            className={cn(
              "rounded py-0.5 transition-colors",
              idx === activeIdx
                ? "font-semibold text-white"
                : "text-zinc-500 hover:text-zinc-300"
            )}
          >
            {lang === "vi" ? pt.dayVi : pt.dayEn}
          </button>
        ))}
      </div>
    </div>
  );
}

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  workspaceKey: string;
  presenceEnabled: boolean;
  discordStatus: DiscordStatus;
  lang: "vi" | "en";
  onSelectTab: (tab: "overview" | "studio" | "templates" | "assets") => void;
  onSelectStudioSubTab: (sub: "rpc" | "status" | "rotate" | "schedule") => void;
  onTogglePresence: () => void;
  onNavigateHref: (href: string) => void;
}

interface PaletteCommand {
  id: string;
  groupVi: string;
  groupEn: string;
  labelVi: string;
  labelEn: string;
  hintVi?: string;
  hintEn?: string;
  keywords: string;
  active?: boolean;
  Icon: typeof Command;
  run: () => void;
}

function CommandPaletteInner({
  onClose,
  workspaceKey,
  presenceEnabled,
  discordStatus,
  lang,
  onSelectTab,
  onSelectStudioSubTab,
  onTogglePresence,
  onNavigateHref,
}: Omit<CommandPaletteProps, "open">) {
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);

  const commands = useMemo<PaletteCommand[]>(() => {
    const base: PaletteCommand[] = [
      {
        id: "toggle-rpc",
        groupVi: "Điều khiển nhanh",
        groupEn: "Quick Controls",
        labelVi: presenceEnabled
          ? "Tạm dừng Presence 24/7"
          : "Bật Presence 24/7 ngay",
        labelEn: presenceEnabled
          ? "Pause 24/7 Presence"
          : "Enable 24/7 Presence",
        hintVi: presenceEnabled ? "Đang bật" : "Đang tắt",
        hintEn: presenceEnabled ? "Active" : "Paused",
        keywords: "toggle power rpc live bat tat on off",
        Icon: Power,
        run: () => {
          onTogglePresence();
          onClose();
        },
      },
      {
        id: "nav-overview",
        groupVi: "Điều hướng",
        groupEn: "Navigation",
        labelVi: "Mở Tổng quan",
        labelEn: "Go to Overview",
        hintVi: "Tab 1",
        hintEn: "Tab 1",
        keywords: "overview tong quan dashboard",
        Icon: LayoutDashboard,
        run: () => {
          onSelectTab("overview");
          onClose();
        },
      },
      {
        id: "nav-studio-rpc",
        groupVi: "Studio",
        groupEn: "Studio",
        labelVi: "Presence Studio · Rich Presence",
        labelEn: "Presence Studio · Rich Presence",
        hintVi: "Font & Platform",
        hintEn: "Fonts & Platforms",
        keywords: "studio rich presence rpc text image button font ps5 spotify",
        Icon: Sliders,
        run: () => {
          onSelectStudioSubTab("rpc");
          onClose();
        },
      },
      {
        id: "nav-studio-status",
        groupVi: "Studio",
        groupEn: "Studio",
        labelVi: "Presence Studio · Custom Status & VR",
        labelEn: "Presence Studio · Custom Status & VR",
        hintVi: "Status bubble",
        hintEn: "Status bubble",
        keywords: "custom status online idle dnd invisible vr rotator",
        Icon: Sparkles,
        run: () => {
          onSelectStudioSubTab("status");
          onClose();
        },
      },
      {
        id: "nav-studio-rotate",
        groupVi: "Studio",
        groupEn: "Studio",
        labelVi: "Presence Studio · Xoay vòng RPC",
        labelEn: "Presence Studio · RPC Rotation",
        hintVi: "Static / Loop / Random",
        hintEn: "Static / Loop / Random",
        keywords: "rotate xoay vong loop random reload interval",
        Icon: RefreshCw,
        run: () => {
          onSelectStudioSubTab("rotate");
          onClose();
        },
      },
      {
        id: "nav-studio-schedule",
        groupVi: "Studio",
        groupEn: "Studio",
        labelVi: "Presence Studio · Lịch trình theo giờ",
        labelEn: "Presence Studio · Timed Schedule",
        hintVi: "Timezone & Slots",
        hintEn: "Timezone & Slots",
        keywords: "schedule lich trinh timezone daily weekly",
        Icon: CalendarClock,
        run: () => {
          onSelectStudioSubTab("schedule");
          onClose();
        },
      },
      {
        id: "nav-templates",
        groupVi: "Điều hướng",
        groupEn: "Navigation",
        labelVi: "Mở Mẫu có sẵn (Templates)",
        labelEn: "Open Templates Library",
        hintVi: "Presets & JSON",
        hintEn: "Presets & JSON",
        keywords: "templates mau preset json",
        Icon: Layers,
        run: () => {
          onSelectTab("templates");
          onClose();
        },
      },
      {
        id: "nav-assets",
        groupVi: "Điều hướng",
        groupEn: "Navigation",
        labelVi: "Mở Thư viện ảnh (Assets)",
        labelEn: "Open Assets Gallery",
        hintVi: "Upload / URL",
        hintEn: "Upload / URL",
        keywords: "assets gallery thu vien anh upload image url",
        Icon: ImageIcon,
        run: () => {
          onSelectTab("assets");
          onClose();
        },
      },
      {
        id: "status-online",
        groupVi: "Trạng thái Discord",
        groupEn: "Discord Status",
        labelVi: "Đặt trạng thái: Trực tuyến (Online)",
        labelEn: "Set status: Online",
        active: discordStatus === "online",
        keywords: "status online xanh truc tuyen",
        Icon: Check,
        run: () => {
          updatePresenceConfig(workspaceKey, { discordStatus: "online" });
          onClose();
        },
      },
      {
        id: "status-idle",
        groupVi: "Trạng thái Discord",
        groupEn: "Discord Status",
        labelVi: "Đặt trạng thái: Chờ (Idle)",
        labelEn: "Set status: Idle",
        active: discordStatus === "idle",
        keywords: "status idle cho vang",
        Icon: Check,
        run: () => {
          updatePresenceConfig(workspaceKey, { discordStatus: "idle" });
          onClose();
        },
      },
      {
        id: "status-dnd",
        groupVi: "Trạng thái Discord",
        groupEn: "Discord Status",
        labelVi: "Đặt trạng thái: Không làm phiền (DND)",
        labelEn: "Set status: Do Not Disturb",
        active: discordStatus === "dnd",
        keywords: "status dnd do khong lam phien",
        Icon: Check,
        run: () => {
          updatePresenceConfig(workspaceKey, { discordStatus: "dnd" });
          onClose();
        },
      },
      {
        id: "nav-select",
        groupVi: "Tài khoản",
        groupEn: "Account",
        labelVi: "Chuyển sang trang chọn Token / Slot",
        labelEn: "Switch Discord Token / Slot",
        hintVi: "/select",
        hintEn: "/select",
        keywords: "switch account token select doi tai khoan",
        Icon: KeyRound,
        run: () => {
          onNavigateHref("/select");
          onClose();
        },
      },
    ];

    const tplCommands: PaletteCommand[] = BUILTIN_TEMPLATES.slice(0, 4).map(
      (tpl) => ({
        id: `apply-${tpl.id}`,
        groupVi: "Áp dụng nhanh Preset",
        groupEn: "Quick Apply Preset",
        labelVi: `Áp dụng: ${tpl.name}`,
        labelEn: `Apply: ${tpl.name}`,
        hintVi: tpl.category,
        hintEn: tpl.category,
        keywords: `template preset ${tpl.name} ${tpl.category} ${tpl.config.title ?? ""}`,
        Icon: Sparkles,
        run: () => {
          updatePresenceConfig(workspaceKey, { ...tpl.config, enabled: true });
          onSelectTab("studio");
          onClose();
        },
      })
    );

    return [...base, ...tplCommands];
  }, [
    discordStatus,
    onClose,
    onNavigateHref,
    onSelectStudioSubTab,
    onSelectTab,
    onTogglePresence,
    presenceEnabled,
    workspaceKey,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (c) =>
        c.labelVi.toLowerCase().includes(q) ||
        c.labelEn.toLowerCase().includes(q) ||
        c.keywords.toLowerCase().includes(q)
    );
  }, [commands, query]);

  const safeIndex = Math.min(selectedIndex, Math.max(0, filtered.length - 1));

  useEffect(() => {
    const handleGlobalKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", handleGlobalKey);
    return () => window.removeEventListener("keydown", handleGlobalKey);
  }, [onClose]);

  const handleInputKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (filtered.length > 0) {
        setSelectedIndex((safeIndex + 1) % filtered.length);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (filtered.length > 0) {
        setSelectedIndex((safeIndex - 1 + filtered.length) % filtered.length);
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = filtered[safeIndex];
      if (target) target.run();
    }
  };

  return (
    <m.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 px-4 pt-[12vh] backdrop-blur-md"
    >
      <m.div
        role="dialog"
        aria-modal="true"
        aria-label={lang === "vi" ? "Bảng lệnh nhanh" : "Command Palette"}
        initial={{ opacity: 0, scale: 0.96, y: -8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: -8 }}
        transition={{ type: "spring", stiffness: 420, damping: 32 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-white/15 bg-[#090a0f]/95 shadow-[0_32px_100px_rgba(0,0,0,0.9)]"
      >
        {/* Top Highlight Hairline */}
        <div
          aria-hidden="true"
          className="h-px w-full bg-gradient-to-r from-transparent via-white/70 to-transparent"
        />

        {/* Search Input Row */}
        <div className="flex items-center gap-3 border-b border-white/[0.08] px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-zinc-400" aria-hidden="true" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleInputKeyDown}
            placeholder={
              lang === "vi"
                ? "Tìm lệnh nhanh, chuyển tab, áp dụng Preset..."
                : "Type a command, jump to tab, or apply preset..."
            }
            className="w-full bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none"
          />
          <kbd className="rounded border border-white/15 bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
            ESC
          </kbd>
        </div>

        {/* Command List */}
        <div className="astra-scrollbar max-h-80 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-xs text-zinc-500">
              {lang === "vi"
                ? "Không có lệnh phù hợp với từ khóa."
                : "No matching commands."}
            </div>
          ) : (
            <div className="space-y-0.5">
              {filtered.map((item, idx) => {
                const Icon = item.Icon;
                const selected = idx === safeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setSelectedIndex(idx)}
                    onClick={item.run}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
                      selected
                        ? "bg-white text-[#050505]"
                        : "text-zinc-300 hover:bg-white/[0.05]"
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0",
                          selected
                            ? "text-[#050505]"
                            : item.active
                              ? "text-emerald-400"
                              : "text-zinc-400"
                        )}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold">
                          {lang === "vi" ? item.labelVi : item.labelEn}
                        </p>
                        <p
                          className={cn(
                            "text-[10px]",
                            selected ? "text-zinc-600" : "text-zinc-500"
                          )}
                        >
                          {lang === "vi" ? item.groupVi : item.groupEn}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {(item.hintVi || item.hintEn) && (
                        <span
                          className={cn(
                            "rounded-md px-2 py-0.5 font-mono text-[10px]",
                            selected
                              ? "bg-black/10 text-zinc-800"
                              : "border border-white/10 bg-white/[0.04] text-zinc-400"
                          )}
                        >
                          {lang === "vi" ? item.hintVi : item.hintEn}
                        </span>
                      )}
                      {selected && (
                        <CornerDownLeft
                          className="h-3.5 w-3.5 text-zinc-700"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer Hint */}
        <div className="flex items-center justify-between border-t border-white/[0.08] bg-black/50 px-4 py-2 font-mono text-[10px] text-zinc-500">
          <span>
            {lang === "vi"
              ? "↑↓ Di chuyển · Enter Thực thi"
              : "↑↓ Navigate · Enter Execute"}
          </span>
          <span>Ctrl + K</span>
        </div>
      </m.div>
    </m.div>
  );
}

export function CommandPalette(props: CommandPaletteProps) {
  return (
    <AnimatePresence>
      {props.open && (
        <CommandPaletteInner
          onClose={props.onClose}
          workspaceKey={props.workspaceKey}
          presenceEnabled={props.presenceEnabled}
          discordStatus={props.discordStatus}
          lang={props.lang}
          onSelectTab={props.onSelectTab}
          onSelectStudioSubTab={props.onSelectStudioSubTab}
          onTogglePresence={props.onTogglePresence}
          onNavigateHref={props.onNavigateHref}
        />
      )}
    </AnimatePresence>
  );
}
