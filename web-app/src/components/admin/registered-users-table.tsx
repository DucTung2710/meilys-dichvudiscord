import * as React from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useAuth } from "@/lib/auth/context"
import {
  adminApi,
  type AdminUserEntry,
  type AdminAccountEntry,
  type PlanId,
} from "@/lib/api/admin"
import { formatTimestamp } from "@/lib/discord"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Trash2Icon,
  Loader2Icon,
  ChevronLeftIcon,
  ChevronRightIcon,
  RefreshCwIcon,
  PlayIcon,
  SquareIcon,
  AlertTriangleIcon,
  CopyIcon,
  CheckIcon,
} from "lucide-react"

const PLAN_OPTIONS: PlanId[] = ["lite", "basic", "plus", "scale"]

/** Monospace id with a hover copy affordance. Copies the raw value and flashes
 *  a check for a moment; used for user / account / discord ids in the panel. */
function CopyId({
  value,
  className,
}: {
  value: string | number
  className?: string
}) {
  const { t } = useTranslation()
  const [copied, setCopied] = React.useState(false)
  const copy = async (e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      await navigator.clipboard.writeText(String(value))
      setCopied(true)
      toast.success(t("admin.copied"))
      setTimeout(() => setCopied(false), 1200)
    } catch {
      toast.error("Copy failed")
    }
  }
  return (
    <button
      type="button"
      onClick={copy}
      title={t("admin.copy")}
      className={`group/copy inline-flex items-center gap-1 rounded transition-colors hover:text-foreground ${className ?? ""}`}
    >
      <span className="break-all">{value}</span>
      {copied ? (
        <CheckIcon className="h-3 w-3 shrink-0 text-emerald-400" />
      ) : (
        <CopyIcon className="h-3 w-3 shrink-0 opacity-0 transition-opacity group-hover/copy:opacity-60" />
      )}
    </button>
  )
}

interface RegisteredUsersTableProps {
  users: AdminUserEntry[]
  loading: boolean
  onDeleteUser: (id: number, username: string) => void
  /** Called after a plan grant succeeds so the parent can refetch the list. */
  onPlanChanged?: () => void
  page: number
  onPageChange: (page: number) => void
  filteredCount: number
}

function getDuplicates(user: AdminUserEntry) {
  const map = new Map<number, string>()
  user.fingerprints?.forEach((fp) => {
    fp.shared_with.forEach((u) => {
      map.set(u.user_id, u.username)
    })
  })
  return Array.from(map.entries()).map(([userId, username]) => ({ userId, username }))
}

export function RegisteredUsersTable({
  users,
  loading,
  onDeleteUser,
  onPlanChanged,
  page,
  onPageChange,
  filteredCount,
}: RegisteredUsersTableProps) {
  const { t } = useTranslation()
  const { accessToken } = useAuth()
  const [selectedUser, setSelectedUser] = React.useState<AdminUserEntry | null>(null)
  const [accounts, setAccounts] = React.useState<AdminAccountEntry[]>([])
  const [loadingAccounts, setLoadingAccounts] = React.useState(false)
  const [powerLoading, setPowerLoading] = React.useState<Record<number, boolean>>({})
  const [planUser, setPlanUser] = React.useState<AdminUserEntry | null>(null)
  const [planChoice, setPlanChoice] = React.useState<PlanId>("plus")
  const [planDays, setPlanDays] = React.useState<string>("30")
  const [planBusy, setPlanBusy] = React.useState(false)

  React.useEffect(() => {
    if (planUser) {
      setPlanChoice(planUser.plan === "free" ? "plus" : planUser.plan)
      setPlanDays("30")
    }
  }, [planUser])

  const submitPlan = async () => {
    const token = accessToken()
    if (!token || !planUser || planBusy) return
    // Empty days = permanent; otherwise a positive integer.
    const trimmed = planDays.trim()
    let days: number | null = null
    if (trimmed !== "") {
      const n = Number(trimmed)
      if (!Number.isInteger(n) || n < 1) {
        toast.error("Days must be a positive whole number, or blank for permanent.")
        return
      }
      days = n
    }
    setPlanBusy(true)
    try {
      await adminApi.setPlan(token, planUser.id, planChoice, days)
      toast.success(`Set ${planUser.username} to ${planChoice}${days ? ` for ${days}d` : " (permanent)"}`)
      setPlanUser(null)
      onPlanChanged?.()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to set plan")
    } finally {
      setPlanBusy(false)
    }
  }

  // Fetch accounts on demand when a user is selected
  const loadAccounts = React.useCallback(
    async (userId: number) => {
      const token = accessToken()
      if (!token) return
      setLoadingAccounts(true)
      try {
        const data = await adminApi.getUserAccounts(token, userId)
        setAccounts(data)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to load user accounts")
      } finally {
        setLoadingAccounts(false)
      }
    },
    [accessToken]
  )

  React.useEffect(() => {
    if (selectedUser) {
      void loadAccounts(selectedUser.id)
    } else {
      setAccounts([])
    }
  }, [selectedUser, loadAccounts])

  // Power controls
  const handlePowerAccount = async (
    accountId: number,
    action: "start" | "stop" | "restart"
  ) => {
    const token = accessToken()
    if (!token || !selectedUser) return

    setPowerLoading((prev) => ({ ...prev, [accountId]: true }))
    try {
      await adminApi.powerAccount(token, accountId, action)
      toast.success(`Successfully requested ${action} for bot account`)
      // Refresh the accounts list
      await loadAccounts(selectedUser.id)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : `Failed to ${action} bot account`)
    } finally {
      setPowerLoading((prev) => ({ ...prev, [accountId]: false }))
    }
  }

  // Delete a single token (account). Stops the selfbot server-side first.
  const handleDeleteToken = async (acc: AdminAccountEntry) => {
    const token = accessToken()
    if (!token || !selectedUser) return
    const label = acc.global_name || acc.username
    if (
      !window.confirm(
        `Delete token "${label}" (ID: ${acc.id})? This stops the selfbot and permanently removes the token.`
      )
    ) {
      return
    }
    setPowerLoading((prev) => ({ ...prev, [acc.id]: true }))
    try {
      await adminApi.deleteAccount(token, acc.id)
      toast.success(`Deleted token "${label}"`)
      await loadAccounts(selectedUser.id)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete token")
    } finally {
      setPowerLoading((prev) => ({ ...prev, [acc.id]: false }))
    }
  }

  // Pagination calculation
  const itemsPerPage = 50
  const totalPages = Math.max(1, Math.ceil(filteredCount / itemsPerPage))

  const handlePageSelect = (p: number) => {
    if (p >= 1 && p <= totalPages) {
      onPageChange(p)
    }
  }

  const renderPageNumbers = () => {
    const pages = []
    const startPage = Math.max(1, page - 2)
    const endPage = Math.min(totalPages, page + 2)

    for (let i = startPage; i <= endPage; i++) {
      pages.push(
        <button
          key={i}
          type="button"
          onClick={() => handlePageSelect(i)}
          className={`h-8 w-8 text-xs rounded-lg border font-mono font-medium transition-all ${
            page === i
              ? "bg-sky-500/20 text-sky-400 border-sky-500/30 shadow-sm"
              : "bg-muted/40 hover:bg-muted/60 border-border/20 text-muted-foreground hover:text-foreground"
          }`}
        >
          {i}
        </button>
      )
    }
    return pages
  }

  return (
    <Card className="rounded-2xl border-none bg-card/40 backdrop-blur-md">
      <div className="flex flex-col gap-4 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold">Registered Users</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              {filteredCount} matching user{filteredCount === 1 ? "" : "s"} found
            </p>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-border/30">
          <div className="max-h-[500px] overflow-auto">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-muted/80 backdrop-blur-sm text-muted-foreground font-mono">
                <tr className="border-b border-border/30">
                  <th className="px-4 py-3 text-left font-normal">User ID</th>
                  <th className="px-4 py-3 text-left font-normal">Username</th>
                  <th className="px-4 py-3 text-left font-normal">Discord ID</th>
                  <th className="px-4 py-3 text-left font-normal">Selfbot Status</th>
                  <th className="px-4 py-3 text-center font-normal">Tokens Added</th>
                  <th className="px-4 py-3 text-left font-normal">Plan</th>
                  <th className="px-4 py-3 text-left font-normal">Joined At</th>
                  <th className="px-4 py-3 text-right font-normal">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/20 font-mono">
                {users.length === 0 && !loading ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-muted-foreground">
                      No registered users found.
                    </td>
                  </tr>
                ) : (
                  users.map((user) => (
                    <tr key={user.id} className="transition-colors hover:bg-muted/10">
                      <td className="px-4 py-2.5 font-semibold text-muted-foreground">
                        <CopyId value={user.id} />
                      </td>
                      <td className="px-4 py-2.5 font-sans text-sm font-medium">
                        <div className="flex flex-col gap-0.5">
                          <span>{user.username}</span>
                          {(() => {
                            const dups = getDuplicates(user)
                            if (dups.length === 0) return null
                            return (
                              <div className="flex flex-wrap gap-1">
                                <span
                                  className="inline-flex items-center gap-1 rounded bg-amber-500/10 px-1.5 py-0.5 text-[9px] font-semibold text-amber-400 border border-amber-500/20 select-none cursor-help"
                                  title={`Shared browser fingerprint with: ${dups
                                    .map((d) => `@${d.username} (ID: ${d.userId})`)
                                    .join(", ")}`}
                                >
                                  Duplicate ({dups.length})
                                </span>
                              </div>
                            )
                          })()}
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-muted-foreground">
                        <CopyId value={user.discord_id} />
                      </td>
                      <td className="px-4 py-2.5">
                        {user.running_count > 0 ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-sans">
                            <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            Active ({user.running_count})
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-medium bg-muted text-muted-foreground border border-muted-foreground/15 font-sans">
                            <span className="size-1.5 rounded-full bg-muted-foreground/60" />
                            Inactive
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-center font-semibold text-sky-400">
                        {user.token_count}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex flex-col gap-0.5 font-sans">
                          <span className="text-[10px] font-semibold uppercase tracking-wide text-foreground">
                            {t(`pricing.plans.${user.plan}.name`, { defaultValue: user.plan })}
                          </span>
                          <span className="text-[9px] text-muted-foreground">
                            {user.plan === "free"
                              ? "—"
                              : user.plan_expires_at
                                ? `until ${formatTimestamp(new Date(user.plan_expires_at))}`
                                : "permanent"}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-muted-foreground">
                        {formatTimestamp(new Date(user.created_at))}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button
                              type="button"
                              className="group inline-flex items-center rounded-md p-1 text-muted-foreground transition-colors hover:bg-sky-500/10 hover:text-sky-400 data-[state=open]:bg-sky-500/10 data-[state=open]:text-sky-400"
                              title="Actions"
                            >
                              <img
                                src="/meilys.svg"
                                className="h-4 w-4 object-contain brightness-75 transition-all group-hover:brightness-100 group-data-[state=open]:brightness-100"
                                alt="Actions"
                              />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-44">
                            <DropdownMenuItem
                              className="text-white focus:text-white"
                              onClick={() => setPlanUser(user)}
                            >
                              Set plan
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-white focus:text-white"
                              onClick={() => setSelectedUser(user)}
                            >
                              Manage selfbots
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-white focus:text-white"
                              onClick={() => onDeleteUser(user.id, user.username)}
                            >
                              Delete user
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-2 pt-2 border-t border-border/20">
            <span className="text-xs text-muted-foreground font-mono">
              Page {page} of {totalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="icon-xs"
                onClick={() => handlePageSelect(page - 1)}
                disabled={page === 1}
                className="h-8 w-8 rounded-lg"
              >
                <ChevronLeftIcon className="h-4 w-4" />
              </Button>
              {renderPageNumbers()}
              <Button
                variant="outline"
                size="icon-xs"
                onClick={() => handlePageSelect(page + 1)}
                disabled={page === totalPages}
                className="h-8 w-8 rounded-lg"
              >
                <ChevronRightIcon className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Selfbots List Dialog */}
      <Dialog open={selectedUser !== null} onOpenChange={(open) => !open && setSelectedUser(null)}>
        <DialogContent className="sm:max-w-lg rounded-2xl bg-background/90 backdrop-blur-lg border-border/30 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold font-sans flex items-center gap-2">
              <img src="/meilys.svg" className="h-5 w-5 object-contain" alt="Meilys" />
              Manage Selfbots of {selectedUser?.username}
            </DialogTitle>
            <DialogDescription className="flex flex-wrap items-center gap-x-2 text-xs font-mono text-muted-foreground" asChild>
              <div>
                <span className="inline-flex items-center gap-1">
                  User ID: {selectedUser && <CopyId value={selectedUser.id} />}
                </span>
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  Discord ID: {selectedUser && <CopyId value={selectedUser.discord_id} />}
                </span>
              </div>
            </DialogDescription>
          </DialogHeader>

          <div className="mt-4 space-y-3 max-h-[350px] overflow-auto pr-1">
            {loadingAccounts ? (
              <div className="flex flex-col items-center justify-center py-10 gap-3 text-muted-foreground">
                <Loader2Icon className="h-6 w-6 animate-spin text-sky-400" />
                <span className="text-xs font-mono">Loading accounts…</span>
              </div>
            ) : accounts.length === 0 ? (
              <div className="text-center py-10 text-xs text-muted-foreground font-mono">
                No selfbot accounts linked to this user.
              </div>
            ) : (
              accounts.map((acc) => (
                <div
                  key={acc.id}
                  className="flex flex-col gap-3 sm:flex-row sm:items-center justify-between p-3.5 rounded-xl bg-muted/30 border border-border/10 transition-all hover:bg-muted/40"
                >
                  <div className="flex-1 min-w-0 flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                      <span className="font-sans text-sm font-semibold text-foreground break-all">
                        {acc.global_name || acc.username}
                      </span>
                      <span className="text-xs text-muted-foreground font-mono break-all">
                        ({acc.username})
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-mono text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        ID: <CopyId value={acc.id} />
                      </span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1">
                        Discord ID: <CopyId value={acc.discord_id} />
                      </span>
                    </div>

                    {/* Status Badge */}
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      {acc.running ? (
                        <span className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-sans">
                          <span className="size-1 rounded-full bg-emerald-400 animate-pulse" />
                          Running
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-semibold bg-muted text-muted-foreground border border-muted-foreground/10 font-sans">
                          <span className="size-1 rounded-full bg-muted-foreground/60" />
                          Stopped
                        </span>
                      )}

                      {acc.invalid_token && (
                        <span className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-semibold bg-destructive/10 text-destructive border border-destructive/20 font-sans">
                          <AlertTriangleIcon className="size-2.5" />
                          Invalid Token
                        </span>
                      )}
                    </div>

                    {acc.last_error && (
                      <p className="text-[10px] text-destructive/80 font-mono mt-1 break-all bg-destructive/5 p-1 rounded">
                        Error: {acc.last_error}
                      </p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                    {acc.running ? (
                      <>
                        <Button
                          variant="destructive"
                          size="xs"
                          onClick={() => handlePowerAccount(acc.id, "stop")}
                          disabled={powerLoading[acc.id]}
                          className="h-7 text-[10px] gap-1 font-mono rounded-lg"
                        >
                          {powerLoading[acc.id] ? (
                            <Loader2Icon className="h-3 w-3 animate-spin" />
                          ) : (
                            <SquareIcon className="h-3 w-3 fill-current" />
                          )}
                          Stop
                        </Button>
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => handlePowerAccount(acc.id, "restart")}
                          disabled={powerLoading[acc.id]}
                          className="h-7 text-[10px] gap-1 font-mono border-border/30 rounded-lg hover:border-sky-500/40 hover:text-sky-400"
                        >
                          {powerLoading[acc.id] ? (
                            <Loader2Icon className="h-3 w-3 animate-spin" />
                          ) : (
                            <RefreshCwIcon className="h-3 w-3" />
                          )}
                          Restart
                        </Button>
                      </>
                    ) : (
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => handlePowerAccount(acc.id, "start")}
                        disabled={powerLoading[acc.id] || acc.invalid_token}
                        className="h-7 text-[10px] gap-1 font-mono border-emerald-500/20 bg-emerald-500/5 text-emerald-400 hover:bg-emerald-500/10 hover:text-emerald-300 disabled:opacity-50 rounded-lg"
                      >
                        {powerLoading[acc.id] ? (
                          <Loader2Icon className="h-3 w-3 animate-spin" />
                        ) : (
                          <PlayIcon className="h-3 w-3 fill-current" />
                        )}
                        Start
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => handleDeleteToken(acc)}
                      disabled={powerLoading[acc.id]}
                      title="Delete token"
                      className="h-7 w-7 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2Icon className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Set Plan Dialog */}
      <Dialog open={planUser !== null} onOpenChange={(open) => !open && setPlanUser(null)}>
        <DialogContent className="sm:max-w-md rounded-2xl bg-background/90 backdrop-blur-lg border-border/30 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold font-sans flex items-center gap-2 text-white">
              Set plan for {planUser?.username}
            </DialogTitle>
            <DialogDescription className="text-xs font-mono text-muted-foreground">
              Grants a subscription tier. Leave days blank for a permanent grant.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-4 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-muted-foreground">Tier</label>
              <div className="grid grid-cols-4 gap-1.5">
                {PLAN_OPTIONS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPlanChoice(p)}
                    className={`rounded-lg border py-1.5 text-xs font-semibold uppercase tracking-wide transition-all ${
                      planChoice === p
                        ? "border-white/40 bg-white/15 text-white"
                        : "border-border/30 bg-muted/40 text-muted-foreground hover:bg-muted/60"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Days (blank = permanent)
              </label>
              <Input
                type="number"
                min={1}
                value={planDays}
                onChange={(e) => setPlanDays(e.target.value)}
                placeholder="permanent"
                className="h-9 rounded-xl bg-background/50 border-border/40"
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPlanUser(null)}
                disabled={planBusy}
              >
                Cancel
              </Button>
              <Button size="sm" onClick={submitPlan} disabled={planBusy}>
                {planBusy ? <Loader2Icon className="h-4 w-4 animate-spin" /> : "Set plan"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
