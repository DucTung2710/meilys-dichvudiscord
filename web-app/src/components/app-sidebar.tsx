import * as React from "react"
import { useTranslation } from "react-i18next"
import { useLocation } from "react-router-dom"

import { NavMain, type NavGroup } from "@/components/nav-main"
import { NavSecondary } from "@/components/nav-secondary"
import { NavUser } from "@/components/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import {
  AwardIcon,
  Code2Icon,
  CreditCardIcon,
  LayoutDashboardIcon,
  FormInput,
  ImagePlus,
  LogOutIcon,
  MessageSquareIcon,
  ShieldCheckIcon,
  SparklesIcon,
  TvIcon,
  UsersIcon,
  Volume2Icon,
} from "lucide-react"

import { AutoQuestIcon } from "@/components/icons"
import { useAuth } from "@/lib/auth/context"
import { scopeBase, useScopeOptional } from "@/lib/scope/scope-context"

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { t } = useTranslation()
  const { isAdmin } = useAuth()
  const scope = useScopeOptional()
  const location = useLocation()
  const base = scope ? scopeBase(scope) : null
  const isGroup = scope?.kind === "group"
  const isAdminPage = location.pathname === "/admin"

  // The admin panel has no account/group scope; instead of an empty nav we
  // surface its own tab sections (kept in sync with the ?tab= param).
  const adminNavGroups: NavGroup[] = React.useMemo(
    () => [
      {
        label: t("sidebar.groups.admin"),
        items: [
          { title: t("sidebar.items.adminUsers"), url: "/admin", icon: <UsersIcon /> },
          { title: "Cấp gói, Đơn & Gift", url: "/admin?tab=keys", icon: <SparklesIcon /> },
        ],
      },
    ],
    [t],
  )

  // Scope-less pages other than /admin render only the secondary nav.
  const scopeNavGroups: NavGroup[] = React.useMemo(
    () =>
      base === null
        ? []
        : [
            {
              label: "Hoạt động Cloud",
              items: [
                { title: t("sidebar.items.overview"), url: `${base}/overview`, icon: <LayoutDashboardIcon /> },
                { title: t("sidebar.items.richPresence"), url: `${base}/presence/rich-presence`, icon: <SparklesIcon /> },
                { title: t("sidebar.items.templates"), url: `${base}/presence/templates`, icon: <FormInput /> },
                { title: t("sidebar.items.assets"), url: `${base}/assets`, icon: <ImagePlus /> },
                { title: t("sidebar.items.voiceCamping"), url: `${base}/voice/voice-camping`, icon: <Volume2Icon /> },
                {
                  title: t("sidebar.items.autoQuest"),
                  url: `${base}/miscellaneous/auto-quest`,
                  icon: <AutoQuestIcon />,
                  soon: isGroup,
                },
              ],
            },
            {
              label: "Meilys Suite",
              items: [
                { title: "Badges", url: `${base}/superutils/badges`, icon: <AwardIcon /> },
                { title: "Video Stream", url: `${base}/superutils/stream`, icon: <TvIcon /> },
                { title: "Auto Chat & Reply", url: `${base}/superutils/chat`, icon: <MessageSquareIcon /> },
                { title: "Placeholder API", url: `${base}/superutils/api`, icon: <Code2Icon /> },
                { title: "Gói", url: "/pricing", icon: <CreditCardIcon /> },
                { title: "Ví & Nạp tiền", url: "/wallet", icon: <CreditCardIcon /> },
              ],
            },
          ],
    [t, base, isGroup],
  )

  const navGroups = isAdminPage ? adminNavGroups : scopeNavGroups

  const secondaryItems = React.useMemo(() => {
    // On the admin panel the "hacker 666" link points at where you already are;
    // swap it for an explicit Exit-admin back to the account picker.
    if (isAdminPage) {
      return [
        { title: t("sidebar.items.exitAdmin"), url: "/select", icon: <LogOutIcon /> },
      ]
    }
    const list = [
      { title: t("sidebar.items.manageAccount"), url: "/select", icon: <UsersIcon /> },
    ]
    if (isAdmin) {
      list.push({ title: t("sidebar.items.adminPanel"), url: "/admin", icon: <ShieldCheckIcon /> })
    }
    return list
  }, [isAdmin, isAdminPage, t])

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="group/brand data-[slot=sidebar-menu-button]:p-1.5!"
            >
              <a href="/" className="gap-3">
                <span className="relative inline-flex size-8 items-center justify-center">
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-white/15 blur-md opacity-0 transition-opacity duration-300 group-hover/brand:opacity-100 group-hover/brand:animate-pulse [animation-duration:2.4s]"
                  />
                  <img
                    src="/meilys-avatar.jpg"
                    alt="Meilys"
                    className="relative size-8 rounded-full object-cover ring-1 ring-white/15 group-hover/brand:animate-spin group-hover/brand:[animation-duration:3s]"
                  />
                </span>
                <span className="font-mono text-lg font-bold tracking-tight">Meilys</span>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent data-tour="sidebar-nav">
        <NavMain groups={navGroups} />
        <NavSecondary items={secondaryItems} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
        <div
          className="px-0 pb-0 text-center text-[10px] text-muted-foreground/70"
          style={{ fontFamily: 'Consolas, ui-monospace, SFMono-Regular, Menlo, monospace' }}
        >
          superutils @ version {__COMMIT_SHA__}
        </div>
      </SidebarFooter>
    </Sidebar>
  )
}
