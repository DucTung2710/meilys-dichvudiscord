
import Link from "@/astra/next/link";
import { BrandMark } from "@/astra/components/ui/BrandMark";
import { useLanguage } from "@/astra/lib/i18n";

export function Footer() {
  const { lang } = useLanguage();

  return (
    <footer className="border-t border-white/10 bg-[#050507]/80 py-8 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
        <Link
          href="/"
          prefetch
          className="inline-flex items-center gap-2 text-sm font-semibold text-white"
        >
          <BrandMark className="h-6 w-6 rounded-full" />
          <span>dichvudiscord.xyz</span>
        </Link>

        <nav
          aria-label="Footer Navigation"
          className="flex flex-wrap items-center gap-6 text-xs text-zinc-400"
        >
          <Link href="/#features" className="transition-colors hover:text-white">
            {lang === "vi" ? "Tính năng" : "Features"}
          </Link>
          <Link href="/#compare" className="transition-colors hover:text-white">
            {lang === "vi" ? "So sánh" : "Compare"}
          </Link>
          <Link
            href="/pricing"
            prefetch
            className="transition-colors hover:text-white"
          >
            {lang === "vi" ? "Bảng giá" : "Pricing"}
          </Link>
          <Link
            href="/login"
            prefetch
            className="transition-colors hover:text-white"
          >
            {lang === "vi" ? "Đăng nhập" : "Login"}
          </Link>
        </nav>

        <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs text-zinc-300">
          <span
            className="h-2 w-2 animate-pulse rounded-full bg-[#23a55a]"
            aria-hidden="true"
          />
          <span>
            {lang === "vi" ? "Mọi hệ thống ổn định" : "All systems operational"}
          </span>
        </div>
      </div>
    </footer>
  );
}
