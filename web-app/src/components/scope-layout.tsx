import * as React from "react"
import { Navigate, Outlet, useLocation, useParams } from "react-router-dom"

import { AppSidebar } from "@/components/app-sidebar"
import { ObsidianAuroraBackdrop } from "@/components/obsidian-aurora-backdrop"
import { LoadingSpinner } from "@/components/loading-spinner"
import { TourProvider } from "@/components/onboarding/tour"
import { DashboardTour } from "@/components/onboarding/dashboard-tour"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { ApiError } from "@/lib/api/client"
import { groupApi } from "@/lib/api/group"
import { useAuth } from "@/lib/auth/context"
import { ScopeProvider, type Scope } from "@/lib/scope/scope-context"

const SIDEBAR_STYLE = {
  "--sidebar-width": "calc(var(--spacing) * 72)",
  "--header-height": "calc(var(--spacing) * 12)",
} as React.CSSProperties

// A share link lands on the SHARER's scope path (`/account/{theirId}/...`),
// which the recipient doesn't own → we bounce to the picker. Carry the shared
// `?template=` id across that bounce so `/select` can forward it to the account
// the recipient actually picks; otherwise the deep link is silently lost.
function pickerRedirect(): string {
  if (typeof window === "undefined") return "/select"
  const tpl = new URLSearchParams(window.location.search).get("template")
  return tpl ? `/select?template=${encodeURIComponent(tpl)}` : "/select"
}

function ScopeShell({ scope }: { scope: Scope }) {
  const location = useLocation()
  React.useEffect(() => {
    document.body.classList.add("dashboard-theme")
    return () => document.body.classList.remove("dashboard-theme")
  }, [])

  return (
    <ScopeProvider scope={scope}>
      <TourProvider>
        <SidebarProvider style={SIDEBAR_STYLE}>
          <DashboardTour />
          <AppSidebar variant="inset" />
          <SidebarInset className="relative overflow-hidden">
            <div className="pointer-events-none absolute inset-0 z-0 opacity-55" aria-hidden="true">
              <ObsidianAuroraBackdrop contained intensity="subtle" />
            </div>
            <div
              key={location.pathname}
              className="relative z-10 flex flex-1 flex-col su-tab-enter"
            >
              <Outlet />
            </div>
          </SidebarInset>
        </SidebarProvider>
      </TourProvider>
    </ScopeProvider>
  )
}

/** Owns `/account/:id/*`. Validates the id against the user's accounts list
 *  before rendering the sidebar layout; unknown/unowned id → the picker. */
export function AccountScopeLayout() {
  const { accounts, accountsLoaded } = useAuth()
  const params = useParams<{ id: string }>()
  const id = Number(params.id)

  if (!Number.isFinite(id)) return <Navigate to={pickerRedirect()} replace />
  if (!accountsLoaded) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <LoadingSpinner size={48} />
      </div>
    )
  }
  if (!accounts.some((a) => a.id === id)) return <Navigate to={pickerRedirect()} replace />

  return <ScopeShell scope={{ kind: "account", id }} />
}

/** Owns `/group/:id/*`. Validates ownership via the overview endpoint (the
 *  backend enforces owner-of-group); 404 → the picker. */
export function GroupScopeLayout() {
  const { accessToken } = useAuth()
  const params = useParams<{ id: string }>()
  const id = Number(params.id)

  const [state, setState] = React.useState<"loading" | "ok" | "denied">("loading")

  React.useEffect(() => {
    if (!Number.isFinite(id)) {
      setState("denied")
      return
    }
    let cancelled = false
    const at = accessToken()
    if (!at) {
      setState("denied")
      return
    }
    ;(async () => {
      try {
        await groupApi.overview(at, id)
        if (!cancelled) setState("ok")
      } catch (e) {
        if (cancelled) return
        if (e instanceof ApiError && (e.status === 404 || e.code === "group_not_found")) {
          setState("denied")
        } else {
          // Transient errors shouldn't kick the user out; allow the page to
          // render and surface its own error state.
          setState("ok")
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [id, accessToken])

  if (state === "denied") return <Navigate to={pickerRedirect()} replace />
  if (state === "loading") {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <LoadingSpinner size={48} />
      </div>
    )
  }

  return <ScopeShell scope={{ kind: "group", id }} />
}
