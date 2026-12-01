import * as React from "react"
import { NavLink, useLocation } from "react-router-dom"

import {
    SidebarGroup,
    SidebarGroupContent,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    useSidebar,
} from "@/components/ui/sidebar"

export function NavSecondary({
    items,
    ...props
}: {
    items: {
        title: string
        url: string
        icon: React.ReactNode
    }[]
} & React.ComponentPropsWithoutRef<typeof SidebarGroup>) {
    const location = useLocation()
    const { isMobile, setOpenMobile } = useSidebar()
    const closeOnMobile = () => {
        if (isMobile) setOpenMobile(false)
    }
    return (
        <SidebarGroup {...props}>
            <SidebarGroupContent>
                <SidebarMenu>
                    {items.map((item) => {
                        const isInternal = item.url.startsWith("/")
                        return (
                            <SidebarMenuItem key={item.title}>
                                <SidebarMenuButton asChild>
                                    {isInternal ? (
                                        <NavLink
                                            to={item.url}
                                            onClick={closeOnMobile}
                                            className={
                                                "h-10 gap-3 rounded-xl px-3 text-sm [&>svg]:size-4 " +
                                                (location.pathname == item.url
                                                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                                                    : "")
                                            }
                                        >
                                            {item.icon}
                                            <span>{item.title}</span>
                                        </NavLink>
                                    ) : (
                                        <a href={item.url} onClick={closeOnMobile}>
                                            {item.icon}
                                            <span>{item.title}</span>
                                        </a>
                                    )}
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                        )
                    })}
                </SidebarMenu>
            </SidebarGroupContent>
        </SidebarGroup>
    )
}
