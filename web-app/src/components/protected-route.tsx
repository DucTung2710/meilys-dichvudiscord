import { Navigate, Outlet } from "react-router-dom"
import { useTranslation } from "react-i18next"

import { LoadingOverlay } from "@/components/loading-spinner"
import { SystemNotifyBanner } from "@/components/system-notify-banner"
import { useAuth } from "@/lib/auth/context"

export function ProtectedRoute() {
  const { status, systemStatus, isAdmin } = useAuth()
  const { t } = useTranslation()

  if (status === "loading") {
    return <LoadingOverlay title="Own your presence, command the night." />
  }
  if (status === "anon") {
    return <Navigate to="/login?where=unauthorized_dashboard_access" replace />
  }

  if (systemStatus?.maintenance.active && !isAdmin) {
    const message = systemStatus.maintenance.message.trim()
    return (
      <div className="flex min-h-svh w-full items-center justify-center bg-background p-6">
        <div className="flex max-w-md flex-col items-center gap-4 text-center">
          <div>
            <h1 className="text-lg font-semibold">
              {t("maintenance.title")}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {message || t("maintenance.body")}
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      <SystemNotifyBanner />
      <Outlet />
    </>
  )
}
