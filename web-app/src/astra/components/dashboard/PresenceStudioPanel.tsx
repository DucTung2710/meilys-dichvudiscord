
import { useState, type FormEvent, type ReactNode } from "react";
import Image from "@/astra/next/image";
import { AnimatePresence, m } from "framer-motion";
import {
  AlertCircle,
  BookmarkPlus,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  Glasses,
  Globe,
  ImageIcon,
  Link2,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Sliders,
  Smile,
  Sparkles,
  Trash2,
  Type,
  Users,
  X,
} from "lucide-react";
import { LiveDiscordProfileCard } from "@/astra/components/dashboard/LiveDiscordProfileCard";
import {
  addCustomEmoji,
  addRpcSlot,
  BUILTIN_ASSETS,
  BUILTIN_TEMPLATES,
  deleteCustomEmoji,
  deleteRpcSlot,
  duplicateRpcSlot,
  MAX_RPC_SLOTS,
  parseDiscordEmojiInput,
  renameRpcSlot,
  resetPresenceConfig,
  saveCustomTemplate,
  selectRpcSlot,
  toggleRpcSlotEnabled,
  updatePresenceConfig,
  type ActivityKind,
  type CustomEmojiItem,
  type DashboardWorkspaceData,
  type DiscordStatus,
  type PlatformBadge,
  type PresenceMode,
  type ScheduleEntryItem,
  type TimestampMode,
} from "@/astra/lib/dashboard-store";
import { FONT_OPTIONS } from "@/astra/lib/fonts";
import { VARIABLE_GROUPS } from "@/astra/lib/variables";
import { cn } from "@/astra/lib/cn";

export type StudioSubTab = "rpc" | "status" | "rotate" | "schedule";
type VariableTargetField = "title" | "details" | "state" | "customStatusText";

export interface PresenceStudioPanelProps {
  workspaceKey: string;
  data: DashboardWorkspaceData;
  displayName: string;
  username: string;
  avatarUrl: string;
  bannerUrl?: string | null;
  bannerColor?: string | null;
  planBadge: string;
  discordId?: string;
  slotsText?: string;
  subTab?: StudioSubTab;
  onSubTabChange?: (sub: StudioSubTab) => void;
  lang: "vi" | "en";
}

function isValidHttpUrl(val: string): boolean {
  const clean = val.trim();
  if (!clean) return true;
  return clean.startsWith("https://") || clean.startsWith("http://");
}

function isPreviewSrc(url: string): boolean {
  const clean = url.trim();
  return (
    clean.startsWith("/") ||
    clean.startsWith("https://") ||
    clean.startsWith("http://") ||
    clean.startsWith("data:image/")
  );
}

const STANDARD_EMOJIS: Array<{ glyph: string; name: string }> = [
  { glyph: "✨", name: "sparkles star spark" },
  { glyph: "🌟", name: "glowing star twinkle cosmic" },
  { glyph: "🌙", name: "moon night crescent" },
  { glyph: "⚡", name: "lightning energy fast" },
  { glyph: "🔥", name: "fire flame lit" },
  { glyph: "💻", name: "laptop code dev" },
  { glyph: "🎧", name: "music headphones lofi" },
  { glyph: "🎮", name: "gaming controller" },
  { glyph: "👑", name: "crown king" },
  { glyph: "💎", name: "diamond gem nitro" },
  { glyph: "🛡️", name: "shield guard" },
  { glyph: "🚀", name: "rocket launch orbit" },
  { glyph: "🧠", name: "brain focus deep" },
  { glyph: "☕", name: "coffee chill" },
  { glyph: "🎯", name: "target rank focus" },
  { glyph: "✨", name: "sparkles glow" },
  { glyph: "🖤", name: "black heart noir" },
  { glyph: "🛸", name: "ufo space alien" },
  { glyph: "🎬", name: "movie watch cinema" },
  { glyph: "📡", name: "stream live signal" },
];

function DiscordStatusGlyph({
  status,
  className,
}: {
  status: DiscordStatus;
  className?: string;
}) {
  if (status === "idle") {
    return (
      <span
        className={cn(
          "relative inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#f0b232]",
          className
        )}
      >
        <span className="h-2.5 w-2.5 -translate-x-0.5 -translate-y-0.5 rounded-full bg-[#090a10]" />
      </span>
    );
  }
  if (status === "dnd") {
    return (
      <span
        className={cn(
          "relative inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#f23f43]",
          className
        )}
      >
        <span className="h-[2.5px] w-2.5 rounded-full bg-[#090a10]" />
      </span>
    );
  }
  if (status === "invisible") {
    return (
      <span
        className={cn(
          "inline-block h-4 w-4 shrink-0 rounded-full border-[3px] border-[#80848e] bg-[#090a10]",
          className
        )}
      />
    );
  }
  return (
    <span
      className={cn(
        "inline-block h-4 w-4 shrink-0 rounded-full bg-[#23a55a] shadow-[0_0_10px_rgba(35,165,90,0.55)]",
        className
      )}
    />
  );
}

function EmojiPickerDrawer({
  workspaceKey,
  customEmojis,
  selectedRaw,
  onSelect,
  onClose,
  lang,
}: {
  workspaceKey: string;
  customEmojis: CustomEmojiItem[];
  selectedRaw: string;
  onSelect: (emojiValue: string) => void;
  onClose: () => void;
  lang: "vi" | "en";
}) {
  const [tab, setTab] = useState<"standard" | "server">("server");
  const [search, setSearch] = useState("");
  const [emojiInput, setEmojiInput] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifyOkMsg, setVerifyOkMsg] = useState<string | null>(null);

  const q = search.trim().toLowerCase();
  const filteredStd = q
    ? STANDARD_EMOJIS.filter(
        (e) => e.name.includes(q) || e.glyph.includes(q)
      )
    : STANDARD_EMOJIS;

  const handleVerifyAndAdd = (e: FormEvent) => {
    e.preventDefault();
    setVerifyError(null);
    setVerifyOkMsg(null);
    const parsed = parseDiscordEmojiInput(emojiInput);
    if (!parsed) {
      setVerifyError(
        lang === "vi"
          ? "Định dạng hợp lệ: <:ten:ID>, <a:ten:ID> hoặc link Discord CDN."
          : "Paste <:name:ID>, <a:name:ID>, or Discord CDN emoji URL."
      );
      return;
    }

    setVerifying(true);
    const img = new window.Image();
    img.onload = () => {
      setVerifying(false);
      addCustomEmoji(workspaceKey, parsed);
      onSelect(parsed.raw);
      setEmojiInput("");
      setVerifyOkMsg(
        lang === "vi"
          ? `Emoji "${parsed.name}" khả dụng trên Discord CDN — đã gắn!`
          : `Emoji "${parsed.name}" verified & selected!`
      );
    };
    img.onerror = () => {
      setVerifying(false);
      setVerifyError(
        lang === "vi"
          ? "Không tải được emoji này từ Discord CDN (sai ID hoặc không khả dụng)."
          : "Emoji could not be loaded from Discord CDN."
      );
    };
    img.src = parsed.url;
  };

  return (
    <m.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="overflow-hidden"
    >
      <div className="rounded-2xl border border-white/18 bg-[#0b0c12] p-3.5 shadow-[0_18px_50px_rgba(0,0,0,0.85)]">
        {/* Tabs + Close */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5">
          <div className="inline-flex rounded-full border border-white/12 bg-black/60 p-0.5">
            {(
              [
                {
                  id: "server" as const,
                  label:
                    lang === "vi"
                      ? `Emoji Server (${customEmojis.length})`
                      : `Server Emojis (${customEmojis.length})`,
                },
                {
                  id: "standard" as const,
                  label: lang === "vi" ? "Emoji chuẩn" : "Standard",
                },
              ] as const
            ).map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={cn(
                    "relative rounded-full px-3 py-1 text-[11px] font-medium transition-colors",
                    active ? "text-[#050505]" : "text-zinc-400 hover:text-white"
                  )}
                >
                  {active && (
                    <m.span
                      layoutId="emoji-picker-tab"
                      transition={{ type: "spring", stiffness: 440, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-white shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{t.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-label="Close emoji picker"
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {tab === "standard" ? (
          <div className="space-y-2.5">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  lang === "vi"
                    ? "Tìm emoji (star, code, music, fire...)"
                    : "Search emoji (star, code, music, fire...)"
                }
                className="h-8 w-full rounded-xl border border-white/12 bg-black/60 pl-8 pr-3 text-xs text-white placeholder:text-zinc-500 focus:border-white/40 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
              {filteredStd.map((item) => {
                const isSelected = selectedRaw.trim() === item.glyph;
                return (
                  <m.button
                    key={item.glyph}
                    type="button"
                    title={item.name}
                    whileHover={{ scale: 1.15 }}
                    whileTap={{ scale: 0.92 }}
                    onClick={() => onSelect(item.glyph)}
                    className={cn(
                      "flex h-9 items-center justify-center rounded-xl border text-base transition-colors",
                      isSelected
                        ? "border-white bg-white/15"
                        : "border-white/10 bg-black/50 hover:border-white/30"
                    )}
                  >
                    {item.glyph}
                  </m.button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            <form onSubmit={handleVerifyAndAdd} className="flex gap-2">
              <input
                type="text"
                value={emojiInput}
                onChange={(e) => {
                  setEmojiInput(e.target.value);
                  setVerifyError(null);
                }}
                placeholder={
                  lang === "vi"
                    ? "Dán <:ten:ID>, <a:ten:ID> hoặc link CDN emoji server..."
                    : "Paste <:name:ID>, <a:name:ID> or Discord CDN emoji URL..."
                }
                className="h-8.5 min-w-0 flex-1 rounded-xl border border-white/12 bg-black/65 px-3 font-mono text-[11px] text-white placeholder:text-zinc-600 focus:border-white/40 focus:outline-none"
              />
              <button
                type="submit"
                disabled={verifying || !emojiInput.trim()}
                className="inline-flex h-8.5 shrink-0 items-center gap-1.5 rounded-xl bg-white px-3 text-[11px] font-semibold text-[#050505] transition-colors hover:bg-zinc-200 disabled:opacity-40"
              >
                {verifying ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{lang === "vi" ? "Kiểm tra & Thêm" : "Verify & Add"}</span>
              </button>
            </form>

            {verifyError && (
              <p className="flex items-center gap-1.5 rounded-lg border border-red-500/35 bg-red-500/10 px-2.5 py-1.5 text-[11px] text-red-200">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{verifyError}</span>
              </p>
            )}
            {verifyOkMsg && (
              <p className="flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] text-emerald-300">
                <Check className="h-3.5 w-3.5 shrink-0" />
                <span>{verifyOkMsg}</span>
              </p>
            )}

            {customEmojis.length === 0 ? (
              <p className="rounded-xl border border-dashed border-white/12 bg-black/40 px-3 py-4 text-center text-[11px] text-zinc-500">
                {lang === "vi"
                  ? "Mẹo: gõ \\:emoji: trong Discord để copy dạng <:ten:ID> rồi dán vào đây để kiểm tra và dùng ngay."
                  : "Tip: send \\:emoji: in Discord to copy <:name:ID> and verify it here."}
              </p>
            ) : (
              <div className="astra-scrollbar grid max-h-40 grid-cols-2 gap-1.5 overflow-y-auto sm:grid-cols-3">
                {customEmojis.map((em) => {
                  const isSelected = selectedRaw.trim() === em.raw;
                  return (
                    <div
                      key={em.id}
                      className={cn(
                        "group relative flex items-center justify-between gap-2 rounded-xl border p-2 transition-colors",
                        isSelected
                          ? "border-white bg-white/[0.1]"
                          : "border-white/10 bg-black/55 hover:border-white/30"
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => onSelect(em.raw)}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left"
                      >
                        <Image
                          src={em.url}
                          alt={em.name}
                          width={24}
                          height={24}
                          unoptimized
                          className="h-6 w-6 shrink-0 rounded object-contain"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-[11px] font-medium text-white">
                            :{em.name}:
                          </p>
                          <p className="font-mono text-[9px] text-emerald-300">
                            {em.animated ? "GIF · Usable" : "PNG · Usable"}
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        aria-label={`Delete ${em.name}`}
                        onClick={() => deleteCustomEmoji(workspaceKey, em.id)}
                        className="shrink-0 rounded-lg p-1 text-zinc-500 opacity-75 hover:bg-white/10 hover:text-red-300 group-hover:opacity-100"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </m.div>
  );
}

const RELOAD_INTERVALS = [
  { sec: 5, label: "5s" },
  { sec: 10, label: "10s" },
  { sec: 20, label: "20s" },
  { sec: 60, label: "1m" },
  { sec: 120, label: "2m" },
  { sec: 180, label: "3m" },
  { sec: 300, label: "5m" },
  { sec: 600, label: "10m" },
  { sec: 3600, label: "1h" },
];

const WEEKDAYS_VI = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
const WEEKDAYS_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const PLATFORM_PILLS: Array<{
  id: PlatformBadge;
  label: string;
  icon?: string;
}> = [
  { id: "none", label: "None" },
  { id: "ps5", label: "PS5", icon: "/astra/playing/playstation.svg" },
  { id: "xbox", label: "Xbox", icon: "/astra/playing/xbox.svg" },
  { id: "meta_quest", label: "Quest", icon: "/astra/playing/metaquest.svg" },
  { id: "spotify", label: "Spotify", icon: "/astra/playing/spotify.svg" },
  { id: "youtube", label: "YouTube", icon: "/astra/playing/youtube.svg" },
  { id: "twitch", label: "Twitch", icon: "/astra/playing/twitch.svg" },
];

const TIMEZONES = [
  "Asia/Ho_Chi_Minh",
  "Asia/Tokyo",
  "Asia/Seoul",
  "UTC",
  "Europe/London",
  "America/New_York",
];

function StudioAccordion({
  title,
  summary,
  icon,
  open,
  onToggle,
  children,
}: {
  title: string;
  summary?: string;
  icon: ReactNode;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-black/45">
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-white/[0.03]"
      >
        <div className="flex min-w-0 items-center gap-2">
          <span className="text-zinc-300">{icon}</span>
          <span className="truncate text-xs font-semibold text-white">
            {title}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {summary && (
            <span className="hidden rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] text-zinc-400 sm:inline-block">
              {summary}
            </span>
          )}
          <ChevronDown
            className={cn(
              "h-4 w-4 text-zinc-400 transition-transform duration-200",
              open && "rotate-180 text-white"
            )}
            aria-hidden="true"
          />
        </div>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <m.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="space-y-3 border-t border-white/[0.07] p-4">
              {children}
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function VariablePickerDrawer({
  targetField,
  onInsert,
  onClose,
  lang,
}: {
  targetField: VariableTargetField;
  onInsert: (token: string) => void;
  onClose: () => void;
  lang: "vi" | "en";
}) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  const filtered = VARIABLE_GROUPS.map((g) => ({
    ...g,
    items: g.items.filter(
      (it) =>
        !q ||
        it.token.toLowerCase().includes(q) ||
        it.labelVi.toLowerCase().includes(q) ||
        it.labelEn.toLowerCase().includes(q)
    ),
  })).filter((g) => g.items.length > 0);

  return (
    <m.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.2 }}
      className="overflow-hidden"
    >
      <div className="rounded-2xl border border-white/20 bg-[#0d0e14] p-3.5 shadow-[0_16px_50px_rgba(0,0,0,0.8)]">
        <div className="flex items-center justify-between gap-2 pb-2.5">
          <div className="flex items-center gap-2">
            <Sparkles
              className="h-3.5 w-3.5 text-emerald-300"
              aria-hidden="true"
            />
            <span className="text-xs font-semibold text-white">
              {lang === "vi" ? "Chèn biến động vào:" : "Insert variable into:"}{" "}
              <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px]">
                {targetField}
              </code>
            </span>
          </div>
          <button
            type="button"
            aria-label="Close variable picker"
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="relative mb-2.5">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              lang === "vi"
                ? "Tìm {time}, {plan}, {uptime}, {city}..."
                : "Search {time}, {plan}, {uptime}, {city}..."
            }
            className="h-8 w-full rounded-xl border border-white/12 bg-black/60 pl-8 pr-3 text-xs text-white placeholder:text-zinc-500 focus:border-white/40 focus:outline-none"
          />
        </div>

        <div className="astra-scrollbar max-h-52 space-y-3 overflow-y-auto pr-1">
          {filtered.map((grp) => (
            <div key={grp.id}>
              <p className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                {lang === "vi" ? grp.labelVi : grp.labelEn}
              </p>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {grp.items.map((item) => (
                  <button
                    key={item.token}
                    type="button"
                    onClick={() => onInsert(item.token)}
                    className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-black/50 px-2.5 py-1.5 text-left transition-colors hover:border-white/35 hover:bg-white/[0.08]"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-mono text-[11px] font-medium text-emerald-300">
                        {item.token}
                      </p>
                      <p className="truncate text-[10px] text-zinc-400">
                        {lang === "vi" ? item.labelVi : item.labelEn}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-zinc-500">
                      {item.example}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </m.div>
  );
}

export function PresenceStudioPanel({
  workspaceKey,
  data,
  displayName,
  username,
  avatarUrl,
  bannerUrl,
  bannerColor,
  planBadge,
  discordId,
  slotsText,
  subTab: controlledSubTab,
  onSubTabChange,
  lang,
}: PresenceStudioPanelProps) {
  const { presence, customTemplates, customAssets } = data;
  const [internalSubTab, setInternalSubTab] = useState<StudioSubTab>("rpc");
  const subTab = controlledSubTab ?? internalSubTab;
  const setSubTab = (next: StudioSubTab) => {
    setInternalSubTab(next);
    onSubTabChange?.(next);
  };

  // Collapsible accordions inside Rich Presence tab
  const [openContentAcc, setOpenContentAcc] = useState(true);
  const [openMediaAcc, setOpenMediaAcc] = useState(true);
  const [openAdvancedAcc, setOpenAdvancedAcc] = useState(true);

  const [stripTarget, setStripTarget] = useState<"large" | "small">("large");
  const [varPickerTarget, setVarPickerTarget] =
    useState<VariableTargetField | null>(null);
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [sheenKey, setSheenKey] = useState(0);

  const [saveTplOpen, setSaveTplOpen] = useState(false);
  const [tplName, setTplName] = useState("");
  const [tplSavedFeedback, setTplSavedFeedback] = useState(false);

  // Schedule new slot state
  const [newWeekday, setNewWeekday] = useState(1);
  const [newTime, setNewTime] = useState("12:00");
  const [newTemplateId, setNewTemplateId] = useState(
    BUILTIN_TEMPLATES[0]?.id ?? "tpl_vscode"
  );

  const allAssets = [...customAssets, ...BUILTIN_ASSETS];
  const allTemplates = [...customTemplates, ...BUILTIN_TEMPLATES];
  const activeRpcSlot =
    data.rpcSlots.find((s) => s.id === data.activeRpcId) ?? data.rpcSlots[0];
  const enabledRpcCount = data.rpcSlots.filter((s) => s.enabled).length;

  const handleSaveSnapshot = () => {
    updatePresenceConfig(workspaceKey, { ...presence });
    setSavedFeedback(true);
    setSheenKey((k) => k + 1);
    window.setTimeout(() => setSavedFeedback(false), 1800);
  };

  const handleSaveAsTemplate = (e: FormEvent) => {
    e.preventDefault();
    saveCustomTemplate(workspaceKey, {
      name: tplName.trim() || presence.title || "Custom Preset",
      category: "Custom",
      config: { ...presence },
    });
    setTplName("");
    setSaveTplOpen(false);
    setTplSavedFeedback(true);
    setSheenKey((k) => k + 1);
    window.setTimeout(() => setTplSavedFeedback(false), 2000);
  };

  const handleInsertVariable = (token: string) => {
    if (!varPickerTarget) return;
    const prev = presence[varPickerTarget] || "";
    const sep = prev && !prev.endsWith(" ") ? " " : "";
    updatePresenceConfig(workspaceKey, {
      [varPickerTarget]: `${prev}${sep}${token}`,
    });
  };

  const handleToggleRotateTpl = (id: string) => {
    const exists = presence.rotatingTemplateIds.includes(id);
    const nextIds = exists
      ? presence.rotatingTemplateIds.filter((tid) => tid !== id)
      : [...presence.rotatingTemplateIds, id];
    updatePresenceConfig(workspaceKey, { rotatingTemplateIds: nextIds });
  };

  const handleAddScheduleEntry = (e: FormEvent) => {
    e.preventDefault();
    const item: ScheduleEntryItem = {
      id: `sch_${Date.now()}`,
      weekday: presence.scheduleMode === "daily" ? 1 : newWeekday,
      time: newTime || "12:00",
      templateId: newTemplateId,
    };
    const nextEntries = [...presence.scheduleEntries, item].sort((a, b) =>
      a.weekday !== b.weekday
        ? a.weekday - b.weekday
        : a.time.localeCompare(b.time)
    );
    updatePresenceConfig(workspaceKey, { scheduleEntries: nextEntries });
  };

  const handleDeleteScheduleEntry = (id: string) => {
    updatePresenceConfig(workspaceKey, {
      scheduleEntries: presence.scheduleEntries.filter((e) => e.id !== id),
    });
  };

  const activityKinds: Array<{ id: ActivityKind; label: string }> = [
    { id: "playing", label: "Playing" },
    { id: "listening", label: "Listening" },
    { id: "watching", label: "Watching" },
    { id: "streaming", label: "Streaming" },
    { id: "competing", label: "Competing" },
  ];

  const timestampModes: Array<{
    id: TimestampMode;
    labelVi: string;
    labelEn: string;
  }> = [
    { id: "none", labelVi: "Tắt", labelEn: "Off" },
    { id: "elapsed", labelVi: "Đếm tiến", labelEn: "Elapsed" },
    { id: "countdown", labelVi: "Đếm ngược", labelEn: "Countdown" },
  ];

  const statusOptions: Array<{
    id: DiscordStatus;
    labelVi: string;
    labelEn: string;
    subVi: string;
    subEn: string;
  }> = [
    {
      id: "online",
      labelVi: "Trực tuyến",
      labelEn: "Online",
      subVi: "Hiển thị đang online",
      subEn: "Show as active",
    },
    {
      id: "idle",
      labelVi: "Chờ",
      labelEn: "Idle",
      subVi: "Đánh dấu tạm vắng",
      subEn: "Away status moon",
    },
    {
      id: "dnd",
      labelVi: "Không làm phiền",
      labelEn: "Do Not Disturb",
      subVi: "Tắt toàn bộ thông báo",
      subEn: "Silence notifications",
    },
    {
      id: "invisible",
      labelVi: "Ẩn",
      labelEn: "Invisible",
      subVi: "Ẩn trạng thái trực tuyến",
      subEn: "Appear offline",
    },
  ];

  const subTabs: Array<{
    id: StudioSubTab;
    label: string;
    Icon: typeof Sliders;
  }> = [
    { id: "rpc", label: "Rich Presence", Icon: Sliders },
    {
      id: "status",
      label: "Custom Status",
      Icon: Sparkles,
    },
    {
      id: "rotate",
      label: lang === "vi" ? "Xoay vòng RPC" : "Rotating RPC",
      Icon: RefreshCw,
    },
    {
      id: "schedule",
      label: lang === "vi" ? "Lịch trình" : "Schedule",
      Icon: CalendarClock,
    },
  ];

  const parsedCustomEmoji = parseDiscordEmojiInput(presence.customStatusEmoji);
  const partySummary =
    presence.partySize && presence.partyMax
      ? `Party ${presence.partySize}/${presence.partyMax}`
      : lang === "vi"
        ? "Không Party"
        : "No Party";
  const timerSummary =
    presence.timestampMode === "elapsed"
      ? "Elapsed"
      : presence.timestampMode === "countdown"
        ? "Countdown"
        : "No Timer";
  const advancedSummary = `${timerSummary} • ${partySummary}`;

  return (
    <div className="mx-auto grid max-w-6xl items-start gap-5 lg:grid-cols-12">
      {/* LEFT: COMPACT COLLAPSIBLE STUDIO EDITOR */}
      <div className="mono-card relative overflow-hidden rounded-[22px] border-white/15 bg-[#08090e]/95 p-4 shadow-[0_24px_80px_rgba(0,0,0,0.75)] sm:p-5 lg:col-span-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/70 to-transparent"
        />
        {/* 4-Subtab Segmented Bar */}
        <div className="grid grid-cols-2 gap-1 rounded-2xl border border-white/10 bg-[#101117] p-1 sm:grid-cols-4 sm:rounded-full">
          {subTabs.map((tab) => {
            const active = subTab === tab.id;
            const Icon = tab.Icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setSubTab(tab.id);
                  setVarPickerTarget(null);
                  setEmojiPickerOpen(false);
                }}
                className={cn(
                  "relative flex h-8 items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold transition-colors sm:rounded-full",
                  active ? "text-[#050505]" : "text-zinc-400 hover:text-white"
                )}
              >
                {active && (
                  <m.span
                    layoutId="studio-subtab-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-white shadow-sm sm:rounded-full"
                  />
                )}
                <Icon
                  className="relative z-10 h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span className="relative z-10 truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          {subTab === "rpc" && (
            <m.div
              key="subtab-rpc"
              initial={{ opacity: 0, x: 10, filter: "blur(4px)" }}
              animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, x: -10, filter: "blur(4px)" }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="mt-4 space-y-3"
            >
              {/* Multi-RPC Slot Selector + Active Slot Controls */}
              <div className="space-y-2.5 rounded-2xl border border-white/12 bg-black/50 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-white">
                      {lang === "vi"
                        ? `Danh sách RPC (${data.rpcSlots.length}/${MAX_RPC_SLOTS})`
                        : `RPC Slots (${data.rpcSlots.length}/${MAX_RPC_SLOTS})`}
                    </span>
                    <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                      {enabledRpcCount}{" "}
                      {lang === "vi" ? "đang bật" : "active"}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={data.rpcSlots.length >= MAX_RPC_SLOTS}
                    onClick={() => addRpcSlot(workspaceKey)}
                    className="inline-flex h-7 items-center gap-1 rounded-full bg-white px-2.5 text-[11px] font-semibold text-[#050505] transition-colors hover:bg-zinc-200 disabled:opacity-40"
                  >
                    <Plus className="h-3 w-3" aria-hidden="true" />
                    <span>{lang === "vi" ? "Thêm RPC" : "Add RPC"}</span>
                  </button>
                </div>

                {/* Horizontal Scrollable Slot Pills */}
                <div className="astra-scrollbar flex gap-1.5 overflow-x-auto pb-1">
                  {data.rpcSlots.map((slot, idx) => {
                    const isActive = slot.id === data.activeRpcId;
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => selectRpcSlot(workspaceKey, slot.id)}
                        className={cn(
                          "relative inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium transition-colors",
                          isActive
                            ? "border-transparent text-[#050505]"
                            : "border-white/12 bg-black/60 text-zinc-300 hover:border-white/30 hover:text-white"
                        )}
                      >
                        {isActive && (
                          <m.span
                            layoutId="studio-rpc-slot-pill"
                            transition={{
                              type: "spring",
                              stiffness: 420,
                              damping: 32,
                            }}
                            className="absolute inset-0 rounded-full bg-white shadow-sm"
                          />
                        )}
                        <span
                          className={cn(
                            "relative z-10 h-1.5 w-1.5 rounded-full",
                            slot.enabled ? "bg-[#23a55a]" : "bg-zinc-500"
                          )}
                        />
                        <span className="relative z-10 max-w-[120px] truncate">
                          {slot.label.trim() || `RPC #${idx + 1}`}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Active Slot Rename + Toggle + Clone + Delete Bar */}
                {activeRpcSlot && (
                  <div className="flex flex-wrap items-center gap-2 border-t border-white/[0.07] pt-2.5">
                    <input
                      type="text"
                      maxLength={32}
                      aria-label={lang === "vi" ? "Tên slot RPC" : "RPC slot label"}
                      value={activeRpcSlot.label}
                      onChange={(e) =>
                        renameRpcSlot(
                          workspaceKey,
                          activeRpcSlot.id,
                          e.target.value
                        )
                      }
                      placeholder={
                        lang === "vi" ? "Đặt tên RPC (vd: Game, Code)" : "Slot label"
                      }
                      className="h-8 min-w-[140px] flex-1 rounded-xl border border-white/12 bg-black/65 px-2.5 text-xs text-white placeholder:text-zinc-600 focus:border-white/40 focus:outline-none"
                    />

                    <button
                      type="button"
                      role="switch"
                      aria-checked={activeRpcSlot.enabled}
                      onClick={() =>
                        toggleRpcSlotEnabled(workspaceKey, activeRpcSlot.id)
                      }
                      className={cn(
                        "h-8 rounded-full border px-3 font-mono text-[10px] font-semibold transition-colors",
                        activeRpcSlot.enabled
                          ? "border-emerald-400/40 bg-emerald-500/20 text-emerald-300"
                          : "border-white/15 bg-white/[0.04] text-zinc-400 hover:text-white"
                      )}
                    >
                      {activeRpcSlot.enabled
                        ? lang === "vi"
                          ? "Đang bật"
                          : "ON"
                        : lang === "vi"
                          ? "Đã tắt"
                          : "OFF"}
                    </button>

                    <button
                      type="button"
                      disabled={data.rpcSlots.length >= MAX_RPC_SLOTS}
                      title={lang === "vi" ? "Nhân bản RPC này" : "Duplicate RPC"}
                      aria-label={lang === "vi" ? "Nhân bản RPC này" : "Duplicate RPC"}
                      onClick={() =>
                        duplicateRpcSlot(workspaceKey, activeRpcSlot.id)
                      }
                      className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] text-zinc-300 transition-colors hover:border-white/35 hover:text-white disabled:opacity-35"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      disabled={data.rpcSlots.length <= 1}
                      title={lang === "vi" ? "Xóa RPC này" : "Delete RPC"}
                      aria-label={lang === "vi" ? "Xóa RPC này" : "Delete RPC"}
                      onClick={() =>
                        deleteRpcSlot(workspaceKey, activeRpcSlot.id)
                      }
                      className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] text-zinc-400 transition-colors hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300 disabled:opacity-30"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>

              {/* ACCORDION 1: Content, { } Variables, Buttons & Platform */}
              <StudioAccordion
                title={
                  lang === "vi"
                    ? "Nội dung, { } Biến & Nút bấm"
                    : "Content, { } Variables & Buttons"
                }
                summary={`${presence.activityKind}${presence.platformBadge !== "none" ? ` · ${presence.platformBadge.toUpperCase()}` : ""}`}
                icon={<Sliders className="h-3.5 w-3.5" aria-hidden="true" />}
                open={openContentAcc}
                onToggle={() => setOpenContentAcc((v) => !v)}
              >
                {/* Compact Title + Quick Picker */}
                <div>
                  <label
                    htmlFor="rpc-title"
                    className="mb-1 block text-[11px] text-zinc-400"
                  >
                    {lang === "vi" ? "Tiêu đề (Name)" : "Title (Name)"}
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="rpc-title"
                      type="text"
                      maxLength={96}
                      value={presence.title}
                      onChange={(e) =>
                        updatePresenceConfig(workspaceKey, {
                          title: e.target.value,
                        })
                      }
                      placeholder="Visual Studio Code"
                      className="h-9 flex-1 rounded-xl border border-white/12 bg-black/60 px-3 text-xs text-white placeholder:text-zinc-600 focus:border-white/45 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setVarPickerTarget(
                          varPickerTarget === "title" ? null : "title"
                        )
                      }
                      className={cn(
                        "inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border px-2.5 font-mono text-[11px] transition-colors",
                        varPickerTarget === "title"
                          ? "border-white bg-white text-[#050505]"
                          : "border-white/15 bg-white/[0.04] text-zinc-300 hover:border-white/35 hover:text-white"
                      )}
                    >
                      {"{ }"}
                    </button>
                  </div>
                </div>

                {/* Details + State 2-Col */}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="rpc-details"
                      className="mb-1 block text-[11px] text-zinc-400"
                    >
                      {lang === "vi" ? "Dòng 1 (Details)" : "Details"}
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        id="rpc-details"
                        type="text"
                        maxLength={96}
                        value={presence.details}
                        onChange={(e) =>
                          updatePresenceConfig(workspaceKey, {
                            details: e.target.value,
                          })
                        }
                        placeholder="Building dichvudiscord.xyz · {time}"
                        className="h-9 min-w-0 flex-1 rounded-xl border border-white/12 bg-black/60 px-3 text-xs text-white placeholder:text-zinc-600 focus:border-white/45 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setVarPickerTarget(
                            varPickerTarget === "details" ? null : "details"
                          )
                        }
                        className={cn(
                          "inline-flex h-9 shrink-0 items-center rounded-xl border px-2 font-mono text-[11px] transition-colors",
                          varPickerTarget === "details"
                            ? "border-white bg-white text-[#050505]"
                            : "border-white/15 bg-white/[0.04] text-zinc-300 hover:border-white/35 hover:text-white"
                        )}
                      >
                        {"{ }"}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="rpc-state"
                      className="mb-1 block text-[11px] text-zinc-400"
                    >
                      {lang === "vi" ? "Dòng 2 (State)" : "State"}
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        id="rpc-state"
                        type="text"
                        maxLength={96}
                        value={presence.state}
                        onChange={(e) =>
                          updatePresenceConfig(workspaceKey, {
                            state: e.target.value,
                          })
                        }
                        placeholder="{plan} · Uptime {uptime:full}"
                        className="h-9 min-w-0 flex-1 rounded-xl border border-white/12 bg-black/60 px-3 text-xs text-white placeholder:text-zinc-600 focus:border-white/45 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setVarPickerTarget(
                            varPickerTarget === "state" ? null : "state"
                          )
                        }
                        className={cn(
                          "inline-flex h-9 shrink-0 items-center rounded-xl border px-2 font-mono text-[11px] transition-colors",
                          varPickerTarget === "state"
                            ? "border-white bg-white text-[#050505]"
                            : "border-white/15 bg-white/[0.04] text-zinc-300 hover:border-white/35 hover:text-white"
                        )}
                      >
                        {"{ }"}
                      </button>
                    </div>
                  </div>
                </div>

                <AnimatePresence>
                  {varPickerTarget && varPickerTarget !== "customStatusText" && (
                    <VariablePickerDrawer
                      targetField={varPickerTarget}
                      onInsert={handleInsertVariable}
                      onClose={() => setVarPickerTarget(null)}
                      lang={lang}
                    />
                  )}
                </AnimatePresence>

                {/* 2 Custom Profile Buttons (Promoted into Accordion 1) */}
                <div className="space-y-2 border-t border-white/[0.07] pt-2.5">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-zinc-300">
                    <Link2 className="h-3 w-3" aria-hidden="true" />
                    <span>
                      {lang === "vi"
                        ? "Nút bấm tùy chỉnh (tối đa 2)"
                        : "Custom Profile Buttons (max 2)"}
                    </span>
                  </span>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      maxLength={32}
                      value={presence.button1Label}
                      onChange={(e) =>
                        updatePresenceConfig(workspaceKey, {
                          button1Label: e.target.value,
                        })
                      }
                      placeholder={
                        lang === "vi" ? "Nhãn nút 1" : "Button 1 Label"
                      }
                      className="h-8.5 rounded-xl border border-white/12 bg-black/60 px-3 text-xs text-white placeholder:text-zinc-600 focus:border-white/40 focus:outline-none"
                    />
                    <input
                      type="url"
                      value={presence.button1Url}
                      onChange={(e) =>
                        updatePresenceConfig(workspaceKey, {
                          button1Url: e.target.value,
                        })
                      }
                      placeholder="https://dichvudiscord.xyz"
                      className={cn(
                        "h-8.5 w-full rounded-xl border bg-black/60 px-3 font-mono text-[11px] text-white placeholder:text-zinc-600 focus:outline-none",
                        isValidHttpUrl(presence.button1Url)
                          ? "border-white/12 focus:border-white/40"
                          : "border-red-500/45 focus:border-red-400"
                      )}
                    />
                    <input
                      type="text"
                      maxLength={32}
                      value={presence.button2Label}
                      onChange={(e) =>
                        updatePresenceConfig(workspaceKey, {
                          button2Label: e.target.value,
                        })
                      }
                      placeholder={
                        lang === "vi" ? "Nhãn nút 2" : "Button 2 Label"
                      }
                      className="h-8.5 rounded-xl border border-white/12 bg-black/60 px-3 text-xs text-white placeholder:text-zinc-600 focus:border-white/40 focus:outline-none"
                    />
                    <input
                      type="url"
                      value={presence.button2Url}
                      onChange={(e) =>
                        updatePresenceConfig(workspaceKey, {
                          button2Url: e.target.value,
                        })
                      }
                      placeholder="https://discord.gg/..."
                      className={cn(
                        "h-8.5 w-full rounded-xl border bg-black/60 px-3 font-mono text-[11px] text-white placeholder:text-zinc-600 focus:outline-none",
                        isValidHttpUrl(presence.button2Url)
                          ? "border-white/12 focus:border-white/40"
                          : "border-red-500/45 focus:border-red-400"
                      )}
                    />
                  </div>
                </div>

                {/* Activity Kind + Platform Badges Row */}
                <div className="space-y-2 border-t border-white/[0.07] pt-2.5">
                  <div className="flex flex-wrap gap-1.5">
                    {activityKinds.map((item) => {
                      const selected = presence.activityKind === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() =>
                            updatePresenceConfig(workspaceKey, {
                              activityKind: item.id,
                            })
                          }
                          className={cn(
                            "rounded-full border px-3 py-1 text-[11px] font-medium transition-colors",
                            selected
                              ? "border-white bg-white text-[#050505]"
                              : "border-white/12 bg-black/55 text-zinc-300 hover:border-white/35 hover:text-white"
                          )}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {PLATFORM_PILLS.map((plat) => {
                      const selected = presence.platformBadge === plat.id;
                      return (
                        <button
                          key={plat.id}
                          type="button"
                          onClick={() =>
                            updatePresenceConfig(workspaceKey, {
                              platformBadge: plat.id,
                            })
                          }
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                            selected
                              ? "border-white bg-white text-[#050505]"
                              : "border-white/12 bg-black/55 text-zinc-300 hover:border-white/35 hover:text-white"
                          )}
                        >
                          {plat.icon && (
                            <Image
                              src={plat.icon}
                              alt={plat.label}
                              width={12}
                              height={12}
                              unoptimized
                              className="h-3 w-3 shrink-0 object-contain"
                            />
                          )}
                          <span>
                            {plat.id === "none"
                              ? lang === "vi"
                                ? "Không Platform"
                                : "None"
                              : plat.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </StudioAccordion>

              {/* ACCORDION 2: Unicode Font & Horizontal Asset Strip */}
              <StudioAccordion
                title={
                  lang === "vi"
                    ? "Font Unicode & Thư viện Ảnh nhanh"
                    : "Unicode Font & Media Strip"
                }
                summary={presence.font}
                icon={<ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />}
                open={openMediaAcc}
                onToggle={() => setOpenMediaAcc((v) => !v)}
              >
                {/* Compact Font Row */}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="rpc-font-text"
                      className="mb-1 flex items-center gap-1.5 text-[11px] text-zinc-400"
                    >
                      <Type className="h-3 w-3" aria-hidden="true" />
                      <span>
                        {lang === "vi" ? "Font chữ" : "Unicode Text Font"}
                      </span>
                    </label>
                    <select
                      id="rpc-font-text"
                      value={presence.font}
                      onChange={(e) =>
                        updatePresenceConfig(workspaceKey, {
                          font: e.target.value,
                        })
                      }
                      className="h-9 w-full rounded-xl border border-white/12 bg-black/65 px-3 text-xs text-white focus:border-white/40 focus:outline-none"
                    >
                      {FONT_OPTIONS.map((f) => (
                        <option key={f.id} value={f.id} className="bg-[#0d0e13]">
                          {f.num}. {f.name} ({`{font:${f.num}}`})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="rpc-font-button"
                      className="mb-1 flex items-center gap-1.5 text-[11px] text-zinc-400"
                    >
                      <Type className="h-3 w-3" aria-hidden="true" />
                      <span>
                        {lang === "vi" ? "Font nút bấm" : "Button Label Font"}
                      </span>
                    </label>
                    <select
                      id="rpc-font-button"
                      value={presence.fontButton}
                      onChange={(e) =>
                        updatePresenceConfig(workspaceKey, {
                          fontButton: e.target.value,
                        })
                      }
                      className="h-9 w-full rounded-xl border border-white/12 bg-black/65 px-3 text-xs text-white focus:border-white/40 focus:outline-none"
                    >
                      {FONT_OPTIONS.map((f) => (
                        <option key={f.id} value={f.id} className="bg-[#0d0e13]">
                          {f.num}. {f.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Horizontal Thumbnail Strip */}
                <div className="space-y-2 border-t border-white/[0.07] pt-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-zinc-400">
                      {lang === "vi"
                        ? "Chọn nhanh ảnh từ thư viện:"
                        : "Quick-pick from library:"}
                    </span>
                    <div className="inline-flex rounded-full border border-white/12 bg-black/70 p-0.5">
                      {(
                        [
                          {
                            id: "large" as const,
                            label: lang === "vi" ? "Ảnh lớn" : "Large",
                          },
                          {
                            id: "small" as const,
                            label: lang === "vi" ? "Ảnh nhỏ" : "Small",
                          },
                        ] as const
                      ).map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setStripTarget(t.id)}
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-[10px] font-medium transition-colors",
                            stripTarget === t.id
                              ? "bg-white text-[#050505]"
                              : "text-zinc-400 hover:text-white"
                          )}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="astra-scrollbar flex gap-2 overflow-x-auto pb-1.5">
                    {allAssets.map((asset) => {
                      if (!isPreviewSrc(asset.url)) return null;
                      const isSelected =
                        stripTarget === "large"
                          ? presence.largeImageUrl === asset.url
                          : presence.smallImageUrl === asset.url;
                      return (
                        <button
                          key={asset.id}
                          type="button"
                          title={asset.name}
                          onClick={() =>
                            updatePresenceConfig(
                              workspaceKey,
                              stripTarget === "large"
                                ? {
                                    largeImageUrl: asset.url,
                                    largeImageText: asset.name,
                                  }
                                : {
                                    smallImageUrl: asset.url,
                                    smallImageText: asset.name,
                                  }
                            )
                          }
                          className={cn(
                            "group relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border bg-black transition-all",
                            isSelected
                              ? "border-2 border-white shadow-[0_0_16px_rgba(255,255,255,0.28)]"
                              : "border-white/15 opacity-80 hover:border-white/45 hover:opacity-100"
                          )}
                        >
                          <Image
                            src={asset.url}
                            alt={asset.name}
                            fill
                            unoptimized
                            className="object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Image URL + Tooltip Inputs */}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    id="rpc-large-img"
                    aria-label={lang === "vi" ? "URL Ảnh lớn" : "Large Image URL"}
                    type="text"
                    value={presence.largeImageUrl}
                    onChange={(e) =>
                      updatePresenceConfig(workspaceKey, {
                        largeImageUrl: e.target.value,
                      })
                    }
                    placeholder={
                      lang === "vi" ? "URL Ảnh lớn..." : "Large Image URL..."
                    }
                    className="h-8.5 w-full rounded-xl border border-white/12 bg-black/60 px-3 font-mono text-[11px] text-white placeholder:text-zinc-600 focus:border-white/40 focus:outline-none"
                  />
                  <input
                    id="rpc-large-text"
                    aria-label={
                      lang === "vi" ? "Tooltip Ảnh lớn" : "Large Image Tooltip"
                    }
                    type="text"
                    value={presence.largeImageText}
                    onChange={(e) =>
                      updatePresenceConfig(workspaceKey, {
                        largeImageText: e.target.value,
                      })
                    }
                    placeholder={
                      lang === "vi"
                        ? "Tooltip Ảnh lớn..."
                        : "Large Image Tooltip..."
                    }
                    className="h-8.5 w-full rounded-xl border border-white/12 bg-black/60 px-3 text-xs text-white placeholder:text-zinc-600 focus:border-white/40 focus:outline-none"
                  />
                  <input
                    id="rpc-small-img"
                    aria-label={lang === "vi" ? "URL Ảnh nhỏ" : "Small Image URL"}
                    type="text"
                    value={presence.smallImageUrl}
                    onChange={(e) =>
                      updatePresenceConfig(workspaceKey, {
                        smallImageUrl: e.target.value,
                      })
                    }
                    placeholder={
                      lang === "vi" ? "URL Ảnh nhỏ..." : "Small Image URL..."
                    }
                    className="h-8.5 w-full rounded-xl border border-white/12 bg-black/60 px-3 font-mono text-[11px] text-white placeholder:text-zinc-600 focus:border-white/40 focus:outline-none"
                  />
                  <input
                    id="rpc-small-text"
                    aria-label={
                      lang === "vi" ? "Tooltip Ảnh nhỏ" : "Small Image Tooltip"
                    }
                    type="text"
                    value={presence.smallImageText}
                    onChange={(e) =>
                      updatePresenceConfig(workspaceKey, {
                        smallImageText: e.target.value,
                      })
                    }
                    placeholder={
                      lang === "vi"
                        ? "Tooltip Ảnh nhỏ..."
                        : "Small Image Tooltip..."
                    }
                    className="h-8.5 w-full rounded-xl border border-white/12 bg-black/60 px-3 text-xs text-white placeholder:text-zinc-600 focus:border-white/40 focus:outline-none"
                  />
                </div>
              </StudioAccordion>

              {/* ACCORDION 3: Timer & Party */}
              <StudioAccordion
                title={lang === "vi" ? "Timer & Party" : "Timer & Party"}
                summary={advancedSummary}
                icon={<Clock className="h-3.5 w-3.5" aria-hidden="true" />}
                open={openAdvancedAcc}
                onToggle={() => setOpenAdvancedAcc((v) => !v)}
              >
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/55 px-3 py-2.5">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{lang === "vi" ? "Đồng hồ" : "Timer"}</span>
                    </span>
                    <div className="flex gap-1">
                      {timestampModes.map((mode) => {
                        const selected = presence.timestampMode === mode.id;
                        return (
                          <button
                            key={mode.id}
                            type="button"
                            onClick={() =>
                              updatePresenceConfig(workspaceKey, {
                                timestampMode: mode.id,
                              })
                            }
                            className={cn(
                              "rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors",
                              selected
                                ? "border-white bg-white text-[#050505]"
                                : "border-white/15 bg-black/50 text-zinc-400 hover:text-white"
                            )}
                          >
                            {lang === "vi" ? mode.labelVi : mode.labelEn}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/55 px-3 py-2.5">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300">
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Party</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0}
                        max={99}
                        aria-label="Party size"
                        placeholder="1"
                        value={presence.partySize ?? ""}
                        onChange={(e) =>
                          updatePresenceConfig(workspaceKey, {
                            partySize: e.target.value
                              ? Math.max(0, Number(e.target.value))
                              : null,
                          })
                        }
                        className="h-7 w-12 rounded-lg border border-white/15 bg-black/60 text-center font-mono text-xs text-white focus:border-white/40 focus:outline-none"
                      />
                      <span className="text-xs text-zinc-500">/</span>
                      <input
                        type="number"
                        min={0}
                        max={99}
                        aria-label="Party max"
                        placeholder="5"
                        value={presence.partyMax ?? ""}
                        onChange={(e) =>
                          updatePresenceConfig(workspaceKey, {
                            partyMax: e.target.value
                              ? Math.max(0, Number(e.target.value))
                              : null,
                          })
                        }
                        className="h-7 w-12 rounded-lg border border-white/15 bg-black/60 text-center font-mono text-xs text-white focus:border-white/40 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </StudioAccordion>
            </m.div>
          )}

          {subTab === "status" && (
            <m.div
              key="subtab-status"
              initial={{ opacity: 0, x: 10, filter: "blur(4px)" }}
              animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, x: -10, filter: "blur(4px)" }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="mt-4 space-y-4"
            >
              {/* Native Discord Online Status 2x2 Grid + Animated VR Switch */}
              <div className="space-y-3 rounded-2xl border border-white/12 bg-black/50 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-white">
                    {lang === "vi"
                      ? "Trạng thái hiển thị Discord"
                      : "Discord Online Status"}
                  </p>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                    Presence State
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {statusOptions.map((st) => {
                    const selected = presence.discordStatus === st.id;
                    return (
                      <m.button
                        key={st.id}
                        type="button"
                        whileHover={{ y: -1.5 }}
                        whileTap={{ scale: 0.975 }}
                        onClick={() =>
                          updatePresenceConfig(workspaceKey, {
                            discordStatus: st.id,
                          })
                        }
                        className={cn(
                          "relative flex items-center justify-between gap-3 overflow-hidden rounded-2xl border px-3.5 py-3 text-left transition-colors",
                          selected
                            ? "border-white/45 text-white shadow-[0_10px_28px_rgba(255,255,255,0.08)]"
                            : "border-white/10 bg-[#0b0c12] text-zinc-400 hover:border-white/25 hover:text-white"
                        )}
                      >
                        {selected && (
                          <m.span
                            layoutId="discord-status-active"
                            transition={{
                              type: "spring",
                              stiffness: 420,
                              damping: 32,
                            }}
                            className="absolute inset-0 bg-white/[0.08]"
                          />
                        )}

                        <div className="relative z-10 flex min-w-0 items-center gap-3">
                          <DiscordStatusGlyph status={st.id} />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-white">
                              {lang === "vi" ? st.labelVi : st.labelEn}
                            </p>
                            <p className="truncate text-[10px] text-zinc-400">
                              {lang === "vi" ? st.subVi : st.subEn}
                            </p>
                          </div>
                        </div>

                        {selected && (
                          <m.span
                            initial={{ scale: 0.6, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            className="relative z-10 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-[#050505]"
                          >
                            <Check className="h-3 w-3" aria-hidden="true" />
                          </m.span>
                        )}
                      </m.button>
                    );
                  })}
                </div>

                {/* Sleek iOS-style VR Switch */}
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0b0c12] px-3.5 py-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-white/[0.04] text-zinc-300">
                      <Glasses className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-white">
                        Online as VR Headset
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        {lang === "vi"
                          ? "Hiển thị thiết bị VR trên trạng thái Discord."
                          : "Show VR session badge on your Discord presence."}
                      </p>
                    </div>
                  </div>

                  <m.button
                    type="button"
                    role="switch"
                    aria-checked={presence.onlineAsVr}
                    aria-label="Toggle VR badge"
                    whileTap={{ scale: 0.94 }}
                    onClick={() =>
                      updatePresenceConfig(workspaceKey, {
                        onlineAsVr: !presence.onlineAsVr,
                      })
                    }
                    className={cn(
                      "flex h-6.5 w-11 shrink-0 cursor-pointer items-center rounded-full border p-0.5 transition-colors duration-300",
                      presence.onlineAsVr
                        ? "justify-end border-emerald-400/50 bg-[#23a55a]/30 shadow-[0_0_16px_rgba(35,165,90,0.28)]"
                        : "justify-start border-white/15 bg-[#24262d]"
                    )}
                  >
                    <m.span
                      layout
                      transition={{ type: "spring", stiffness: 520, damping: 32 }}
                      className={cn(
                        "h-5 w-5 rounded-full shadow",
                        presence.onlineAsVr ? "bg-emerald-400" : "bg-zinc-200"
                      )}
                    />
                  </m.button>
                </div>
              </div>

              {/* Native Discord Custom Status Composer + Verified Server Emoji Picker */}
              <div className="space-y-2.5 rounded-2xl border border-white/12 bg-black/50 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-white">
                      {lang === "vi"
                        ? "Bong bóng Custom Status"
                        : "Custom Status Bubble"}
                    </p>
                    <p className="text-[10px] text-zinc-400">
                      {lang === "vi"
                        ? "Hỗ trợ Unicode Emoji, { } Biến và Emoji Server kiểm tra qua Discord CDN."
                        : "Supports Unicode Emoji, { } Variables & verified Discord server emojis."}
                    </p>
                  </div>

                  {(presence.customStatusEmoji || presence.customStatusText) && (
                    <button
                      type="button"
                      onClick={() =>
                        updatePresenceConfig(workspaceKey, {
                          customStatusEmoji: "",
                          customStatusText: "",
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.04] px-2.5 py-1 text-[10px] text-zinc-400 transition-colors hover:border-white/30 hover:text-white"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                      <span>{lang === "vi" ? "Xóa nhanh" : "Clear"}</span>
                    </button>
                  )}
                </div>

                {/* Single Rounded Discord Composer Pill */}
                <div className="flex items-center gap-1.5 rounded-2xl border border-white/15 bg-[#0a0b11] p-1.5 transition-colors focus-within:border-white/40">
                  <m.button
                    type="button"
                    whileHover={{ scale: 1.07 }}
                    whileTap={{ scale: 0.92 }}
                    aria-expanded={emojiPickerOpen}
                    aria-label={
                      lang === "vi"
                        ? "Chọn Emoji hoặc Emoji Server"
                        : "Open Emoji Picker"
                    }
                    onClick={() => {
                      setEmojiPickerOpen((v) => !v);
                      setVarPickerTarget(null);
                    }}
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors",
                      emojiPickerOpen
                        ? "border-white bg-white/[0.12] text-white"
                        : "border-white/12 bg-white/[0.05] text-zinc-200 hover:border-white/30"
                    )}
                  >
                    {parsedCustomEmoji ? (
                      <Image
                        src={parsedCustomEmoji.url}
                        alt={parsedCustomEmoji.name}
                        width={20}
                        height={20}
                        unoptimized
                        className="h-5 w-5 rounded object-contain"
                      />
                    ) : presence.customStatusEmoji.trim() ? (
                      <span className="text-base leading-none">
                        {presence.customStatusEmoji.trim()}
                      </span>
                    ) : (
                      <Smile className="h-4 w-4 text-zinc-400" aria-hidden="true" />
                    )}
                  </m.button>

                  <input
                    type="text"
                    maxLength={96}
                    aria-label="Custom status text"
                    value={presence.customStatusText}
                    onChange={(e) =>
                      updatePresenceConfig(workspaceKey, {
                        customStatusText: e.target.value,
                      })
                    }
                    placeholder={
                      lang === "vi"
                        ? "Đặt trạng thái tùy chỉnh của bạn..."
                        : "Set a custom Discord status..."
                    }
                    className="h-9 min-w-0 flex-1 bg-transparent px-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none"
                  />

                  <button
                    type="button"
                    onClick={() => {
                      setVarPickerTarget(
                        varPickerTarget === "customStatusText"
                          ? null
                          : "customStatusText"
                      );
                      setEmojiPickerOpen(false);
                    }}
                    className={cn(
                      "inline-flex h-8 shrink-0 items-center rounded-xl border px-2.5 font-mono text-[11px] transition-colors",
                      varPickerTarget === "customStatusText"
                        ? "border-white bg-white text-[#050505]"
                        : "border-white/15 bg-white/[0.04] text-zinc-300 hover:border-white/35 hover:text-white"
                    )}
                  >
                    {"{ }"}
                  </button>
                </div>

                <AnimatePresence>
                  {emojiPickerOpen && (
                    <EmojiPickerDrawer
                      workspaceKey={workspaceKey}
                      customEmojis={data.customEmojis}
                      selectedRaw={presence.customStatusEmoji}
                      onSelect={(val) =>
                        updatePresenceConfig(workspaceKey, {
                          customStatusEmoji: val,
                        })
                      }
                      onClose={() => setEmojiPickerOpen(false)}
                      lang={lang}
                    />
                  )}
                </AnimatePresence>

                <AnimatePresence>
                  {varPickerTarget === "customStatusText" && (
                    <VariablePickerDrawer
                      targetField="customStatusText"
                      onInsert={handleInsertVariable}
                      onClose={() => setVarPickerTarget(null)}
                      lang={lang}
                    />
                  )}
                </AnimatePresence>
              </div>

              {/* Upgraded Status Rotator Card with iOS Switch & Sliding Interval Pill */}
              <div className="space-y-3 rounded-2xl border border-white/12 bg-black/50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-semibold text-white">
                        {lang === "vi"
                          ? "Status Rotator tự động"
                          : "Automatic Status Rotator"}
                      </p>
                      {presence.statusRotatorEnabled && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/12 px-2 py-0.5 font-mono text-[9px] text-emerald-300">
                          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                          <span>{presence.statusRotatorIntervalSec}s</span>
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] text-zinc-400">
                      {lang === "vi"
                        ? "Mỗi dòng 1 trạng thái, tự động luân phiên theo chu kỳ."
                        : "One line per status, rotates automatically on schedule."}
                    </p>
                  </div>

                  <m.button
                    type="button"
                    role="switch"
                    aria-checked={presence.statusRotatorEnabled}
                    aria-label="Toggle Status Rotator"
                    whileTap={{ scale: 0.94 }}
                    onClick={() =>
                      updatePresenceConfig(workspaceKey, {
                        statusRotatorEnabled: !presence.statusRotatorEnabled,
                      })
                    }
                    className={cn(
                      "flex h-6.5 w-11 shrink-0 cursor-pointer items-center rounded-full border p-0.5 transition-colors duration-300",
                      presence.statusRotatorEnabled
                        ? "justify-end border-emerald-400/50 bg-[#23a55a]/30 shadow-[0_0_16px_rgba(35,165,90,0.28)]"
                        : "justify-start border-white/15 bg-[#24262d]"
                    )}
                  >
                    <m.span
                      layout
                      transition={{ type: "spring", stiffness: 520, damping: 32 }}
                      className={cn(
                        "h-5 w-5 rounded-full shadow",
                        presence.statusRotatorEnabled
                          ? "bg-emerald-400"
                          : "bg-zinc-200"
                      )}
                    />
                  </m.button>
                </div>

                <textarea
                  rows={3}
                  value={presence.statusRotatorLines.join("\n")}
                  onChange={(e) =>
                    updatePresenceConfig(workspaceKey, {
                      statusRotatorLines: e.target.value.split(/\r?\n/),
                    })
                  }
                  placeholder={"dichvudiscord.xyz · Monochrome\n{greeting} · {time}"}
                  className="astra-scrollbar w-full resize-none rounded-2xl border border-white/12 bg-[#0a0b11] px-3.5 py-2.5 text-xs text-white placeholder:text-zinc-600 focus:border-white/40 focus:outline-none"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-zinc-400">
                    {lang === "vi" ? "Chu kỳ đổi:" : "Rotation interval:"}
                  </span>
                  <div className="inline-flex rounded-full border border-white/12 bg-[#0a0b11] p-0.5">
                    {[5, 15, 30, 60].map((sec) => {
                      const active = presence.statusRotatorIntervalSec === sec;
                      return (
                        <button
                          key={sec}
                          type="button"
                          onClick={() =>
                            updatePresenceConfig(workspaceKey, {
                              statusRotatorIntervalSec: sec,
                            })
                          }
                          className={cn(
                            "relative rounded-full px-3 py-1 font-mono text-[11px] transition-colors",
                            active
                              ? "font-semibold text-[#050505]"
                              : "text-zinc-400 hover:text-white"
                          )}
                        >
                          {active && (
                            <m.span
                              layoutId="rotator-interval-pill"
                              transition={{
                                type: "spring",
                                stiffness: 420,
                                damping: 32,
                              }}
                              className="absolute inset-0 rounded-full bg-white shadow-sm"
                            />
                          )}
                          <span className="relative z-10">{sec}s</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </m.div>
          )}

          {subTab === "rotate" && (
            <m.div
              key="subtab-rotate"
              initial={{ opacity: 0, x: 10, filter: "blur(4px)" }}
              animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, x: -10, filter: "blur(4px)" }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="mt-4 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/45 p-4">
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    {lang === "vi"
                      ? "Xoay vòng Preset Rich Presence"
                      : "Rotating RPC Scheduler"}
                  </h3>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    {lang === "vi"
                      ? "Chọn chế độ Static / Loop / Random và tốc độ đổi preset."
                      : "Pick Static / Loop / Random mode and reload interval."}
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={presence.rotatingRpcEnabled}
                  onClick={() =>
                    updatePresenceConfig(workspaceKey, {
                      rotatingRpcEnabled: !presence.rotatingRpcEnabled,
                    })
                  }
                  className={cn(
                    "rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors",
                    presence.rotatingRpcEnabled
                      ? "border-emerald-400/40 bg-emerald-500/20 text-emerald-300"
                      : "border-white/15 bg-white/[0.04] text-zinc-400 hover:text-white"
                  )}
                >
                  {presence.rotatingRpcEnabled
                    ? lang === "vi"
                      ? "Đang bật"
                      : "Active"
                    : lang === "vi"
                      ? "Đã tắt"
                      : "Paused"}
                </button>
              </div>

              {/* Mode Selector: Static / Loop / Random */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/45 px-4 py-2.5">
                <span className="text-xs font-medium text-zinc-300">
                  {lang === "vi" ? "Chế độ xoay vòng:" : "Presence Mode:"}
                </span>
                <div className="inline-flex rounded-full border border-white/12 bg-black/60 p-1">
                  {(
                    [
                      { id: "static", label: "Static" },
                      { id: "loop", label: "Loop" },
                      { id: "random", label: "Random" },
                    ] as Array<{ id: PresenceMode; label: string }>
                  ).map((mItem) => {
                    const selected = presence.presenceMode === mItem.id;
                    return (
                      <button
                        key={mItem.id}
                        type="button"
                        onClick={() =>
                          updatePresenceConfig(workspaceKey, {
                            presenceMode: mItem.id,
                          })
                        }
                        className={cn(
                          "relative rounded-full px-3.5 py-1 text-xs font-medium transition-colors",
                          selected
                            ? "bg-white text-[#050505]"
                            : "text-zinc-400 hover:text-white"
                        )}
                      >
                        {mItem.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Reload Intervals (5s .. 1h) */}
              <div className="space-y-2 rounded-xl border border-white/10 bg-black/45 px-4 py-3">
                <span className="block text-xs font-medium text-zinc-300">
                  {lang === "vi"
                    ? "Thời gian chuyển mỗi preset:"
                    : "Reload interval:"}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {RELOAD_INTERVALS.map((item) => (
                    <button
                      key={item.sec}
                      type="button"
                      onClick={() =>
                        updatePresenceConfig(workspaceKey, {
                          rotatingRpcIntervalSec: item.sec,
                        })
                      }
                      className={cn(
                        "rounded-full border px-3 py-1 font-mono text-xs transition-colors",
                        presence.rotatingRpcIntervalSec === item.sec
                          ? "border-white bg-white font-semibold text-[#050505]"
                          : "border-white/15 bg-black/50 text-zinc-400 hover:text-white"
                      )}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-medium text-zinc-300">
                  {lang === "vi"
                    ? `Chọn Template tham gia (${presence.rotatingTemplateIds.length} đã chọn)`
                    : `Select Presets in Rotation (${presence.rotatingTemplateIds.length} selected)`}
                </p>
                <div className="astra-scrollbar grid max-h-56 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
                  {allTemplates.map((tpl) => {
                    const checked = presence.rotatingTemplateIds.includes(
                      tpl.id
                    );
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => handleToggleRotateTpl(tpl.id)}
                        className={cn(
                          "flex items-center justify-between gap-3 rounded-xl border p-2.5 text-left transition-colors",
                          checked
                            ? "border-white/45 bg-white/[0.08] text-white"
                            : "border-white/10 bg-black/45 text-zinc-400 hover:border-white/25 hover:text-zinc-200"
                        )}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold">
                            {tpl.name}
                          </p>
                          <p className="truncate font-mono text-[10px] text-zinc-400">
                            {tpl.config.title || "Custom"} · {tpl.category}
                          </p>
                        </div>
                        <span
                          className={cn(
                            "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border",
                            checked
                              ? "border-white bg-white text-[#050505]"
                              : "border-white/20 bg-transparent"
                          )}
                        >
                          {checked && (
                            <Check className="h-3 w-3" aria-hidden="true" />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </m.div>
          )}

          {subTab === "schedule" && (
            <m.div
              key="subtab-schedule"
              initial={{ opacity: 0, x: 10, filter: "blur(4px)" }}
              animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, x: -10, filter: "blur(4px)" }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="mt-4 space-y-4"
            >
              {/* Schedule Master Toggle */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/45 p-4">
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    {lang === "vi"
                      ? "Lịch trình đổi RPC theo giờ (Schedule)"
                      : "Timed RPC Schedule"}
                  </h3>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    {lang === "vi"
                      ? "Tự động chuyển sang từng Preset theo khung giờ & múi giờ bạn đặt."
                      : "Automatically switch presets at configured daily or weekly times."}
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={presence.scheduleEnabled}
                  onClick={() =>
                    updatePresenceConfig(workspaceKey, {
                      scheduleEnabled: !presence.scheduleEnabled,
                    })
                  }
                  className={cn(
                    "rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors",
                    presence.scheduleEnabled
                      ? "border-emerald-400/40 bg-emerald-500/20 text-emerald-300"
                      : "border-white/15 bg-white/[0.04] text-zinc-400 hover:text-white"
                  )}
                >
                  {presence.scheduleEnabled
                    ? lang === "vi"
                      ? "Đang bật"
                      : "Enabled"
                    : lang === "vi"
                      ? "Đang tắt"
                      : "Disabled"}
                </button>
              </div>

              {/* Daily/Weekly + Timezone */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/45 px-4 py-2.5">
                  <span className="text-xs font-medium text-zinc-300">
                    {lang === "vi" ? "Chu kỳ:" : "Repeat:"}
                  </span>
                  <div className="inline-flex rounded-full border border-white/12 bg-black/60 p-1">
                    {(
                      [
                        {
                          id: "daily" as const,
                          label: lang === "vi" ? "Hàng ngày" : "Daily",
                        },
                        {
                          id: "weekly" as const,
                          label: lang === "vi" ? "Theo tuần" : "Weekly",
                        },
                      ] as const
                    ).map((mItem) => (
                      <button
                        key={mItem.id}
                        type="button"
                        onClick={() =>
                          updatePresenceConfig(workspaceKey, {
                            scheduleMode: mItem.id,
                          })
                        }
                        className={cn(
                          "rounded-full px-3 py-1 text-[11px] font-medium transition-colors",
                          presence.scheduleMode === mItem.id
                            ? "bg-white text-[#050505]"
                            : "text-zinc-400 hover:text-white"
                        )}
                      >
                        {mItem.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/45 px-4 py-2.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300">
                    <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{lang === "vi" ? "Múi giờ:" : "Timezone:"}</span>
                  </span>
                  <select
                    aria-label="Timezone"
                    value={presence.timezone}
                    onChange={(e) =>
                      updatePresenceConfig(workspaceKey, {
                        timezone: e.target.value,
                      })
                    }
                    className="h-8 max-w-[165px] rounded-lg border border-white/15 bg-black/70 px-2.5 font-mono text-[11px] text-white focus:border-white/40 focus:outline-none"
                  >
                    {TIMEZONES.map((tz) => (
                      <option key={tz} value={tz} className="bg-[#0d0e13]">
                        {tz}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Add Schedule Slot Form */}
              <form
                onSubmit={handleAddScheduleEntry}
                className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-black/45 p-3"
              >
                {presence.scheduleMode === "weekly" && (
                  <select
                    aria-label="Weekday"
                    value={newWeekday}
                    onChange={(e) => setNewWeekday(Number(e.target.value))}
                    className="h-9 rounded-xl border border-white/15 bg-black/65 px-2.5 text-xs text-white focus:border-white/40 focus:outline-none"
                  >
                    {(lang === "vi" ? WEEKDAYS_VI : WEEKDAYS_EN).map(
                      (dayLabel, idx) => (
                        <option
                          key={dayLabel}
                          value={idx}
                          className="bg-[#0d0e13]"
                        >
                          {dayLabel}
                        </option>
                      )
                    )}
                  </select>
                )}

                <input
                  type="time"
                  aria-label="Schedule time"
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                  className="h-9 rounded-xl border border-white/15 bg-black/65 px-3 font-mono text-xs text-white focus:border-white/40 focus:outline-none"
                />

                <select
                  aria-label="Template for time slot"
                  value={newTemplateId}
                  onChange={(e) => setNewTemplateId(e.target.value)}
                  className="h-9 min-w-[160px] flex-1 rounded-xl border border-white/15 bg-black/65 px-3 text-xs text-white focus:border-white/40 focus:outline-none"
                >
                  {allTemplates.map((tpl) => (
                    <option
                      key={tpl.id}
                      value={tpl.id}
                      className="bg-[#0d0e13]"
                    >
                      {tpl.name}
                    </option>
                  ))}
                </select>

                <button
                  type="submit"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-semibold text-[#050505] hover:bg-zinc-200"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{lang === "vi" ? "Thêm" : "Add"}</span>
                </button>
              </form>

              {/* Existing Schedule Slots */}
              <div className="astra-scrollbar max-h-56 space-y-2 overflow-y-auto">
                <AnimatePresence initial={false}>
                  {presence.scheduleEntries.map((entry) => {
                    const tpl = allTemplates.find(
                      (t) => t.id === entry.templateId
                    );
                    const dayName =
                      presence.scheduleMode === "daily"
                        ? lang === "vi"
                          ? "Mỗi ngày"
                          : "Every day"
                        : (lang === "vi" ? WEEKDAYS_VI : WEEKDAYS_EN)[
                            entry.weekday
                          ] ?? "Mon";

                    return (
                      <m.div
                        key={entry.id}
                        layout
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#101218] px-3.5 py-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="rounded-md border border-white/15 bg-white/[0.06] px-2 py-0.5 font-mono text-[10px] text-zinc-300">
                            {dayName}
                          </span>
                          <span className="font-mono text-xs font-bold text-white">
                            {entry.time}
                          </span>
                          <span className="truncate text-xs text-zinc-300">
                            → {tpl?.name ?? entry.templateId}
                          </span>
                        </div>

                        <button
                          type="button"
                          aria-label="Remove schedule slot"
                          onClick={() => handleDeleteScheduleEntry(entry.id)}
                          className="rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-white/10 hover:text-white"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </m.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            </m.div>
          )}
        </AnimatePresence>
      </div>

      {/* RIGHT: STICKY LIVE DISCORD PREVIEW + ACTIONS */}
      <aside className="space-y-3.5 lg:sticky lg:top-6 lg:col-span-5">
        <LiveDiscordProfileCard
          config={presence}
          rpcSlots={data.rpcSlots}
          activeRpcId={data.activeRpcId}
          onSelectRpcSlot={(id) => selectRpcSlot(workspaceKey, id)}
          displayName={displayName}
          username={username}
          avatarUrl={avatarUrl}
          bannerUrl={bannerUrl}
          bannerColor={bannerColor}
          planBadge={planBadge}
          discordId={discordId}
          slotsText={slotsText}
          sheenKey={sheenKey}
          lang={lang}
        />

        <div className="mono-card space-y-2.5 rounded-2xl border-white/15 bg-[#08090e]/95 p-3.5">
          <div className="flex flex-wrap gap-2">
            <m.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={handleSaveSnapshot}
              className="group relative inline-flex h-9 flex-1 items-center justify-center gap-2 overflow-hidden rounded-full bg-white px-4 text-xs font-semibold text-[#050505] shadow-[0_0_22px_rgba(255,255,255,0.18)] transition-colors hover:bg-zinc-200"
            >
              {savedFeedback ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{lang === "vi" ? "Đã lưu & Đồng bộ" : "Synced!"}</span>
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {lang === "vi" ? "Lưu & Đồng bộ" : "Save & Sync"}
                  </span>
                </>
              )}
            </m.button>

            <button
              type="button"
              onClick={() => setSaveTplOpen((v) => !v)}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-white/20 bg-white/[0.05] px-3.5 text-xs font-medium text-white transition-colors hover:border-white/40 hover:bg-white/10"
            >
              <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {tplSavedFeedback
                  ? lang === "vi"
                    ? "Đã lưu!"
                    : "Saved!"
                  : lang === "vi"
                    ? "Lưu Mẫu"
                    : "Save Preset"}
              </span>
            </button>

            <button
              type="button"
              title={
                lang === "vi" ? "Khôi phục mặc định" : "Reset to defaults"
              }
              aria-label={
                lang === "vi" ? "Khôi phục mặc định" : "Reset to defaults"
              }
              onClick={() => resetPresenceConfig(workspaceKey)}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-zinc-300 transition-colors hover:border-white/35 hover:bg-white/10 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <AnimatePresence>
            {saveTplOpen && (
              <m.form
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                onSubmit={handleSaveAsTemplate}
                className="flex gap-2 overflow-hidden pt-1"
              >
                <input
                  type="text"
                  value={tplName}
                  onChange={(e) => setTplName(e.target.value)}
                  placeholder={
                    lang === "vi"
                      ? "Đặt tên Template mới..."
                      : "Enter new template name..."
                  }
                  className="h-8.5 flex-1 rounded-xl border border-white/15 bg-black/60 px-3 text-xs text-white placeholder:text-zinc-500 focus:border-white/45 focus:outline-none"
                />
                <button
                  type="submit"
                  className="h-8.5 shrink-0 rounded-xl bg-white px-4 text-xs font-semibold text-[#050505] hover:bg-zinc-200"
                >
                  {lang === "vi" ? "Lưu" : "Save"}
                </button>
              </m.form>
            )}
          </AnimatePresence>
        </div>
      </aside>
    </div>
  );
}
