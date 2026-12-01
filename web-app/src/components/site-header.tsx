import { Link } from "react-router-dom"
import { Search, ShieldCheck } from "lucide-react"

import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { LanguageSwitcher } from "@/components/language-switcher"
import { TourButton } from "@/components/onboarding/tour-button"
import { openCommandPalette } from "@/components/command-palette"
import { useAuth } from "@/lib/auth/context"

type SiteHeaderProps = {
  title?: string
}

export function SiteHeader({ title = "Overview" }: SiteHeaderProps) {
  const { isAdmin } = useAuth()
  return (
    <header className="sticky top-0 z-30 flex h-(--header-height) shrink-0 items-center gap-2 border-b bg-background/80 backdrop-blur transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height) lg:relative lg:bg-transparent lg:backdrop-blur-none">
      <div className="flex w-full items-center justify-between px-4 lg:px-6">
        <div className="flex items-center gap-1 lg:gap-2">
          <SidebarTrigger className="-ml-1" />
          <Separator
            orientation="vertical"
            className="mx-2 data-[orientation=vertical]:h-4"
          />
          <h1 className="text-base font-medium">{title}</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openCommandPalette}
            className="inline-flex h-8 items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 text-xs text-zinc-400 transition-colors hover:border-[#e4d4b7]/35 hover:text-white"
            title="Mở bảng lệnh nhanh (Ctrl+K)"
          >
            <Search className="size-3.5" />
            <span className="hidden md:inline">Tìm nhanh…</span>
            <kbd className="rounded bg-white/[0.08] px-1.5 py-0.5 font-mono text-[10px] text-[#e4d4b7]">
              Ctrl K
            </kbd>
          </button>
          <span className="hidden items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 font-mono text-[11px] text-emerald-300 sm:inline-flex">
            <span className="size-1.5 rounded-full bg-emerald-400" />
            Cloud Ready
          </span>
          {isAdmin && (
            <Link
              to="/admin"
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3 text-xs font-medium text-zinc-200 transition-colors hover:border-[#e4d4b7]/40 hover:text-white"
            >
              <ShieldCheck className="size-3.5 text-[#e4d4b7]" />
              <span className="hidden sm:inline">Admin</span>
            </Link>
          )}
          <TourButton />
          <LanguageSwitcher />
        </div>
      </div>
    </header>
  )
}