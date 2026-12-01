import * as React from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { MoreVertical, Plus, Power, RefreshCw } from "lucide-react"

import { AddTokensDialog } from "@/components/group/add-tokens-dialog"
import { ReplaceMemberTokenDialog } from "@/components/group/replace-member-token-dialog"
import { CaptchaDialog } from "@/components/presence/captcha-dialog"
import { LoadingSpinner } from "@/components/loading-spinner"
import { SiteHeader } from "@/components/site-header"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ApiError } from "@/lib/api/client"
import {
  groupApi,
  openGroupPowerStream,
  type GroupMember,
  type GroupOverview,
  type PowerMemberStatus,
} from "@/lib/api/group"
import { useAuth } from "@/lib/auth/context"
import { useScope } from "@/lib/scope/scope-context"
import { avatarSrcPair } from "@/lib/discord-avatar"

function memberAvatar(m: GroupMember) {
  return avatarSrcPair(m.discord_id, m.avatar)
}

/** Live per-member power status overlaid on the persisted overview state. */
type LiveStatus = Record<number, PowerMemberStatus>

function StatusDot({
  member,
  live,
}: {
  member: GroupMember
  live?: PowerMemberStatus
}) {
  const { t } = useTranslation()
  let color = "bg-muted-foreground/40"
  let label = t("group.overview.stateIdle")

  if (live === "pending") {
    color = "bg-amber-500 animate-pulse"
    label = t("group.overview.statePending")
  } else if (live === "running") {
    color = "bg-emerald-500"
    label = t("group.overview.stateRunning")
  } else if (live === "stopped") {
    color = "bg-muted-foreground/40"
    label = t("group.overview.stateIdle")
  } else if (live === "invalid") {
    color = "bg-destructive"
    label = t("group.overview.stateInvalid")
  } else if (live === "offline" || live === "error") {
    color = "bg-destructive"
    label = t("group.overview.stateError")
  } else if (member.invalid_token) {
    color = "bg-destructive"
    label = t("group.overview.stateInvalid")
  } else if (member.running) {
    color = "bg-emerald-500"
    label = t("group.overview.stateRunning")
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
      <span className={`size-2 rounded-full ${color}`} aria-hidden />
      {label}
    </span>
  )
}

function MemberCard({
  member,
  live,
  onRemove,
  onReplace,
}: {
  member: GroupMember
  live?: PowerMemberStatus
  onRemove: (m: GroupMember) => void
  onReplace: (m: GroupMember) => void
}) {
  const { t } = useTranslation()
  const display = member.global_name ?? member.username
  return (
    <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2.5">
      <Avatar className="size-9 shrink-0 rounded-full">
        <AvatarImage {...memberAvatar(member)} alt={display} />
        <AvatarFallback className="rounded-full text-xs">
          {display.slice(0, 2).toUpperCase()}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium leading-tight">{display}</div>
        <div className="flex items-center gap-2">
          <span className="hidden truncate font-mono text-xs text-muted-foreground sm:inline">
            {member.discord_id}
          </span>
          <StatusDot member={member} live={live} />
        </div>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="ghost" size="icon" className="size-8 shrink-0">
            <MoreVertical className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => onReplace(member)}>
            {t("group.overview.replaceToken")}
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => onRemove(member)}
            className="text-destructive focus:text-destructive"
          >
            {t("group.overview.removeToken")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

export function GroupPage() {
  const { t } = useTranslation()
  const { accessToken } = useAuth()
  const scope = useScope()
  const groupId = scope.id

  const [overview, setOverview] = React.useState<GroupOverview | null>(null)
  const [loaded, setLoaded] = React.useState(false)
  const [powerBusy, setPowerBusy] = React.useState(false)
  const [addOpen, setAddOpen] = React.useState(false)
  const [replaceTarget, setReplaceTarget] = React.useState<GroupMember | null>(null)
  const [live, setLive] = React.useState<LiveStatus>({})
  const [captchaOpen, setCaptchaOpen] = React.useState(false)

  const refresh = React.useCallback(async () => {
    const at = accessToken()
    if (!at || !Number.isFinite(groupId)) return
    try {
      const o = await groupApi.overview(at, groupId)
      setOverview(o)
    } catch {
      /* GroupScopeLayout already validated ownership; ignore transient errors */
    } finally {
      setLoaded(true)
    }
  }, [accessToken, groupId])

  React.useEffect(() => {
    void refresh()
  }, [refresh])

  const doPower = React.useCallback(
    async (action: "start" | "stop", challengeToken?: string | null) => {
      const at = accessToken()
      if (!at) return
      setPowerBusy(true)
      setLive({})
      let ok = 0
      let failed = 0
      try {
        await openGroupPowerStream(
        at,
        groupId,
        action,
        {
          onMember: (f) => {
            setLive((prev) => ({ ...prev, [f.member_id]: f.status }))
          },
          onDone: (d) => {
            ok = d.ok
            failed = d.failed
          },
          onClose: () => {
            setPowerBusy(false)
            if (failed > 0) {
              toast.warning(
                action === "start"
                  ? t("group.overview.startedPartial", { ok, failed })
                  : t("group.overview.stoppedPartial", { ok, failed }),
              )
            } else {
              toast.success(
                action === "start"
                  ? t("group.overview.startedN", { count: ok })
                  : t("group.overview.stoppedN", { count: ok }),
              )
            }
            void refresh()
          },
          onError: () => {
            setPowerBusy(false)
            toast.error(t("group.overview.powerFailed"))
            void refresh()
          },
        },
        challengeToken,
        )
      } catch {
        setPowerBusy(false)
        toast.error(t("group.overview.powerFailed"))
      }
    },
    [accessToken, groupId, refresh, t],
  )

  // Start prompts a captcha first; stop runs immediately.
  const onStartAll = React.useCallback(() => setCaptchaOpen(true), [])
  const onCaptchaSuccess = React.useCallback(
    (challengeToken: string) => doPower("start", challengeToken),
    [doPower],
  )

  const removeMember = React.useCallback(
    async (m: GroupMember) => {
      const at = accessToken()
      if (!at) return
      if (!window.confirm(t("group.overview.removeConfirm", { name: m.global_name ?? m.username }))) {
        return
      }
      try {
        await groupApi.removeMember(at, groupId, m.id)
        await refresh()
      } catch (e) {
        toast.error(e instanceof ApiError ? e.message : t("group.overview.removeFailed"))
      }
    },
    [accessToken, groupId, refresh, t],
  )

  const runningCount = overview?.members.filter((m) => m.running).length ?? 0

  return (
    <>
      <SiteHeader title={overview?.name ?? t("group.overview.title")} />
      <div className="flex flex-1 flex-col">
        <main className="w-full flex-1 px-4 py-4 md:px-6 md:py-6">
          {!loaded ? (
            <div className="flex justify-center py-20">
              <LoadingSpinner size={48} />
            </div>
          ) : !overview ? (
            <Card className="rounded-2xl p-10 text-center">
              <p className="text-sm text-muted-foreground">{t("group.overview.notFound")}</p>
            </Card>
          ) : (
            <div className="flex flex-col gap-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold">{overview.name}</h1>
                  <p className="text-sm text-muted-foreground">
                    {t("group.overview.summary", {
                      total: overview.members.length,
                      running: runningCount,
                    })}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button type="button" variant="secondary" onClick={() => setAddOpen(true)}>
                    <Plus className="size-4" />
                    {t("group.overview.addTokens")}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={powerBusy}
                    onClick={onStartAll}
                  >
                    <Power className="size-4" />
                    {t("group.overview.startAll")}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={powerBusy}
                    onClick={() => doPower("stop")}
                  >
                    <Power className="size-4" />
                    {t("group.overview.stopAll")}
                  </Button>
                  <Button type="button" variant="ghost" size="icon" onClick={() => void refresh()}>
                    <RefreshCw className="size-4" />
                  </Button>
                </div>
              </div>

              {overview.members.length === 0 ? (
                <Card className="rounded-2xl p-0">
                  <div className="flex flex-col items-center gap-3 py-12 text-center">
                    <p className="text-sm text-muted-foreground">
                      {t("group.overview.noMembers")}
                    </p>
                    <Button type="button" onClick={() => setAddOpen(true)}>
                      <Plus className="size-4" />
                      {t("group.overview.addTokens")}
                    </Button>
                  </div>
                </Card>
              ) : (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-4">
                  {overview.members.map((m) => (
                    <MemberCard
                      key={m.id}
                      member={m}
                      live={live[m.id]}
                      onRemove={removeMember}
                      onReplace={setReplaceTarget}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      <AddTokensDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        groupId={groupId}
        onAdded={() => void refresh()}
      />
      <ReplaceMemberTokenDialog
        open={replaceTarget !== null}
        onOpenChange={(o) => !o && setReplaceTarget(null)}
        groupId={groupId}
        member={replaceTarget}
        onReplaced={() => {
          setReplaceTarget(null)
          void refresh()
        }}
      />
      <CaptchaDialog
        open={captchaOpen}
        onOpenChange={setCaptchaOpen}
        onSuccess={onCaptchaSuccess}
        title={t("power.captcha.title", { defaultValue: "Verify to start" })}
        description={t("power.captcha.descGroup", {
          defaultValue:
            "Please complete the captcha challenge below to start the group.",
        })}
      />
    </>
  )
}

export default GroupPage
