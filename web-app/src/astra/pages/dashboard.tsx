
import { Suspense, useEffect, useRef, useState } from "react";
import Image from "@/astra/next/image";
import Link from "@/astra/next/link";
import { useRouter, useSearchParams } from "@/astra/next/navigation";
import { AnimatePresence, m } from "framer-motion";
import {
  Check,
  ChevronsUpDown,
  ExternalLink,
  ImageIcon,
  KeyRound,
  Layers,
  LayoutDashboard,
  LogOut,
  Plus,
  Power,
  Search,
  Sliders,
  Users,
  Mic,
  Swords,
  Wrench,
  Wallet,
  ShieldCheck,
} from "lucide-react";
import { AssetsPanel } from "@/astra/components/dashboard/AssetsPanel";
import { CommandPalette } from "@/astra/components/dashboard/DashboardMotion";
import {
  OverviewPanel,
  type OverviewStudioSubTab,
} from "@/astra/components/dashboard/OverviewPanel";
import { PresenceStudioPanel } from "@/astra/components/dashboard/PresenceStudioPanel";
import { TemplatesPanel } from "@/astra/components/dashboard/TemplatesPanel";
import { BrandMark } from "@/astra/components/ui/BrandMark";
import { LanguageToggle } from "@/astra/components/ui/LanguageToggle";
import { logoutSession, useAuthSession } from "@/astra/lib/auth-client";
import {
  syncWorkspaceFromServer,
  togglePresenceEnabled,
  useDashboardWorkspace,
} from "@/astra/lib/dashboard-store";
import { useLanguage } from "@/astra/lib/i18n";
import { GROUP_PLANS_MAP, PERSONAL_PLANS_MAP } from "@/astra/lib/plans";
import {
  accountNumberFor,
  getGroupQuota,
  getPersonalQuota,
  getUsedGroupTokens,
  setActiveWorkspace,
  useTokenWorkspace,
} from "@/astra/lib/token-workspace";
import { cn } from "@/astra/lib/cn";

type DashboardTab = "overview" | "studio" | "templates" | "assets";

function isRenderableAvatar(url?: string | null): url is string {
  if (!url) return false;
  const clean = url.trim();
  return (
    clean.startsWith("/") ||
    clean.startsWith("https://") ||
    clean.startsWith("http://") ||
    clean.startsWith("data:image/")
  );
}

function DashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const session = useAuthSession();
  const workspace = useTokenWorkspace();
  const { lang } = useLanguage();
  const [activeTab, setActiveTab] = useState<DashboardTab>("overview");
  const [studioSubTab, setStudioSubTab] =
    useState<OverviewStudioSubTab>("rpc");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const switcherRef = useRef<HTMLDivElement | null>(null);

  const modeParam = searchParams.get("mode");
  const idParam = searchParams.get("id");

  const resolvedMode: "personal" | "group" =
    modeParam === "group" || modeParam === "personal"
      ? modeParam
      : workspace.activeSelection?.mode ?? "personal";
  const resolvedId = idParam ?? workspace.activeSelection?.id ?? null;

  const activePersonalSlot =
    resolvedMode === "personal"
      ? workspace.personalSlots.find((s) => s.id === resolvedId) ??
        workspace.personalSlots[0]
      : undefined;

  const activeGroup =
    resolvedMode === "group"
      ? workspace.groups.find((g) => g.id === resolvedId) ?? workspace.groups[0]
      : undefined;

  const workspaceKey = activeGroup
    ? `group:${activeGroup.id}`
    : activePersonalSlot
      ? `personal:${activePersonalSlot.id}`
      : `personal:${session?.id ?? "guest"}`;

  const dashboardData = useDashboardWorkspace(workspaceKey);

  useEffect(() => {
    if (session === null) {
      router.replace("/login");
    }
  }, [session, router]);

  useEffect(() => {
    if (session && workspace.loaded && workspace.personalSlots.length === 0) {
      router.replace("/select");
    }
  }, [session, workspace.loaded, workspace.personalSlots.length, router]);

  useEffect(() => {
    if (session && activePersonalSlot && workspaceKey) {
      void syncWorkspaceFromServer(workspaceKey);
    }
  }, [session, activePersonalSlot, workspaceKey]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!switcherOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        switcherRef.current &&
        !switcherRef.current.contains(e.target as Node)
      ) {
        setSwitcherOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSwitcherOpen(false);
      }
    };
    window.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleEsc);
    return () => {
      window.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [switcherOpen]);

  if (session === undefined || session === null || !activePersonalSlot) {
    return (
      <div className="flex min-h-screen items-center justify-center text-xs text-zinc-400">
        {lang === "vi"
          ? "Đang xác thực phiên Discord..."
          : "Verifying Discord session..."}
      </div>
    );
  }

  const handleSignOut = async () => {
    await logoutSession();
    router.push("/login");
  };

  const personalMeta = PERSONAL_PLANS_MAP[workspace.activePersonalPlan];
  const groupMeta = workspace.activeGroupPlan
    ? GROUP_PLANS_MAP[workspace.activeGroupPlan]
    : null;

  const isGroupActive = resolvedMode === "group" && Boolean(activeGroup);

  const planName = isGroupActive
    ? groupMeta
      ? lang === "vi"
        ? groupMeta.nameVi
        : groupMeta.nameEn
      : "Group"
    : lang === "vi"
      ? personalMeta.nameVi
      : personalMeta.nameEn;

  const isPaidPlan = isGroupActive
    ? true
    : workspace.activePersonalPlan !== "free";

  const usedSlots = isGroupActive
    ? getUsedGroupTokens(workspace)
    : workspace.personalSlots.length;
  const quotaSlots = isGroupActive
    ? getGroupQuota(workspace)
    : getPersonalQuota(workspace);

  const activeDisplayName = isGroupActive
    ? activeGroup!.name
    : activePersonalSlot?.displayName ??
      (session.globalName || session.username);

  const activeUsername = activePersonalSlot?.username ?? session.username;
  const activeAvatarUrl = activePersonalSlot?.avatarUrl ?? session.avatarUrl;
  const isSameAsSession =
    !activePersonalSlot?.discordId ||
    activePersonalSlot.discordId === session.id;
  const activeBannerUrl = isGroupActive
    ? null
    : activePersonalSlot?.bannerUrl ??
      (isSameAsSession ? session.bannerUrl ?? null : null);
  const activeBannerColor = isGroupActive
    ? null
    : activePersonalSlot?.bannerColor ??
      (isSameAsSession ? session.bannerColor ?? null : null);
  const activeDiscordId = activePersonalSlot?.discordId ?? session.id;

  const sidebarItems: Array<{
    id: DashboardTab;
    label: string;
    Icon: typeof LayoutDashboard;
  }> = [
    {
      id: "overview",
      label: lang === "vi" ? "Tổng quan" : "Overview",
      Icon: LayoutDashboard,
    },
    {
      id: "studio",
      label: "Presence Studio",
      Icon: Sliders,
    },
    {
      id: "templates",
      label: lang === "vi" ? "Mẫu có sẵn" : "Templates",
      Icon: Layers,
    },
    {
      id: "assets",
      label: lang === "vi" ? "Thư viện ảnh" : "Assets",
      Icon: ImageIcon,
    },
  ];

  const currentSection =
    sidebarItems.find((item) => item.id === activeTab) ?? sidebarItems[0];

  const handleOpenStudioSubTab = (sub: OverviewStudioSubTab) => {
    setStudioSubTab(sub);
    setActiveTab("studio");
  };

  const handleSelectAccount = (mode: "personal" | "group", id: string) => {
    setActiveWorkspace({ mode, id });
    setSwitcherOpen(false);
    router.replace(`/dashboard?mode=${mode}&id=${encodeURIComponent(id)}`);
  };

  const totalAccountsCount =
    workspace.personalSlots.length + workspace.groups.length;

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      {/* Compact Obsidian Glass Sidebar Rail */}
      <aside className="mono-card relative flex w-full shrink-0 flex-col justify-between border-b border-white/[0.08] bg-[#06070b]/95 p-3.5 backdrop-blur-xl md:sticky md:top-0 md:h-screen md:w-60 md:border-b-0 md:border-r">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="absolute inset-x-0 top-0 h-32 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.08),transparent_65%)]" />
        </div>

        <div className="relative z-10">
          <div className="flex items-center justify-between px-2 py-1">
            <Link
              href="/"
              prefetch
              className="inline-flex items-center gap-2 text-sm font-semibold text-white"
            >
              <BrandMark className="h-7 w-7 rounded-full" />
              <span>dichvudiscord.xyz</span>
            </Link>
            <span className="rounded-full border border-white/15 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-zinc-300">
              {isGroupActive
                ? lang === "vi"
                  ? "Nhóm"
                  : "Group"
                : lang === "vi"
                  ? "Lẻ"
                  : "Solo"}
            </span>
          </div>

          <nav
            aria-label="Dashboard modules"
            className="astra-scrollbar mt-4 flex gap-1.5 overflow-x-auto pb-1 md:flex-col md:overflow-visible md:pb-0"
          >
            {sidebarItems.map(({ id, label, Icon }) => {
              const active = id === activeTab;
              return (
                <m.button
                  key={id}
                  type="button"
                  whileHover={{ x: active ? 0 : 2 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setActiveTab(id)}
                  className={cn(
                    "group/nav relative inline-flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-medium transition-colors",
                    active ? "text-[#050505]" : "text-zinc-400 hover:text-white"
                  )}
                >
                  {active && (
                    <m.span
                      layoutId="dash-nav-pill"
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 32,
                      }}
                      className="absolute inset-0 rounded-xl bg-white shadow-[0_0_24px_rgba(255,255,255,0.22)]"
                    >
                      <m.span
                        layoutId="dash-nav-bar"
                        aria-hidden="true"
                        className="absolute left-1 top-2 bottom-2 hidden w-0.5 rounded-full bg-[#050505] md:block"
                      />
                    </m.span>
                  )}
                  <Icon
                    className="relative z-10 h-4 w-4 shrink-0 transition-transform duration-200 group-hover/nav:scale-105"
                    aria-hidden="true"
                  />
                  <span className="relative z-10 truncate">{label}</span>
                </m.button>
              );
            })}
          </nav>

          <p className="mt-5 px-3.5 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
            {lang === "vi" ? "Công cụ khác" : "More tools"}
          </p>
          <nav aria-label="Meilys tools" className="mt-1.5 flex gap-1.5 overflow-x-auto pb-1 md:flex-col md:overflow-visible md:pb-0">
            {[
              { href: `/account/${accountNumberFor(activePersonalSlot.id)}/miscellaneous/auto-quest`, label: "Auto Quest", Icon: Swords },
              { href: `/account/${accountNumberFor(activePersonalSlot.id)}/voice/voice-camping`, label: lang === "vi" ? "Treo voice" : "Voice Camping", Icon: Mic },
              { href: `/account/${accountNumberFor(activePersonalSlot.id)}/superutils/badges`, label: "SuperUtils", Icon: Wrench },
              { href: "/wallet", label: lang === "vi" ? "Ví & nạp tiền" : "Wallet", Icon: Wallet },
              ...(session.admin ? [{ href: "/admin", label: "Admin", Icon: ShieldCheck }] : []),
            ].map(({ href, label, Icon }) => (
              <Link
                key={label}
                href={href}
                className="inline-flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-medium text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white"
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{label}</span>
              </Link>
            ))}
          </nav>
        </div>

        {/* Bottom Interactive Account Switcher Popover + Sign Out */}
        <div
          ref={switcherRef}
          className="relative z-20 mt-5 hidden border-t border-white/[0.08] pt-3.5 md:block"
        >
          <AnimatePresence>
            {switcherOpen && (
              <m.div
                role="listbox"
                aria-label={
                  lang === "vi" ? "Chọn tài khoản Discord" : "Switch Discord account"
                }
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.96 }}
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
                className="absolute bottom-full left-0 right-0 z-40 mb-2 overflow-hidden rounded-2xl border border-white/15 bg-[#090a10]/98 p-1.5 shadow-[0_20px_60px_rgba(0,0,0,0.92)] backdrop-blur-xl"
              >
                <div className="flex items-center justify-between px-2.5 py-1.5">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                    {lang === "vi" ? "Tài khoản đang có" : "Connected Accounts"}
                  </span>
                  <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-zinc-200">
                    {totalAccountsCount}
                  </span>
                </div>

                <div className="astra-scrollbar max-h-56 space-y-1 overflow-y-auto px-0.5 py-1">
                  {totalAccountsCount === 0 ? (
                    <p className="px-2.5 py-3 text-center text-[11px] text-zinc-500">
                      {lang === "vi"
                        ? "Chưa có Token nào được gắn."
                        : "No Discord tokens linked yet."}
                    </p>
                  ) : (
                    <>
                      {workspace.personalSlots.map((slot) => {
                        const selected =
                          !isGroupActive && activePersonalSlot?.id === slot.id;
                        return (
                          <button
                            key={slot.id}
                            type="button"
                            onClick={() =>
                              handleSelectAccount("personal", slot.id)
                            }
                            className={cn(
                              "flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors",
                              selected
                                ? "bg-white/[0.1] text-white"
                                : "text-zinc-300 hover:bg-white/[0.06] hover:text-white"
                            )}
                          >
                            <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full border border-white/20 bg-zinc-900">
                              <Image
                                src={
                                  isRenderableAvatar(slot.avatarUrl)
                                    ? slot.avatarUrl
                                    : "/astra/astra-avatar.png"
                                }
                                alt={slot.displayName}
                                width={32}
                                height={32}
                                unoptimized
                                className="h-full w-full object-cover"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-semibold">
                                {slot.displayName}
                              </p>
                              <p className="truncate font-mono text-[10px] text-zinc-400">
                                @{slot.username}
                              </p>
                            </div>
                            {selected && (
                              <Check
                                className="h-3.5 w-3.5 shrink-0 text-emerald-400"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        );
                      })}

                      {workspace.groups.map((grp) => {
                        const selected =
                          isGroupActive && activeGroup?.id === grp.id;
                        return (
                          <button
                            key={grp.id}
                            type="button"
                            onClick={() => handleSelectAccount("group", grp.id)}
                            className={cn(
                              "flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors",
                              selected
                                ? "bg-white/[0.1] text-white"
                                : "text-zinc-300 hover:bg-white/[0.06] hover:text-white"
                            )}
                          >
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/[0.06] text-white">
                              <Users className="h-3.5 w-3.5" aria-hidden="true" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-semibold">
                                {grp.name}
                              </p>
                              <p className="truncate font-mono text-[10px] text-zinc-400">
                                {grp.tokenCount} Tokens
                              </p>
                            </div>
                            {selected && (
                              <Check
                                className="h-3.5 w-3.5 shrink-0 text-emerald-400"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        );
                      })}
                    </>
                  )}
                </div>

                <div className="mt-1 border-t border-white/[0.08] pt-1">
                  <Link
                    href="/select"
                    prefetch
                    onClick={() => setSwitcherOpen(false)}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-[11px] font-medium text-zinc-300 transition-colors hover:bg-white/[0.07] hover:text-white"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {lang === "vi"
                        ? "Quản lý / Thêm Token"
                        : "Manage / Add Token"}
                    </span>
                  </Link>
                </div>
              </m.div>
            )}
          </AnimatePresence>

          <button
            type="button"
            aria-expanded={switcherOpen}
            aria-haspopup="listbox"
            onClick={() => setSwitcherOpen((v) => !v)}
            className={cn(
              "mb-2.5 flex w-full items-center gap-2.5 rounded-xl border bg-black/55 px-2.5 py-2 text-left transition-colors",
              switcherOpen
                ? "border-white/35 bg-white/[0.06]"
                : "border-white/12 hover:border-white/30 hover:bg-white/[0.04]"
            )}
          >
            <div className="relative h-9 w-9 shrink-0 rounded-full border border-white/20 bg-zinc-900">
              {isGroupActive ? (
                <div className="flex h-full w-full items-center justify-center rounded-full bg-white/[0.06] text-white">
                  <Users className="h-4 w-4" aria-hidden="true" />
                </div>
              ) : (
                <Image
                  src={
                    isRenderableAvatar(activeAvatarUrl)
                      ? activeAvatarUrl
                      : "/astra/astra-avatar.png"
                  }
                  alt={activeDisplayName}
                  width={36}
                  height={36}
                  unoptimized
                  className="h-full w-full rounded-full object-cover"
                />
              )}
              <span
                className={cn(
                  "absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-black",
                  dashboardData.presence.enabled
                    ? "bg-[#23a55a]"
                    : "bg-zinc-500"
                )}
              />
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">
                {activeDisplayName}
              </p>
              <div className="mt-0.5 flex items-center gap-1.5">
                <span className="truncate font-mono text-[10px] text-zinc-400">
                  {isGroupActive
                    ? `${activeGroup!.tokenCount} Tokens`
                    : `@${activeUsername}`}
                </span>
                <span
                  className={cn(
                    "shrink-0 rounded px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase",
                    isPaidPlan
                      ? "bg-white text-[#050505]"
                      : "bg-white/10 text-zinc-300"
                  )}
                >
                  {planName}
                </span>
              </div>
            </div>

            <ChevronsUpDown
              className="h-3.5 w-3.5 shrink-0 text-zinc-500"
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-white/30 hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{lang === "vi" ? "Đăng xuất" : "Sign Out"}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sleek Single-Row 56px Topbar */}
        <header className="flex min-h-[56px] flex-wrap items-center justify-between gap-2.5 border-b border-white/[0.08] bg-[#050507]/85 px-4 py-2 backdrop-blur-xl sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <span className="font-mono text-xs text-zinc-500">dichvudiscord.xyz</span>
            <span className="text-zinc-600">/</span>
            <h1 className="truncate text-sm font-bold tracking-tight text-white">
              {currentSection.label}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Raycast-style Ctrl+K Command Palette Trigger */}
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="inline-flex h-8 items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-3 text-[11px] text-zinc-400 transition-colors hover:border-white/30 hover:bg-white/[0.08] hover:text-white"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">
                {lang === "vi" ? "Tìm nhanh..." : "Search or jump..."}
              </span>
              <kbd className="rounded border border-white/15 bg-black/60 px-1.5 py-0.5 font-mono text-[9px] text-zinc-300">
                Ctrl K
              </kbd>
            </button>

            <m.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => togglePresenceEnabled(workspaceKey)}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 font-mono text-[11px] font-medium transition-colors",
                dashboardData.presence.enabled
                  ? "border-emerald-500/35 bg-emerald-500/12 text-emerald-300 hover:bg-emerald-500/20"
                  : "border-white/15 bg-white/[0.04] text-zinc-300 hover:border-white/35 hover:text-white"
              )}
              title={
                lang === "vi"
                  ? "Bấm để Bật / Tắt nhanh Presence"
                  : "Click to toggle 24/7 Presence"
              }
            >
              <Power className="h-3 w-3" aria-hidden="true" />
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  dashboardData.presence.enabled
                    ? "animate-pulse bg-emerald-400"
                    : "bg-zinc-500"
                )}
              />
              <span>
                {dashboardData.presence.enabled ? "RPC Live" : "RPC Off"}
              </span>
            </m.button>

            <Link
              href="/select"
              prefetch
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/10 md:hidden"
            >
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{lang === "vi" ? "Token" : "Accounts"}</span>
            </Link>

            <LanguageToggle />

            <Link
              href="/"
              prefetch
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3 text-xs font-medium text-white transition-colors hover:bg-white/10"
            >
              <span className="hidden sm:inline">
                {lang === "vi" ? "Trang chủ" : "Home"}
              </span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>

            <button
              type="button"
              onClick={handleSignOut}
              aria-label={lang === "vi" ? "Đăng xuất" : "Sign Out"}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-2.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/10 md:hidden"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-5">
          <AnimatePresence mode="wait">
            <m.div
              key={activeTab}
              initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -10, filter: "blur(4px)" }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              {activeTab === "overview" && (
                <OverviewPanel
                  workspaceKey={workspaceKey}
                  data={dashboardData}
                  displayName={activeDisplayName}
                  username={activeUsername}
                  avatarUrl={activeAvatarUrl}
                  bannerUrl={activeBannerUrl}
                  bannerColor={activeBannerColor}
                  discordId={activeDiscordId}
                  mode={isGroupActive ? "group" : "personal"}
                  groupTokenCount={activeGroup?.tokenCount}
                  planName={planName}
                  isPaidPlan={isPaidPlan}
                  usedSlots={usedSlots}
                  quotaSlots={quotaSlots}
                  lang={lang}
                  onNavigate={(tab) => setActiveTab(tab)}
                  onNavigateStudioSubTab={handleOpenStudioSubTab}
                />
              )}

              {activeTab === "studio" && (
                <PresenceStudioPanel
                  workspaceKey={workspaceKey}
                  data={dashboardData}
                  displayName={activeDisplayName}
                  username={activeUsername}
                  avatarUrl={activeAvatarUrl}
                  bannerUrl={activeBannerUrl}
                  bannerColor={activeBannerColor}
                  planBadge={planName}
                  discordId={activeDiscordId}
                  slotsText={`${usedSlots}/${quotaSlots}`}
                  subTab={studioSubTab}
                  onSubTabChange={setStudioSubTab}
                  lang={lang}
                />
              )}

              {activeTab === "templates" && (
                <TemplatesPanel
                  workspaceKey={workspaceKey}
                  data={dashboardData}
                  lang={lang}
                  onAppliedToStudio={() => handleOpenStudioSubTab("rpc")}
                />
              )}

              {activeTab === "assets" && (
                <AssetsPanel
                  workspaceKey={workspaceKey}
                  data={dashboardData}
                  lang={lang}
                />
              )}
            </m.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Ctrl+K Raycast-style Command Palette */}
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        workspaceKey={workspaceKey}
        presenceEnabled={dashboardData.presence.enabled}
        discordStatus={dashboardData.presence.discordStatus}
        lang={lang}
        onSelectTab={(tab) => setActiveTab(tab)}
        onSelectStudioSubTab={handleOpenStudioSubTab}
        onTogglePresence={() => togglePresenceEnabled(workspaceKey)}
        onNavigateHref={(href) => router.push(href)}
      />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-xs text-zinc-400">
          Loading dashboard...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
