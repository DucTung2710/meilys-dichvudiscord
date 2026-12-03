
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
} from "react";
import Image from "@/astra/next/image";
import Link from "@/astra/next/link";
import { useRouter } from "@/astra/next/navigation";
import {
  AnimatePresence,
  m,
  useMotionValue,
  useSpring,
} from "framer-motion";
import {
  ArrowRight,
  Lock,
  LogOut,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  AddTokenDialog,
  type VerifiedAccountDto,
} from "@/astra/components/select/AddTokenDialog";
import { BrandMark } from "@/astra/components/ui/BrandMark";
import { LanguageToggle } from "@/astra/components/ui/LanguageToggle";
import { logoutSession, useAuthSession } from "@/astra/lib/auth-client";
import { useLanguage } from "@/astra/lib/i18n";
import { PERSONAL_PLANS_MAP } from "@/astra/lib/plans";
import {
  addPersonalSlot,
  refreshTokenWorkspace,
  getGroupQuota,
  getPersonalQuota,
  getUsedGroupTokens,
  removePersonalSlot,
  setActiveWorkspace,
  useTokenWorkspace,
  type PersonalSlot,
} from "@/astra/lib/token-workspace";
import { cn } from "@/astra/lib/cn";
import { toast } from "sonner";

function SlotTiltCard({
  slot,
  planName,
  isPaidPlan,
  isSelected,
  lang,
  onSelectAndEnter,
  onDelete,
}: {
  slot: PersonalSlot;
  planName: string;
  isPaidPlan: boolean;
  isSelected: boolean;
  lang: "vi" | "en";
  onSelectAndEnter: () => void;
  onDelete: () => void;
}) {
  const rotateXRaw = useMotionValue(0);
  const rotateYRaw = useMotionValue(0);
  const rotateX = useSpring(rotateXRaw, { stiffness: 260, damping: 24 });
  const rotateY = useSpring(rotateYRaw, { stiffness: 260, damping: 24 });

  const handlePointerMove = (e: PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    e.currentTarget.style.setProperty("--mx", `${x}px`);
    e.currentTarget.style.setProperty("--my", `${y}px`);
    rotateYRaw.set(((x / Math.max(rect.width, 1) - 0.5) * 2) * 4);
    rotateXRaw.set(-((y / Math.max(rect.height, 1) - 0.5) * 2) * 4);
  };

  const handlePointerLeave = () => {
    rotateXRaw.set(0);
    rotateYRaw.set(0);
  };

  return (
    <div style={{ perspective: 900 }} className="flex">
      <m.article
        layout
        role="button"
        tabIndex={0}
        aria-label={
          lang === "vi"
            ? `Vào Dashboard cho ${slot.displayName}`
            : `Enter Dashboard as ${slot.displayName}`
        }
        onClick={onSelectAndEnter}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelectAndEnter();
          }
        }}
        initial={{ opacity: 0, y: 14, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, scale: 0.94 }}
        whileHover={{ y: -4 }}
        whileTap={{ scale: 0.99 }}
        style={{ rotateX, rotateY }}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className={cn(
          "mono-card group/slot relative flex w-full cursor-pointer flex-col justify-between gap-3.5 overflow-hidden rounded-2xl p-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70",
          isSelected
            ? "border-white/40 bg-white/[0.07] shadow-[0_14px_40px_rgba(255,255,255,0.08)]"
            : "border-white/12 bg-white/[0.03] hover:border-white/30 hover:bg-white/[0.055]"
        )}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover/slot:opacity-100"
          style={{
            background:
              "radial-gradient(220px circle at var(--mx, 50%) var(--my, 30%), rgba(255,255,255,0.11), transparent 65%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/65 to-transparent"
        />

        <div className="relative z-10 flex items-start justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="relative h-11 w-11 shrink-0 rounded-full border border-white/20 bg-zinc-900">
              <Image
                src={slot.avatarUrl}
                alt={slot.displayName}
                width={44}
                height={44}
                unoptimized={slot.avatarUrl.includes(".gif")}
                className="h-full w-full rounded-full object-cover"
              />
              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#0c0c10] bg-emerald-400" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                {slot.displayName}
              </p>
              <p className="truncate font-mono text-xs text-zinc-400">
                @{slot.username}
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label={`Remove ${slot.displayName}`}
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            className="rounded-lg p-1.5 text-zinc-500 opacity-70 transition-all hover:bg-white/10 hover:text-white group-hover/slot:opacity-100"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-white/[0.07] pt-3 text-xs">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide",
              isPaidPlan
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                : "border-white/15 bg-black/50 text-zinc-300"
            )}
          >
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full",
                isPaidPlan ? "bg-emerald-400" : "bg-zinc-400"
              )}
            />
            <span>{planName}</span>
          </span>

          <span className="inline-flex items-center gap-1 font-medium text-zinc-300 transition-colors group-hover/slot:text-white">
            <span>{lang === "vi" ? "Vào Dashboard" : "Enter"}</span>
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform duration-200 group-hover/slot:translate-x-0.5"
              aria-hidden="true"
            />
          </span>
        </div>
      </m.article>
    </div>
  );
}

export function TokenSelectWorkspace() {
  const router = useRouter();
  const session = useAuthSession();
  const workspace = useTokenWorkspace();
  const { lang } = useLanguage();


  // Modal state
  const [modalTarget, setModalTarget] = useState<"personal" | "group" | null>(
    null
  );
  const [modalInstanceKey, setModalInstanceKey] = useState(0);

  // Main-page celebration state after token sync
  const [celebration, setCelebration] = useState<{
    slotId: string;
    account: VerifiedAccountDto;
  } | null>(null);
  const [celebrationKey, setCelebrationKey] = useState(0);
  const celebrationPendingReplayRef = useRef(false);
  const handledEventStateRef = useRef<string | null>(null);

  const handlePersonalSynced = useCallback(
    (res: { slotId: string; account: VerifiedAccountDto }) => {
      setModalTarget(null);
      celebrationPendingReplayRef.current =
        typeof document !== "undefined" &&
        document.visibilityState !== "visible";
      setCelebration(res);
      setCelebrationKey((k) => k + 1);
    },
    []
  );

  useEffect(() => {
    if (session === null) {
      router.replace("/login");
    }
  }, [session, router]);


  // Fallback cross-tab sync listener when AddTokenDialog is closed
  useEffect(() => {
    if (modalTarget === "personal") return;

    const acceptAccount = async (acc: VerifiedAccountDto, state?: string) => {
      if (state && handledEventStateRef.current === state) return;
      if (state) handledEventStateRef.current = state;
      // The callback tab bound the token; this tab still has the old billing snapshot.
      await refreshTokenWorkspace();
      const slotRes = addPersonalSlot({ discordId: acc.discordId });
      if (!slotRes.ok) return;
      handlePersonalSynced({ slotId: slotRes.slot.id, account: acc });
    };

    let ch: BroadcastChannel | null = null;
    try {
      ch = new BroadcastChannel("astra_token_sync");
      ch.onmessage = (event: MessageEvent) => {
        const msg = event.data as {
          type?: string;
          state?: string;
          account?: VerifiedAccountDto;
        } | null;
        if (msg?.type === "synced" && msg.account) {
          void acceptAccount(msg.account, msg.state);
        }
      };
    } catch {
      // BroadcastChannel unavailable
    }

    const onStorage = (event: StorageEvent) => {
      if (event.key !== "astra_token_sync_event" || !event.newValue) return;
      try {
        const parsed = JSON.parse(event.newValue) as {
          state?: string;
          account?: VerifiedAccountDto;
        };
        if (parsed.account) {
          void acceptAccount(parsed.account, parsed.state);
        }
      } catch {
        // Ignore malformed payload
      }
    };

    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("storage", onStorage);
      try {
        ch?.close();
      } catch {
        // Ignore close error
      }
    };
  }, [modalTarget, handlePersonalSynced]);

  // Replay celebration animation when user closes sync tab and returns here
  useEffect(() => {
    if (!celebration) return;

    const handleReturn = () => {
      if (
        document.visibilityState === "visible" &&
        celebrationPendingReplayRef.current
      ) {
        celebrationPendingReplayRef.current = false;
        setCelebrationKey((k) => k + 1);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCelebration(null);
      }
    };

    document.addEventListener("visibilitychange", handleReturn);
    window.addEventListener("focus", handleReturn);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("visibilitychange", handleReturn);
      window.removeEventListener("focus", handleReturn);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [celebration]);

  if (session === undefined || session === null || !workspace.loaded) {
    return (
      <div className="flex min-h-screen items-center justify-center text-xs text-zinc-400">
        {lang === "vi"
          ? "Đang kiểm tra tài khoản Discord..."
          : "Verifying Discord session..."}
      </div>
    );
  }

  const displayName = session.globalName || session.username;
  const personalQuota = getPersonalQuota(workspace);
  const personalUsed = workspace.personalSlots.length;
  const personalRemaining = Math.max(0, personalQuota - personalUsed);
  const personalMeta = PERSONAL_PLANS_MAP[workspace.activePersonalPlan];

  const groupQuota = getGroupQuota(workspace);
  const groupUsed = getUsedGroupTokens(workspace);
  const groupRemaining = Math.max(0, groupQuota - groupUsed);

  const openModal = (target: "personal" | "group") => {
    setModalInstanceKey((prev) => prev + 1);
    setModalTarget(target);
  };

  const handleEnterDashboard = (mode: "personal" | "group", id: string) => {
    setModalTarget(null);
    setActiveWorkspace({ mode, id });
    router.push(`/dashboard?mode=${mode}&id=${encodeURIComponent(id)}`);
  };

  const handleSignOut = async () => {
    await logoutSession();
    router.push("/login");
  };

  return (
    <div className="flex min-h-screen flex-col px-4 py-5 sm:px-6">
      {/* Top Floating Pill Header */}
      <m.header
        initial={{ opacity: 0, y: -14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 rounded-full border border-white/15 bg-[#09090b]/85 px-4 py-2 backdrop-blur-xl shadow-[0_12px_40px_rgba(0,0,0,0.6)]"
      >
        <div className="flex items-center gap-3">
          <Link
            href="/"
            prefetch
            className="inline-flex items-center gap-2 text-sm font-semibold text-white"
          >
            <BrandMark className="h-7 w-7 rounded-full" />
            <span>dichvudiscord.xyz</span>
          </Link>
          <span className="hidden rounded-full border border-white/15 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] text-zinc-300 sm:inline-flex">
            Workspace
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="hidden rounded-full border border-white/15 bg-white/[0.05] px-3 py-1 font-mono text-[11px] text-zinc-200 md:inline-flex">
            {lang === "vi" ? personalMeta.nameVi : personalMeta.nameEn} ·{" "}
            {personalUsed}/{personalQuota} Token
          </span>

          <div className="hidden items-center gap-2 rounded-full border border-white/15 bg-black/60 py-1 pl-1.5 pr-3 sm:inline-flex">
            <div className="relative h-5 w-5">
              <Image
                src={session.avatarUrl}
                alt={displayName}
                width={20}
                height={20}
                className="h-5 w-5 rounded-full object-cover"
              />
              <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full border border-black bg-[#23a55a]" />
            </div>
            <span className="text-xs font-medium text-white">
              @{session.username}
            </span>
          </div>

          <LanguageToggle />

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-white/35 hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">
              {lang === "vi" ? "Đăng xuất" : "Sign Out"}
            </span>
          </button>
        </div>
      </m.header>

      {/* Main Horizontal Workspace */}
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-10 py-10">
        {/* BAND 1: PERSONAL MODE (HORIZONTAL ROW) */}
        <m.section
          initial={{ opacity: 0, y: 20, filter: "blur(6px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold text-white sm:text-2xl">
                {lang === "vi" ? "Chế độ Lẻ · Cá nhân" : "Solo Mode · Personal"}{" "}
                <span className="font-mono text-sm font-normal text-zinc-400">
                  ({personalUsed} / {personalQuota} Token)
                </span>
              </h1>
              <p className="mt-0.5 text-xs text-zinc-400">
                {lang === "vi"
                  ? `Đang dùng gói ${personalMeta.nameVi}. Chọn tài khoản bên dưới để vào Dashboard.`
                  : `Active ${personalMeta.nameEn} plan. Pick or add a connection below to enter Dashboard.`}
              </p>
            </div>

            <Link
              href="/pricing"
              prefetch
              className="rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1.5 font-mono text-[11px] text-zinc-200 transition-colors hover:border-white/40 hover:bg-white/10 hover:text-white"
            >
              {lang === "vi" ? "Nâng cấp gói →" : "Upgrade Plan →"}
            </Link>
          </div>

          {/* Compact Horizontal Grid Row */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            <AnimatePresence mode="popLayout">
              {workspace.personalSlots.map((slot) => (
                <SlotTiltCard
                  key={slot.id}
                  slot={slot}
                  planName={
                    lang === "vi" ? personalMeta.nameVi : personalMeta.nameEn
                  }
                  isPaidPlan={workspace.activePersonalPlan !== "free"}
                  isSelected={
                    workspace.activeSelection?.mode === "personal" &&
                    workspace.activeSelection.id === slot.id
                  }
                  lang={lang}
                  onSelectAndEnter={() =>
                    handleEnterDashboard("personal", slot.id)
                  }
                  onDelete={() => {
                    const ask =
                      lang === "vi"
                        ? `Gỡ token @${slot.username}? RPC của tài khoản này sẽ dừng.`
                        : `Remove @${slot.username}'s token? Its RPC will stop.`;
                    if (!window.confirm(ask)) return;
                    removePersonalSlot(slot.id).catch((err: unknown) =>
                      toast.error(err instanceof Error ? err.message : String(err))
                    );
                  }}
                />
              ))}
            </AnimatePresence>

            {/* Empty Add Card (or Quota Reached Card) */}
            {personalRemaining > 0 ? (
              <m.button
                type="button"
                whileHover={{ y: -4, scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => openModal("personal")}
                className="mono-card group flex min-h-[126px] flex-col items-center justify-center rounded-2xl border-dashed border-white/25 p-4 text-center transition-colors hover:border-white/55 hover:bg-white/[0.05]"
              >
                <span className="mb-2 flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-white/[0.06] text-white transition-transform duration-300 group-hover:rotate-90 group-hover:scale-110">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="text-xs font-semibold text-white">
                  {lang === "vi"
                    ? "Bấm để thêm Token"
                    : "Click to add Token"}
                </span>
                <span className="mt-0.5 text-[11px] text-zinc-400">
                  {lang === "vi"
                    ? `Còn ${personalRemaining} slot (${personalMeta.nameVi})`
                    : `${personalRemaining} left (${personalMeta.nameEn})`}
                </span>
              </m.button>
            ) : (
              <div className="mono-card flex min-h-[126px] flex-col items-center justify-center rounded-2xl border-dashed border-white/20 p-4 text-center">
                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-white">
                  <Lock className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
                  <span>
                    {lang === "vi"
                      ? `Hết slot (${personalUsed}/${personalQuota})`
                      : `Full (${personalUsed}/${personalQuota})`}
                  </span>
                </div>
                <Link
                  href="/pricing"
                  prefetch
                  className="mt-1.5 rounded-full bg-white px-4 py-1.5 text-[11px] font-semibold text-[#050505] transition-colors hover:bg-zinc-200"
                >
                  {lang === "vi" ? "Mở rộng ngay" : "Expand Slots"}
                </Link>
              </div>
            )}

          </div>
        </m.section>

      </main>

      <AddTokenDialog
        key={modalInstanceKey}
        open={modalTarget !== null}
        target={modalTarget}
        onClose={() => setModalTarget(null)}
        onEnterDashboard={handleEnterDashboard}
        onPersonalSynced={handlePersonalSynced}
        session={session}
        personalRemaining={personalRemaining}
        personalQuota={personalQuota}
        personalUsed={personalUsed}
        groupRemaining={groupRemaining}
        groupQuota={groupQuota}
        groupUsed={groupUsed}
        lang={lang}
      />

      {/* Main-Page Sync Celebration Modal */}
      <AnimatePresence>
        {celebration && (
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-3 backdrop-blur-md sm:p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setCelebration(null);
            }}
          >
            <m.div
              key={`main-sync-celebration-${celebrationKey}`}
              role="dialog"
              aria-modal="true"
              aria-labelledby="main-sync-success-title"
              initial={{ opacity: 0, scale: 0.9, y: 22, filter: "blur(8px)" }}
              animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, scale: 0.94, y: 12, filter: "blur(4px)" }}
              transition={{ type: "spring", stiffness: 320, damping: 24 }}
              className="mono-card astra-scrollbar relative max-h-[calc(100dvh-2rem)] w-full max-w-sm overflow-y-auto rounded-3xl border border-emerald-400/25 bg-[#0c0d12]/95 p-6 text-white shadow-[0_32px_90px_rgba(0,0,0,0.88),0_0_60px_rgba(16,185,129,0.14),inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-2xl"
            >
              <m.div
                aria-hidden="true"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: [0.45, 0.8, 0.45], scale: [1, 1.08, 1] }}
                transition={{
                  duration: 3.8,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="pointer-events-none absolute -top-24 left-1/2 h-52 w-72 -translate-x-1/2 rounded-full bg-emerald-500/20 blur-3xl"
              />

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/80 to-transparent"
              />

              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setCelebration(null)}
                className="relative z-10 ml-auto flex rounded-full border border-white/15 bg-white/[0.05] p-1.5 text-zinc-400 transition-colors hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>

              <div className="relative z-10 -mt-3 flex flex-col items-center pb-1 text-center">
                {/* Hero Crest with Sonar Pulse Rings + Radial Sparkle Burst */}
                <div className="relative flex h-20 w-20 items-center justify-center">
                  <m.span
                    aria-hidden="true"
                    initial={{ scale: 0.7, opacity: 0.7 }}
                    animate={{ scale: 1.9, opacity: 0 }}
                    transition={{ duration: 1.15, ease: "easeOut" }}
                    className="absolute h-14 w-14 rounded-full border border-emerald-400/60"
                  />
                  <m.span
                    aria-hidden="true"
                    initial={{ scale: 0.7, opacity: 0.55 }}
                    animate={{ scale: 2.15, opacity: 0 }}
                    transition={{
                      duration: 1.35,
                      delay: 0.16,
                      ease: "easeOut",
                    }}
                    className="absolute h-14 w-14 rounded-full border border-white/35"
                  />

                  {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, idx) => {
                    const rad = (deg * Math.PI) / 180;
                    const tx = Math.round(Math.cos(rad) * 38);
                    const ty = Math.round(Math.sin(rad) * 38);
                    return (
                      <m.span
                        key={deg}
                        aria-hidden="true"
                        initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
                        animate={{
                          x: tx,
                          y: ty,
                          scale: [0, 1.2, 0],
                          opacity: [1, 1, 0],
                        }}
                        transition={{
                          duration: 0.75,
                          delay: 0.08 + idx * 0.025,
                          ease: "easeOut",
                        }}
                        className={cn(
                          "absolute h-1.5 w-1.5 rounded-full",
                          idx % 2 === 0 ? "bg-emerald-400" : "bg-white"
                        )}
                      />
                    );
                  })}

                  <m.div
                    initial={{ scale: 0.55, opacity: 0, rotate: -14 }}
                    animate={{ scale: 1, opacity: 1, rotate: 0 }}
                    transition={{
                      type: "spring",
                      stiffness: 380,
                      damping: 20,
                    }}
                    className="relative flex h-16 w-16 items-center justify-center rounded-full border border-emerald-400/45 bg-gradient-to-b from-emerald-400/25 to-emerald-600/10 text-emerald-300 shadow-[0_0_36px_rgba(16,185,129,0.32)]"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="h-8 w-8"
                      fill="none"
                      aria-hidden="true"
                    >
                      <m.path
                        d="M5 13l4 4L19 7"
                        stroke="currentColor"
                        strokeWidth={2.5}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{
                          duration: 0.45,
                          delay: 0.14,
                          ease: "easeOut",
                        }}
                      />
                    </svg>
                  </m.div>
                </div>

                <m.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.12, duration: 0.28 }}
                  className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/12 px-3 py-0.5 text-[10px] font-semibold tracking-wider text-emerald-300 uppercase"
                >
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  <span>MEILYS · SYNCED</span>
                </m.div>

                <m.h2
                  id="main-sync-success-title"
                  initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  transition={{
                    type: "spring",
                    stiffness: 320,
                    damping: 26,
                    delay: 0.15,
                  }}
                  className="mt-3 text-xl font-bold tracking-tight text-white"
                >
                  {lang === "vi"
                    ? "Đồng bộ token thành công!"
                    : "Token Synced Successfully!"}
                </m.h2>

                <m.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2, duration: 0.28 }}
                  className="mt-1 max-w-xs text-xs leading-relaxed text-zinc-400"
                >
                  {lang === "vi"
                    ? "Tài khoản Discord đã liên kết an toàn và sẵn sàng chạy Presence 24/7."
                    : "Discord account linked securely and ready for 24/7 Presence."}
                </m.p>

                {/* Showcase Account Card */}
                <m.div
                  initial={{
                    opacity: 0,
                    y: 16,
                    scale: 0.95,
                    filter: "blur(6px)",
                  }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    scale: 1,
                    filter: "blur(0px)",
                  }}
                  transition={{
                    type: "spring",
                    stiffness: 300,
                    damping: 24,
                    delay: 0.22,
                  }}
                  className="relative mt-5 flex w-full items-center gap-3.5 overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-[#141720] via-[#101219] to-[#0c0d12] p-4 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                >
                  <m.div
                    aria-hidden="true"
                    initial={{ x: "-120%" }}
                    animate={{ x: "220%" }}
                    transition={{
                      duration: 1.4,
                      delay: 0.45,
                      repeat: Infinity,
                      repeatDelay: 3.4,
                      ease: "easeInOut",
                    }}
                    className="pointer-events-none absolute inset-y-0 left-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/[0.08] to-transparent"
                  />

                  <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
                    <m.div
                      aria-hidden="true"
                      animate={{ rotate: 360 }}
                      transition={{
                        duration: 8,
                        repeat: Infinity,
                        ease: "linear",
                      }}
                      className="absolute inset-0 rounded-full bg-gradient-to-tr from-emerald-400 via-white/70 to-emerald-500/20 p-[2px]"
                    >
                      <div className="h-full w-full rounded-full bg-[#101219]" />
                    </m.div>

                    <div className="relative h-12 w-12 overflow-hidden rounded-full bg-zinc-900">
                      <Image
                        src={celebration.account.avatarUrl}
                        alt={
                          celebration.account.globalName ||
                          celebration.account.username
                        }
                        width={48}
                        height={48}
                        unoptimized={celebration.account.avatarUrl.includes(
                          ".gif"
                        )}
                        className="h-full w-full rounded-full object-cover"
                      />
                    </div>

                    <span className="absolute right-0 bottom-0 flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-[#101219] bg-emerald-400">
                      <span className="h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                    </span>
                  </div>

                  <div className="relative min-w-0 flex-1">
                    <p className="truncate text-base font-bold tracking-tight text-white">
                      {celebration.account.globalName ||
                        celebration.account.username}
                    </p>
                    <p className="truncate font-mono text-xs font-medium text-emerald-300">
                      @{celebration.account.username}
                    </p>
                    <p className="mt-0.5 truncate font-mono text-[10px] text-zinc-400">
                      Cloud 24/7 · {celebration.account.discordId}
                    </p>
                  </div>

                  <span className="relative inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-1 font-mono text-[10px] font-semibold text-emerald-300">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                    <span>{lang === "vi" ? "Sẵn sàng" : "READY"}</span>
                  </span>
                </m.div>

                <m.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3, duration: 0.3 }}
                  className="mt-5 flex w-full flex-col gap-2"
                >
                  <m.button
                    type="button"
                    whileHover={{ scale: 1.015 }}
                    whileTap={{ scale: 0.985 }}
                    onClick={() => {
                      const slotId = celebration.slotId;
                      setCelebration(null);
                      handleEnterDashboard("personal", slotId);
                    }}
                    className="group relative inline-flex h-10 w-full items-center justify-center gap-2 overflow-hidden rounded-full bg-white px-5 text-xs font-semibold text-[#050505] shadow-[0_0_28px_rgba(255,255,255,0.22)] transition-colors hover:bg-zinc-200"
                  >
                    <span
                      aria-hidden="true"
                      className="animate-btn-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-black/15 to-transparent opacity-0 group-hover:opacity-100"
                    />
                    <span className="relative z-10">
                      {lang === "vi"
                        ? "Tiếp tục vào Dashboard"
                        : "Continue to Dashboard"}
                    </span>
                    <ArrowRight
                      className="relative z-10 h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </m.button>

                  <button
                    type="button"
                    onClick={() => setCelebration(null)}
                    className="inline-flex h-9 w-full items-center justify-center rounded-full border border-white/15 bg-white/[0.04] px-4 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/[0.09] hover:text-white"
                  >
                    {lang === "vi" ? "Đóng" : "Close"}
                  </button>
                </m.div>
              </div>
            </m.div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}
