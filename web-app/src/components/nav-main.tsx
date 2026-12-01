import * as React from "react"
import { NavLink, useLocation } from "react-router-dom"

import {
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    useSidebar,
} from "@/components/ui/sidebar"

export type NavItem = {
    title: string
    url: string
    icon?: React.ReactNode
    /** Renders the item as a muted, non-navigating row with a "soon" badge. */
    soon?: boolean
}

export type NavGroup = {
    label?: string
    items: NavItem[]
}

/** Stable, obfuscation-proof anchor slug for a nav item, derived from the last
 *  path segment of its url (query stripped) — e.g. `/account/1/voice/voice-camping`
 *  → `nav-voice-camping`. Used by the onboarding tour to target links. */
function navTourId(url: string): string {
    const path = url.split("?")[0].replace(/\/+$/, "")
    const seg = path.slice(path.lastIndexOf("/") + 1)
    return `nav-${seg || "root"}`
}

export function NavMain({ groups }: { groups: NavGroup[] }) {
    const location = useLocation()
    const { isMobile, setOpenMobile } = useSidebar()
    const closeOnMobile = () => {
        if (isMobile) setOpenMobile(false)
    }
    return (
        <>
            {groups.map((group, gi) => {
                // Whether a query-carrying sibling (e.g. /admin?tab=templates)
                // exactly matches the current URL. If so, a bare-path item in the
                // same group (/admin) must NOT also highlight — its pathname
                // matches every sub-tab, so it would otherwise stay stuck active.
                const queriedSiblingActive = group.items.some(
                    (it) =>
                        it.url.includes("?") &&
                        it.url === location.pathname + location.search,
                )
                return (
                <SidebarGroup key={group.label ?? `g-${gi}`}>
                    {group.label && (
                        <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
                    )}
                    <SidebarGroupContent className="flex flex-col gap-2">
                        <SidebarMenu className="gap-1.5">
                            {group.items.map((item) =>
                                item.soon ? (
                                    <SidebarMenuItem key={item.title}>
                                        <SidebarMenuButton
                                            tooltip={item.title}
                                            disabled
                                            className="h-11 cursor-not-allowed gap-3 rounded-xl px-3.5 text-[15px] opacity-50 [&>svg]:size-5"
                                        >
                                            {item.icon}
                                            <span>{item.title}</span>
                                            <span className="ml-auto rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                                                soon
                                            </span>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                ) : (
                                    <SidebarMenuItem key={item.title}>
                                        <SidebarMenuButton
                                            asChild
                                            tooltip={item.title}
                                        >
                                            <NavLink
                                                to={item.url}
                                                data-tour={navTourId(item.url)}
                                                onClick={closeOnMobile}
                                                className={
                                                    "h-11 gap-3 px-3.5 text-[15px] [&>svg]:size-5 " +
                                                    ((
                                                        // Items whose url carries a query
                                                        // (e.g. /admin?tab=…) share a pathname,
                                                        // so match the full path+search.
                                                        item.url.includes("?")
                                                            ? location.pathname + location.search === item.url
                                                            : location.pathname === item.url &&
                                                              !queriedSiblingActive
                                                    )
                                                        ? "rounded-xl border border-white/10 bg-white/[0.08] font-semibold text-white shadow-sm"
                                                        : "rounded-xl font-medium text-neutral-400 transition-colors hover:bg-white/[0.04] hover:text-white")
                                                }
                                            >
                                                {item.icon}
                                                <span>{item.title}</span>
                                            </NavLink>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                ),
                            )}
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>
                )
            })}
        </>
    )
}
