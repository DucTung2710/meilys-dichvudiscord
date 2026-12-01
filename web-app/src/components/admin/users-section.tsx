import { useTranslation } from "react-i18next"
import { RefreshCwIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { StatTile } from "@/components/admin/stat-tile"
import {
  RegisteredUsersChart,
  type ChartRange,
} from "@/components/admin/registered-users-chart"
import { RegisteredUsersTable } from "@/components/admin/registered-users-table"
import { UserFilterBar } from "@/components/admin/user-filter-bar"
import type { AdminDashboardStats, UserFilter } from "@/lib/api/admin"

interface AdminUsersSectionProps {
  stats: AdminDashboardStats
  loading: boolean
  range: ChartRange
  onRangeChange: (range: ChartRange) => void
  onDeleteUser: (id: number, username: string) => void
  onPlanChanged: () => void
  onRefresh: () => void
  page: number
  onPageChange: (page: number) => void
  onFiltersChange: (filters: UserFilter[]) => void
}

export function AdminUsersSection({
  stats,
  loading,
  range,
  onRangeChange,
  onDeleteUser,
  onPlanChanged,
  onRefresh,
  page,
  onPageChange,
  onFiltersChange,
}: AdminUsersSectionProps) {
  const { t } = useTranslation()

  return (
    <div className="flex flex-col gap-6">
      <SectionHeader
        title={t("admin.users.title")}
        subtitle={t("admin.users.subtitle")}
        loading={loading}
        onRefresh={onRefresh}
      />

      <div className="grid grid-cols-2 gap-4 @3xl/main:grid-cols-4">
        <StatTile
          label={t("admin.users.totalUsers")}
          value={stats.total_users}
          sub={t("admin.users.totalUsersSub")}
        />
        <StatTile label={t("admin.users.premium")} value={stats.premium_users}>
          <div className="mt-1 grid grid-cols-3 gap-2 border-t border-border/40 pt-2">
            {(
              [
                ["lite", stats.lite_users],
                ["plus", stats.plus_users],
                ["scale", stats.scale_users],
              ] as const
            ).map(([key, n]) => (
              <div key={key}>
                <div className="text-base font-semibold tracking-tight">{n}</div>
                <p className="text-[10px] text-muted-foreground">
                  {t(`admin.users.${key}`)}
                </p>
              </div>
            ))}
          </div>
        </StatTile>
        <StatTile
          label={t("admin.users.running")}
          value={stats.total_running}
          sub={t("admin.users.runningSub")}
        />
        <StatTile
          label={t("admin.users.tokens")}
          value={stats.total_tokens}
          sub={t("admin.users.tokensSub")}
        />
      </div>

      <div className="grid grid-cols-1 gap-4">
        <RegisteredUsersChart
          data={stats.registrations}
          range={range}
          onRangeChange={onRangeChange}
        />
        <UserFilterBar onApply={onFiltersChange} loading={loading} />
        <RegisteredUsersTable
          users={stats.users}
          loading={loading}
          onDeleteUser={onDeleteUser}
          onPlanChanged={onPlanChanged}
          page={page}
          onPageChange={onPageChange}
          filteredCount={stats.filtered_count}
        />
      </div>
    </div>
  )
}

/** Shared per-section header: title + subtitle on the left, Refresh on the right. */
export function SectionHeader({
  title,
  subtitle,
  loading,
  onRefresh,
}: {
  title: string
  subtitle: string
  loading?: boolean
  onRefresh?: () => void
}) {
  const { t } = useTranslation()
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
      </div>
      {onRefresh && (
        <Button
          variant="outline"
          size="sm"
          onClick={onRefresh}
          disabled={loading}
          className="shrink-0 gap-1.5 rounded-xl"
        >
          <RefreshCwIcon className={loading ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
          {t("admin.refresh")}
        </Button>
      )}
    </div>
  )
}
