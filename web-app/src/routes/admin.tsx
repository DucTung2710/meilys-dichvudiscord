import * as React from "react"
import { toast } from "sonner"
import { Link, useSearchParams, Navigate } from "react-router-dom"

import { SiteHeader } from "@/components/site-header"
import { adminApi, type AdminDashboardStats, type UserFilter } from "@/lib/api/admin"
import { useAuth } from "@/lib/auth/context"
import { type ChartRange } from "@/components/admin/registered-users-chart"
import { AdminGiftPanel } from "@/components/admin/admin-gift-panel"
import { AdminUsersSection, SectionHeader } from "@/components/admin/users-section"
import { AdminKeysAndOrdersSection } from "@/components/admin/admin-ops-hub"

// Only the sections Meilys has a backend for. The original UI's command center, bot/anti-DDoS,
// fingerprint tracing, template moderation and system settings had no Meilys equivalent.
type AdminTab = "users" | "keys"

const ADMIN_TABS: Array<{ id: AdminTab; label: string; to: string }> = [
    { id: "users", label: "Người dùng", to: "/admin" },
    { id: "keys", label: "Cấp gói, Đơn & Link Gift", to: "/admin?tab=keys" },
]

export function AdminPage() {
    const { accessToken, isAdmin } = useAuth()
    const [stats, setStats] = React.useState<AdminDashboardStats | null>(null)
    const [loading, setLoading] = React.useState(true)
    const [page, setPage] = React.useState(1)
    const [filters, setFilters] = React.useState<UserFilter[]>([])
    const [range, setRange] = React.useState<ChartRange>("6m")

    // The active section is URL-driven (?tab=) so the sidebar's admin nav is the
    // single source of navigation. Unknown/absent values fall back to "users".
    const [searchParams] = useSearchParams()
    const tabParam = searchParams.get("tab")
    const activeTab: AdminTab = tabParam === "keys" ? "keys" : "users"

    const loadData = React.useCallback(
        (token: string, p: number, f: UserFilter[], r: ChartRange) => {
            setLoading(true)
            adminApi
                .getStats(token, p, "", r, f)
                .then((data) => {
                    setStats(data)
                })
                .catch((err) => {
                    toast.error(
                        err instanceof Error
                            ? err.message
                            : "Failed to load admin stats"
                    )
                })
                .finally(() => {
                    setLoading(false)
                })
        },
        []
    )

    // Only the Users section needs the registrations payload — skip the fetch on
    // the other sections (they own their own data).
    React.useEffect(() => {
        if (activeTab !== "users") return
        const token = accessToken()
        if (!token) return
        loadData(token, page, filters, range)
    }, [accessToken, activeTab, page, filters, range, loadData])

    const refreshUsers = React.useCallback(() => {
        const token = accessToken()
        if (token) loadData(token, page, filters, range)
    }, [accessToken, page, filters, range, loadData])

    const handleDeleteUser = React.useCallback(
        async (id: number, username: string) => {
            if (
                !window.confirm(
                    `Are you sure you want to delete user "${username}" (ID: ${id})? This action is irreversible and will delete all their accounts, selfbots and settings.`
                )
            ) {
                return
            }

            const token = accessToken()
            if (!token) return

            try {
                setLoading(true)
                await adminApi.deleteUser(token, id)
                toast.success(`Successfully deleted user "${username}"`)
                loadData(token, page, filters, range)
            } catch (err) {
                toast.error(
                    err instanceof Error ? err.message : "Failed to delete user"
                )
                setLoading(false)
            }
        },
        [accessToken, page, filters, range, loadData]
    )

    if (!isAdmin) {
        return <Navigate to="/select" replace />
    }

    return (
        <>
            <SiteHeader />
            <div className="flex flex-1 flex-col">
                <div className="@container/main flex flex-1 flex-col gap-2">
                    <div className="flex flex-col gap-6 px-4 py-4 md:gap-6 md:px-6 md:py-6">
                        <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/[0.08] bg-[#0c0d12]/90 p-1.5">
                            {ADMIN_TABS.map((tab) => (
                                <Link
                                    key={tab.id}
                                    to={tab.to}
                                    className={`rounded-xl px-3.5 py-1.5 text-xs font-medium transition-colors ${
                                        activeTab === tab.id
                                            ? "bg-white text-black shadow-sm font-semibold"
                                            : "text-neutral-400 hover:bg-white/[0.06] hover:text-white"
                                    }`}
                                >
                                    {tab.label}
                                </Link>
                            ))}
                        </div>

                        {activeTab === "users" && (
                            <div className="animate-fade-in duration-300">
                                {stats ? (
                                    <AdminUsersSection
                                        stats={stats}
                                        loading={loading}
                                        range={range}
                                        onRangeChange={setRange}
                                        onDeleteUser={handleDeleteUser}
                                        onPlanChanged={refreshUsers}
                                        onRefresh={refreshUsers}
                                        page={page}
                                        onPageChange={setPage}
                                        onFiltersChange={(f) => {
                                            setFilters(f)
                                            setPage(1)
                                        }}
                                    />
                                ) : (
                                    <UsersSkeleton />
                                )}
                            </div>
                        )}

                        {activeTab === "keys" && (
                            <div className="flex animate-fade-in flex-col gap-6 duration-300">
                                <SectionHeader
                                    title="Cấp gói, Đơn thanh toán & Link Gift"
                                    subtitle="Cấp gói theo Discord ID, xem giao dịch SePay / thẻ cào và tạo Link Gift cho event."
                                />
                                <AdminKeysAndOrdersSection />
                                <AdminGiftPanel />
                            </div>
                        )}

                    </div>
                </div>
            </div>
        </>
    )
}

function UsersSkeleton() {
    return (
        <div className="flex flex-col gap-6">
            <div className="h-16 animate-pulse rounded-2xl bg-muted/10" />
            <div className="grid grid-cols-2 gap-4 @3xl/main:grid-cols-4">
                {Array.from({ length: 4 }).map((_, i) => (
                    <div
                        key={i}
                        className="h-28 animate-pulse rounded-2xl bg-muted/10"
                    />
                ))}
            </div>
            <div className="h-[300px] animate-pulse rounded-2xl bg-muted/10" />
            <div className="h-[400px] animate-pulse rounded-2xl bg-muted/10" />
        </div>
    )
}

export default AdminPage
