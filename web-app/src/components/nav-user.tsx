import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  //DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import {
  EllipsisVerticalIcon,
  //CircleUserRoundIcon,
  //CreditCardIcon,
  //BellIcon,
  LogOutIcon,
  SettingsIcon,
} from "lucide-react"
import * as React from "react"
import { Link } from "react-router-dom"
import { useTranslation } from "react-i18next"

import { useAuth } from "@/lib/auth/context"
import { avatarSrcPair } from "@/lib/discord-avatar"
import type { DiscordProfile } from "@/lib/api/auth"
import { LanguageSwitcher } from "@/components/language-switcher"
import { SettingsDialog } from "@/components/settings/settings-dialog"
import { SleepingBadge } from "@/components/sleeping-badge"
import { useTabVisible } from "@/hooks/use-tab-visible"
import { PAUSE_REQUESTS_WHEN_HIDDEN } from "@/lib/api/client"

function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "?"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function discordAvatar(profile: DiscordProfile | null, fallbackHash: string | null, discordId: string | undefined) {
  const id = profile?.id ?? discordId
  if (!id) return undefined
  return avatarSrcPair(id, profile?.avatar ?? fallbackHash, undefined, 128)
}

export function NavUser() {
  const { t } = useTranslation()
  const { isMobile } = useSidebar()
  const { user, discordProfile, logout } = useAuth()
  const [settingsOpen, setSettingsOpen] = React.useState(false)
  const tabVisible = useTabVisible()

  if (!user) return null

  const displayName = discordProfile?.global_name ?? discordProfile?.username ?? user.username
  const userHandle = discordProfile?.username ?? user.username
  const avatar = discordAvatar(discordProfile, user.avatar, user.discord_id)
  const fallback = initialsOf(displayName)

  
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              <span className="relative">
                <Avatar className="h-8 w-8 rounded-lg">
                  <AvatarImage {...avatar} alt={displayName} />
                  <AvatarFallback className="rounded-lg">{fallback}</AvatarFallback>
                </Avatar>
                {PAUSE_REQUESTS_WHEN_HIDDEN && !tabVisible && <SleepingBadge />}
              </span>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="flex items-baseline gap-1.5 min-w-0">
                  <span className="truncate font-medium">{displayName}</span>
                  <span className="shrink-0 text-muted-foreground">·</span>
                  <span className="shrink-0 font-mono text-xs text-muted-foreground">#{user.id}</span>
                </span>
                <span className="truncate text-xs text-muted-foreground">@{userHandle}</span>
              </div>
              <EllipsisVerticalIcon className="ml-auto size-4" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuLabel className="p-0 font-normal">
              <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                <Avatar className="h-8 w-8 rounded-lg">
                  <AvatarImage {...avatar} alt={displayName} />
                  <AvatarFallback className="rounded-lg">{fallback}</AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">{displayName}</span>
                  <span className="truncate text-xs text-muted-foreground">@{userHandle}</span>
                </div>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <div className="mx-1 my-1.5 flex items-center justify-between rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-2">
              <div className="leading-tight">
                <div className="text-[10px] text-zinc-400">Số dư ví</div>
                <div className="font-mono text-xs font-semibold text-[#e4d4b7]">145.000đ</div>
              </div>
              <Link
                to="/pricing"
                className="rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold text-black transition-colors hover:bg-zinc-200"
              >
                Nạp tiền
              </Link>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => setSettingsOpen(true)}>
              <SettingsIcon />
              {t("settings.title")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <div className="flex items-center justify-between px-2.5 py-1.5 select-none text-xs">
              <span className="text-muted-foreground uppercase tracking-wider text-[10px]">
                {t("landing.nav.language", { defaultValue: "Language" })}
              </span>
              <LanguageSwitcher className="scale-90 origin-right" />
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => { void logout() }}>
              <LogOutIcon />
              {t("sidebar.user.logout")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
    </SidebarMenu>
  )
}
