
import { useState, useSyncExternalStore } from "react";
import Link from "@/astra/next/link";
import { usePathname } from "@/astra/next/navigation";
import { AnimatePresence, m } from "framer-motion";
import { Menu, X } from "lucide-react";
import { BrandMark } from "@/astra/components/ui/BrandMark";
import { DiscordIcon } from "@/astra/components/ui/DiscordIcon";
import { LanguageToggle } from "@/astra/components/ui/LanguageToggle";
import { useAuthSession } from "@/astra/lib/auth-client";
import { useLanguage } from "@/astra/lib/i18n";
import { cn } from "@/astra/lib/cn";

function subscribeScroll(callback: () => void) {
  window.addEventListener("scroll", callback, { passive: true });
  return () => window.removeEventListener("scroll", callback);
}

function getScrolledSnapshot(): boolean {
  return window.scrollY > 24;
}

export function Navbar() {
  const pathname = usePathname();
  const { lang } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pillStyle, setPillStyle] = useState<{
    left: number;
    width: number;
    visible: boolean;
  }>({ left: 0, width: 0, visible: false });

  const scrolled = useSyncExternalStore(
    subscribeScroll,
    getScrolledSnapshot,
    () => false
  );
  const session = useAuthSession();
  const isAuthenticated = Boolean(session);

  const navLinks =
    lang === "vi"
      ? [
          { label: "Tính năng", href: "/#features" },
          { label: "So sánh", href: "/#compare" },
          { label: "Cách hoạt động", href: "/#how-it-works" },
          { label: "Bảng giá", href: "/pricing" },
          { label: "FAQ", href: "/#faq" },
        ]
      : [
          { label: "Features", href: "/#features" },
          { label: "Compare", href: "/#compare" },
          { label: "How It Works", href: "/#how-it-works" },
          { label: "Pricing", href: "/pricing" },
          { label: "FAQ", href: "/#faq" },
        ];

  const ctaLabel = isAuthenticated
    ? lang === "vi"
      ? "Mở Workspace"
      : "Open Workspace"
    : lang === "vi"
      ? "Đăng nhập Discord"
      : "Login with Discord";

  const handleItemEnter = (target: HTMLElement) => {
    setPillStyle({
      left: target.offsetLeft,
      width: target.offsetWidth,
      visible: true,
    });
  };

  const handleNavLeave = () => {
    setPillStyle((prev) => ({ ...prev, visible: false }));
  };

  return (
    <m.header
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="sticky top-3 z-40 px-4 sm:px-6"
    >
      <nav
        aria-label="Primary Navigation"
        className={cn(
          "mx-auto flex items-center justify-between rounded-full border px-3 py-2 backdrop-blur-xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          scrolled
            ? "max-w-4xl border-white/25 bg-[#09090b]/90 shadow-[0_16px_50px_rgba(0,0,0,0.78)]"
            : "max-w-5xl border-white/15 bg-[#09090b]/75 shadow-[0_12px_40px_rgba(0,0,0,0.55)]"
        )}
      >
        <Link
          href="/"
          prefetch
          className="inline-flex items-center gap-2.5 rounded-full py-0.5 pl-1 pr-2 text-sm font-semibold tracking-tight text-white transition-transform duration-200 hover:scale-[1.02]"
        >
          <BrandMark className="rounded-full" />
          <span className="text-base font-semibold tracking-tight">
            dichvudiscord.xyz
          </span>
        </Link>

        {/* Desktop Nav Links with Gliding Hover Pill */}
        <ul
          className="relative hidden items-center gap-1 lg:flex"
          onMouseLeave={handleNavLeave}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 rounded-full bg-white/12 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              transform: `translateX(${pillStyle.left}px)`,
              width: `${pillStyle.width}px`,
              opacity: pillStyle.visible ? 1 : 0,
            }}
          />
          {navLinks.map((item) => {
            const isActivePage =
              item.href === "/pricing" && pathname === "/pricing";
            return (
              <li
                key={item.href}
                onMouseEnter={(e) => handleItemEnter(e.currentTarget)}
              >
                <Link
                  href={item.href}
                  prefetch
                  onFocus={(e) => {
                    const li = e.currentTarget.parentElement;
                    if (li) handleItemEnter(li);
                  }}
                  onBlur={handleNavLeave}
                  className={cn(
                    "relative z-10 block rounded-full px-3.5 py-1.5 text-sm transition-colors duration-200",
                    isActivePage
                      ? "bg-white/15 font-medium text-white"
                      : "text-zinc-400 hover:text-white"
                  )}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>

        {/* Language Toggle beside Login with Discord */}
        <div className="hidden items-center gap-2.5 lg:flex">
          <LanguageToggle />
          <Link
            href={isAuthenticated ? "/select" : "/login"}
            prefetch
            className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#050505] shadow-[0_0_20px_rgba(255,255,255,0.14)] transition-all duration-200 hover:scale-[1.03] hover:bg-zinc-200 active:scale-[0.98]"
          >
            {!isAuthenticated && <DiscordIcon className="h-4 w-4" />}
            <span>{ctaLabel}</span>
          </Link>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <LanguageToggle />
          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.05] text-white transition-all duration-200 hover:bg-white/15 active:scale-95"
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {mobileOpen && (
          <m.div
            id="mobile-nav"
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto mt-2 max-w-5xl rounded-2xl border border-white/15 bg-[#09090b]/95 p-3 shadow-[0_20px_60px_rgba(0,0,0,0.85)] backdrop-blur-xl lg:hidden"
          >
            <ul className="flex flex-col gap-1">
              {navLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    prefetch
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "block rounded-xl px-3.5 py-2.5 text-sm transition-colors hover:bg-white/10 hover:text-white",
                      pathname === item.href
                        ? "bg-white/10 font-medium text-white"
                        : "text-zinc-300"
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-2.5 border-t border-white/10 pt-2.5">
              <Link
                href={isAuthenticated ? "/select" : "/login"}
                prefetch
                onClick={() => setMobileOpen(false)}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-[#050505] transition-colors hover:bg-zinc-200"
              >
                {!isAuthenticated && <DiscordIcon className="h-4 w-4" />}
                <span>{ctaLabel}</span>
              </Link>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </m.header>
  );
}
