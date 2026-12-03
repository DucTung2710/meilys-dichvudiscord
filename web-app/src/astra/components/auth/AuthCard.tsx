
import { useEffect, useState } from "react";
import Image from "@/astra/next/image";
import Link from "@/astra/next/link";
import { useSearchParams } from "@/astra/next/navigation";
import { m } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Layers,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { BrandMark } from "@/astra/components/ui/BrandMark";
import { DiscordIcon } from "@/astra/components/ui/DiscordIcon";
import { LanguageToggle } from "@/astra/components/ui/LanguageToggle";
import { useAuthSession } from "@/astra/lib/auth-client";
import { loginUrl } from "@/astra/lib/meilys";
import { useLanguage } from "@/astra/lib/i18n";

const ERROR_MESSAGES: Record<string, { vi: string; en: string }> = {
  oauth_cancelled: {
    vi: "Bạn đã hủy ủy quyền đăng nhập Discord.",
    en: "Discord sign-in was cancelled.",
  },
  invalid_state: {
    vi: "Phiên xác thực OAuth không hợp lệ hoặc đã hết hạn. Vui lòng thử lại.",
    en: "OAuth verification state expired or invalid. Please try again.",
  },
  missing_oauth_config: {
    vi: "Chưa cấu hình biến môi trường Discord OAuth2 trên server.",
    en: "Discord OAuth2 credentials are not configured on the server.",
  },
  token_exchange_failed: {
    vi: "Không thể đổi mã xác thực từ Discord (kiểm tra Redirect URI).",
    en: "Could not exchange Discord authorization code. Check Redirect URI.",
  },
  user_fetch_failed: {
    vi: "Không thể lấy thông tin tài khoản từ Discord.",
    en: "Failed to fetch profile information from Discord.",
  },
  oauth_failed: {
    vi: "Đăng nhập Discord thất bại. Vui lòng thử lại.",
    en: "Discord login failed. Please try again.",
  },
};

function formatElapsed(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function AuthCard() {
  const searchParams = useSearchParams();
  const session = useAuthSession();
  const { lang } = useLanguage();
  const [elapsedSec, setElapsedSec] = useState(3078);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const planId = searchParams.get("plan");
  const monthsParam = searchParams.get("months");
  const errorKey = searchParams.get("error");
  const errorMessage = errorKey
    ? (ERROR_MESSAGES[errorKey]?.[lang] ?? ERROR_MESSAGES.oauth_failed[lang])
    : null;

  // A chosen plan goes to the pricing checkout after sign-in; otherwise to the token picker.
  const selectHref = planId
    ? `/pricing?checkout=${encodeURIComponent(planId)}`
    : "/select";

  const discordAuthHref = loginUrl(selectHref);

  const highlights =
    lang === "vi"
      ? [
          { label: "Cloud 24/7", Icon: Clock },
          { label: "Lẻ & Nhóm", Icon: Layers },
          { label: "Realtime Sync", Icon: Zap },
        ]
      : [
          { label: "Cloud 24/7", Icon: Clock },
          { label: "Solo & Group", Icon: Layers },
          { label: "Realtime Sync", Icon: Zap },
        ];

  return (
    <div className="flex min-h-screen flex-col px-4 py-6 sm:px-6">
      {/* Top Bar */}
      <m.header
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto flex w-full max-w-5xl items-center justify-between"
      >
        <div className="flex items-center gap-3.5">
          <Link
            href="/"
            prefetch
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-white/35 hover:bg-white/10 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{lang === "vi" ? "Về trang chủ" : "Back to Home"}</span>
          </Link>

          <Link
            href="/"
            prefetch
            className="inline-flex items-center gap-2 text-sm font-semibold text-white"
          >
            <BrandMark className="h-7 w-7 rounded-full" />
            <span>dichvudiscord.xyz</span>
          </Link>
        </div>

        <LanguageToggle />
      </m.header>

      {/* Split Cosmic Noir Showcase */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center py-10">
        <div className="grid w-full grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left Column: Brand + Mini Live Discord Preview + Highlights */}
          <m.div
            initial={{ opacity: 0, x: -22, filter: "blur(6px)" }}
            animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col items-start lg:col-span-6"
          >
            <div className="flex items-center gap-4">
              <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
                <m.div
                  aria-hidden="true"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 16, repeat: Infinity, ease: "linear" }}
                  className="absolute inset-0 rounded-full border border-dashed border-white/25"
                >
                  <span className="absolute left-1/2 top-0 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.9)]" />
                </m.div>
                <BrandMark className="h-10 w-10 rounded-full shadow-[0_0_24px_rgba(255,255,255,0.18)]" />
              </div>

              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-zinc-300">
                  <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                  <span>dichvudiscord.xyz Studio</span>
                </span>
                <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  {lang === "vi"
                    ? "Không gian Discord RPC riêng của bạn"
                    : "Your Discord Rich Presence Studio"}
                </h1>
              </div>
            </div>

            <p className="mt-3 max-w-md text-xs leading-relaxed text-zinc-400 sm:text-sm">
              {lang === "vi"
                ? "Đăng nhập nhanh qua Discord OAuth2 chính chủ để quản lý toàn bộ tài khoản lẻ, workspace nhóm và tùy biến trạng thái 24/7."
                : "Sign in with official Discord OAuth2 to manage solo slots, team workspaces, and 24/7 custom Rich Presence."}
            </p>

            {/* Compact Mini Discord Profile Live Preview */}
            <m.div
              whileHover={{ y: -3 }}
              transition={{ type: "spring", stiffness: 280, damping: 24 }}
              className="mt-6 w-full max-w-md overflow-hidden rounded-2xl border border-white/15 bg-[#111214]/95 shadow-[0_24px_70px_rgba(0,0,0,0.75)] backdrop-blur-xl"
            >
              {/* Mini Banner */}
              <div className="relative h-16 overflow-hidden bg-gradient-to-r from-[#17181d] via-[#22242c] to-[#111215]">
                <div
                  aria-hidden="true"
                  className="absolute inset-0 opacity-35"
                  style={{
                    backgroundImage:
                      "radial-gradient(circle at 22% 40%, rgba(255,255,255,0.22), transparent 55%)",
                  }}
                />
                <span className="absolute right-3 top-2.5 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/70 px-2.5 py-0.5 font-mono text-[10px] text-zinc-200 backdrop-blur-md">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                  <span>LIVE RPC</span>
                </span>
              </div>

              <div className="px-4 pb-4">
                <div className="-mt-7 flex items-end justify-between">
                  <div className="relative h-14 w-14 rounded-full border-4 border-[#111214] bg-zinc-900">
                    <Image
                      src="/astra/pin-4.jpg"
                      alt="Meilys Preview Avatar"
                      width={56}
                      height={56}
                      className="h-full w-full rounded-full object-cover"
                    />
                    <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-[3px] border-[#111214] bg-[#23a55a]" />
                  </div>
                  <span className="mb-1 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                    PRO
                  </span>
                </div>

                <div className="mt-2">
                  <p className="text-sm font-bold text-white">dichvudiscord.xyz</p>
                  <p className="font-mono text-[11px] text-zinc-400">
                    @dichvudiscord.xyz
                  </p>
                </div>

                {/* Activity Mini Card */}
                <div className="mt-3 flex items-center gap-3 rounded-xl border border-white/10 bg-[#1a1b1f] p-3">
                  <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-white/15 bg-black">
                    <Image
                      src="/astra/astra-avatar.png"
                      alt="Meilys Studio Artwork"
                      width={48}
                      height={48}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                      {lang === "vi" ? "ĐANG CHƠI" : "PLAYING A GAME"}
                    </p>
                    <p className="truncate text-xs font-semibold text-white">
                      Meilys Presence Studio
                    </p>
                    <p className="truncate font-mono text-[11px] text-emerald-400 tabular-nums">
                      {formatElapsed(elapsedSec)} elapsed
                    </p>
                  </div>
                </div>
              </div>
            </m.div>

            {/* 3 Highlight Pills */}
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {highlights.map(({ label, Icon }) => (
                <span
                  key={label}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-black/60 px-3 py-1.5 text-xs text-zinc-300 backdrop-blur-sm"
                >
                  <Icon className="h-3.5 w-3.5 text-white" aria-hidden="true" />
                  <span>{label}</span>
                </span>
              ))}
            </div>
          </m.div>

          {/* Right Column: High-Contrast Obsidian Glass OAuth Card */}
          <m.div
            initial={{ opacity: 0, x: 22, scale: 0.97, filter: "blur(6px)" }}
            animate={{ opacity: 1, x: 0, scale: 1, filter: "blur(0px)" }}
            transition={{
              duration: 0.52,
              delay: 0.08,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="lg:col-span-6"
          >
            <div className="mono-card relative mx-auto w-full max-w-md overflow-hidden rounded-[28px] border-white/20 bg-[#08090d]/95 p-8 shadow-[0_28px_90px_rgba(0,0,0,0.85)] sm:p-9 lg:mr-0">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/80 to-transparent"
              />

              <div className="flex flex-col items-center text-center">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-zinc-300">
                  <ShieldCheck className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                  <span>Discord OAuth2</span>
                </span>

                <h2 className="mt-4 text-2xl font-bold tracking-tight text-white">
                  {lang === "vi" ? "Đăng nhập tài khoản" : "Sign In to Workspace"}
                </h2>
                <p className="mt-2 max-w-xs text-xs leading-relaxed text-zinc-400 sm:text-sm">
                  {lang === "vi"
                    ? "Xác thực một chạm bằng Discord để mở khóa bảng điều khiển Rich Presence."
                    : "One-click Discord authentication to unlock your Rich Presence control panel."}
                </p>
              </div>

              {planId && (
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.05] px-4 py-2 text-center text-xs text-zinc-300">
                  <span>
                    {lang === "vi" ? "Gói đã chọn: " : "Selected plan: "}
                    <strong className="uppercase text-white">{planId}</strong>
                  </span>
                  {monthsParam && (
                    <span className="rounded-full border border-white/15 bg-black/50 px-2 py-0.5 font-mono text-[10px] text-white">
                      {monthsParam} {lang === "vi" ? "tháng" : "mo"}
                    </span>
                  )}
                </div>
              )}

              {errorMessage && (
                <p
                  role="alert"
                  className="mt-5 rounded-2xl border border-red-500/35 bg-red-500/10 px-4 py-2.5 text-center text-xs text-red-200"
                >
                  {errorMessage}
                </p>
              )}

              {session && (
                <div className="mt-6 rounded-2xl border border-white/20 bg-white/[0.05] p-4">
                  <div className="flex items-center gap-3">
                    <div className="relative h-10 w-10 shrink-0 rounded-full border border-white/20 bg-zinc-900">
                      <Image
                        src={session.avatarUrl}
                        alt={session.globalName || session.username}
                        width={40}
                        height={40}
                        unoptimized={session.avatarUrl.includes(".gif")}
                        className="h-full w-full rounded-full object-cover"
                      />
                      <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-[#08090d] bg-emerald-400" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-white">
                        {session.globalName || session.username}
                      </p>
                      <p className="truncate font-mono text-xs text-zinc-400">
                        @{session.username}
                      </p>
                    </div>
                    <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                      {lang === "vi" ? "Đang online" : "Active"}
                    </span>
                  </div>

                  <Link
                    href={selectHref}
                    prefetch
                    className="mt-3.5 inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white hover:text-[#050505]"
                  >
                    <span>
                      {lang === "vi"
                        ? "Tiếp tục vào /select"
                        : "Continue to /select"}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              )}

              <div className="mt-7">
                <m.a
                  href={discordAuthHref}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="group relative inline-flex w-full items-center justify-center gap-2.5 overflow-hidden rounded-full bg-white px-5 py-3.5 text-sm font-semibold text-[#050505] shadow-[0_0_28px_rgba(255,255,255,0.22)] transition-colors hover:bg-zinc-200"
                >
                  <span
                    aria-hidden="true"
                    className="animate-btn-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-black/15 to-transparent opacity-0 group-hover:opacity-100"
                  />
                  <DiscordIcon className="relative z-10 h-5 w-5" />
                  <span className="relative z-10">
                    {session
                      ? lang === "vi"
                        ? "Đổi tài khoản Discord"
                        : "Switch Discord Account"
                      : lang === "vi"
                        ? "Đăng nhập với Discord"
                        : "Continue with Discord"}
                  </span>
                </m.a>
              </div>

              <p className="mt-5 text-center text-[11px] leading-relaxed text-zinc-500">
                {lang === "vi"
                  ? "Kết nối qua Discord OAuth2 chính chủ · Chỉ đọc tên & avatar cơ bản."
                  : "Official Discord OAuth2 · Only reads your basic profile identity."}
              </p>
            </div>
          </m.div>
        </div>
      </main>
    </div>
  );
}
