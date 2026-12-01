
import * as React from "react"
import { ArrowRight, ChevronDownIcon, Layers, LogOutIcon, Plus, Trash2 } from "lucide-react"
import { Link, useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"

import { AddAccountDialog } from "@/components/add-account-dialog"
import { CreateGroupDialog } from "@/components/group/create-group-dialog"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { accountsApi, type Account } from "@/lib/api/auth"
import { groupApi, type Group } from "@/lib/api/group"
import { avatarSrcPair } from "@/lib/discord-avatar"
import { useAuth } from "@/lib/auth/context"
import { planAccountSlots, planGroupSlots } from "@/lib/pricing/data"

const TOTAL_SLOTS = 8

function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "?"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function accountAvatar(a: Account) {
  return avatarSrcPair(a.discord_id, a.avatar, undefined, 128)
}

function discordAvatar(id: string | undefined, hash: string | null | undefined) {
  if (!id) return undefined
  return avatarSrcPair(id, hash, undefined, 128)
}

function AccountPickCard({
  account,
  planName,
  paid,
  onPick,
  onRemove,
}: {
  account: Account
  planName: string
  paid: boolean
  onPick: (id: number) => void
  onRemove: (id: number) => void
}) {
  const { t } = useTranslation()
  const display = account.global_name ?? account.username
  return (
    <Card
      onClick={() => onPick(account.id)}
      role="button"
      tabIndex={0}
      aria-label={t("select.accounts.enterAs", { name: display })}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          onPick(account.id)
        }
      }}
      className="group/card relative flex cursor-pointer flex-col justify-between gap-4 rounded-2xl border-white/10 bg-white/[0.03] p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="relative shrink-0">
            <Avatar className="size-11 rounded-full ring-1 ring-white/15">
              <AvatarImage {...accountAvatar(account)} alt={display} />
              <AvatarFallback className="rounded-full bg-white/10 text-xs font-semibold">
                {initialsOf(display)}
              </AvatarFallback>
            </Avatar>
            <span className="absolute -right-0.5 -bottom-0.5 size-3 rounded-full border-2 border-[#0a0a0c] bg-emerald-400" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-white">{display}</div>
            <div className="truncate text-xs text-muted-foreground">@{account.username}</div>
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={t("select.accounts.remove")}
          onClick={(e) => {
            e.stopPropagation()
            onRemove(account.id)
          }}
          className="size-7 rounded-lg text-muted-foreground opacity-60 transition-opacity hover:bg-destructive/15 hover:text-destructive group-hover/card:opacity-100"
        >
          <Trash2 className="size-3.5" />
        </Button>
      </div>
      <div className="flex items-center justify-between border-t border-white/[0.06] pt-3 text-xs">
        <span
          className={
            paid
              ? "inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wide text-emerald-300 uppercase"
              : "inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/40 px-2.5 py-0.5 font-mono text-[10px] text-neutral-400"
          }
        >
          <span className={paid ? "size-1.5 rounded-full bg-emerald-400" : "size-1.5 rounded-full bg-neutral-500"} />
          {planName}
        </span>
        <span className="inline-flex items-center gap-1 font-medium text-neutral-300 transition-colors group-hover/card:text-white">
          {t("select.accounts.enter")}
          <ArrowRight className="size-3.5 transition-transform group-hover/card:translate-x-0.5" />
        </span>
      </div>
    </Card>
  )
}

function GroupPickCard({
  group,
  onPick,
  onRemove,
}: {
  group: Group
  onPick: (id: number) => void
  onRemove: (id: number) => void
}) {
  const { t } = useTranslation()
  return (
    <Card
      onClick={() => onPick(group.id)}
      role="button"
      tabIndex={0}
      aria-label={t("select.groups.enter", { name: group.name })}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          onPick(group.id)
        }
      }}
      className="group/card h-full cursor-pointer justify-center rounded-xl p-3 transition-colors hover:border-primary/60 hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex items-center gap-3">
        <div className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
          {group.name.slice(0, 2).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium leading-tight">{group.name}</div>
          <div className="truncate text-xs text-muted-foreground">
            {t("select.groups.memberCount", { count: group.member_count })}
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={(e) => {
            e.stopPropagation()
            onRemove(group.id)
          }}
          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
        >
          {t("select.accounts.remove")}
        </Button>
        <div
          aria-hidden="true"
          className="hidden items-center gap-1 pl-1 pr-1 text-xs text-muted-foreground transition-all group-hover/card:text-primary sm:flex"
        >
          <span className="opacity-0 transition-opacity group-hover/card:opacity-100">
            {t("select.accounts.enter")}
          </span>
          <ArrowRight className="size-4 transition-transform group-hover/card:translate-x-0.5" />
        </div>
      </div>
    </Card>
  )
}

function UserCard({
  ownerAvatar,
  ownerDisplay,
  ownerHandle,
}: {
  ownerAvatar: { src: string; fallbackSrc: string } | undefined
  ownerDisplay: string
  ownerHandle: string
}) {
  return (
    <div className="flex items-center gap-2 px-2 py-1.5">
      <Avatar className="size-8 rounded-full">
        <AvatarImage {...ownerAvatar} alt={ownerDisplay} />
        <AvatarFallback className="rounded-full">{initialsOf(ownerDisplay)}</AvatarFallback>
      </Avatar>
      <div className="grid min-w-0 flex-1 text-left leading-tight">
        <span className="truncate text-sm font-medium">{ownerDisplay}</span>
        <span className="truncate text-xs text-muted-foreground">@{ownerHandle}</span>
      </div>
    </div>
  )
}

export function SelectPage() {
  const { t } = useTranslation()
  const {
    user,
    discordProfile,
    accounts,
    accountsLoaded,
    refreshAccounts,
    accessToken,
    logout,
  } = useAuth()
  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [groupDialogOpen, setGroupDialogOpen] = React.useState(false)
  const [groups, setGroups] = React.useState<Group[]>([])
  const [groupsLoaded, setGroupsLoaded] = React.useState(false)
  const navigate = useNavigate()

  const maxAccounts = planAccountSlots(user?.plan ?? "free") + (user?.extra_slots ?? 0)
  const atLimit = accountsLoaded && accounts.length >= maxAccounts

  const maxGroups = planGroupSlots(user?.plan ?? "free")
  const groupsEnabled = maxGroups > 0
  const groupsAtLimit = groupsLoaded && groups.length >= maxGroups

  const refreshGroups = React.useCallback(async () => {
    const at = accessToken()
    if (!at || !groupsEnabled) {
      setGroups([])
      setGroupsLoaded(true)
      return
    }
    try {
      setGroups(await groupApi.list(at))
    } catch {
      setGroups([])
    } finally {
      setGroupsLoaded(true)
    }
  }, [accessToken, groupsEnabled])

  React.useEffect(() => {
    void refreshGroups()
  }, [refreshGroups])

  const pickGroup = (id: number) => navigate(`/group/${id}/overview`)

  const removeGroup = async (id: number) => {
    const at = accessToken()
    if (!at) return
    if (!window.confirm(t("select.groups.removeConfirm"))) return
    try {
      await groupApi.remove(at, id)
      await refreshGroups()
    } catch {
      /* surfaced elsewhere */
    }
  }

  const ownerDisplay =
    discordProfile?.global_name ?? discordProfile?.username ?? user?.username ?? "?"
  const ownerHandle = discordProfile?.username ?? user?.username ?? "?"
  const ownerAvatar = discordAvatar(
    discordProfile?.id ?? user?.discord_id,
    discordProfile?.avatar ?? user?.avatar
  )

  // A shared template link (`?template=`) that bounced here because the
  // recipient didn't own the sharer's account: forward the id to whichever
  // account they now pick, landing them straight on the template preview.
  const sharedTemplate = React.useMemo(() => {
    const raw = new URLSearchParams(window.location.search).get("template")
    if (!raw) return null
    const n = Number(raw)
    return Number.isFinite(n) && n > 0 ? Math.trunc(n) : null
  }, [])

  const pickAccount = (id: number) => {
    if (sharedTemplate !== null) {
      navigate(
        `/account/${id}/presence/templates?template=${sharedTemplate}`,
      )
      return
    }
    navigate(`/account/${id}/overview`)
  }

  const removeAccount = async (id: number) => {
    const at = accessToken()
    if (!at) return
    if (!window.confirm(t("select.accounts.removeConfirm"))) return
    try {
      await accountsApi.remove(at, id)
      await refreshAccounts()
    } catch {
      // surface later
    }
  }

  const visibleAccounts = accounts.slice(0, TOTAL_SLOTS)
  const accountsEmpty = accountsLoaded && visibleAccounts.length === 0

  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex items-center justify-between px-6 py-4 md:px-10 md:py-6">
        <Link to="/select" className="group/brand inline-flex items-center gap-2">
          <span className="relative inline-flex size-7 items-center justify-center">
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-full bg-white/15 blur-md opacity-0 transition-opacity duration-300 group-hover/brand:opacity-100 group-hover/brand:animate-pulse [animation-duration:2.4s]"
            />
            <img
              src="/meilys-avatar.jpg"
              alt=""
              className="relative size-7 object-contain group-hover/brand:animate-spin group-hover/brand:[animation-duration:3s]"
            />
          </span>
          <span className="font-mono text-base font-semibold">Meilys</span>
        </Link>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="group inline-flex items-center gap-1 rounded-full p-0.5 transition-colors hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={t("select.accountMenu")}
            >
              <Avatar className="size-9 rounded-full">
                <AvatarImage {...ownerAvatar} alt={ownerDisplay} />
                <AvatarFallback className="rounded-full">{initialsOf(ownerDisplay)}</AvatarFallback>
              </Avatar>
              <ChevronDownIcon className="size-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" sideOffset={8} className="min-w-56 rounded-lg">
            <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
              {t("select.loggedInAs")}
            </DropdownMenuLabel>
            <UserCard ownerAvatar={ownerAvatar} ownerDisplay={ownerDisplay} ownerHandle={ownerHandle} />
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => { void logout() }}>
              <LogOutIcon />
              {t("select.logOut")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-6 md:px-10 md:py-8">
        <section className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.02] p-5">
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-xl font-bold tracking-tight text-white">{t("select.accounts.title")}</h2>
                <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 font-mono text-[11px] text-neutral-300">
                  {accounts.length} / {maxAccounts} slots
                </span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {t("select.accounts.subtitle")}
              </p>
            </div>
            <Tooltip>
              <TooltipTrigger asChild>
                <span tabIndex={atLimit ? 0 : -1}>
                  <Button
                    type="button"
                    onClick={() => setDialogOpen(true)}
                    disabled={atLimit}
                    className="shrink-0 rounded-full px-4"
                  >
                    <Plus className="size-4" />
                    {t("select.accounts.addAccount")}
                  </Button>
                </span>
              </TooltipTrigger>
              {atLimit && (
                <TooltipContent>
                  {t("select.accounts.planLimit", { count: maxAccounts })}
                </TooltipContent>
              )}
            </Tooltip>
          </div>
          {!accountsLoaded ? (
            <p className="mt-2 text-center text-sm italic text-muted-foreground">{t("select.accounts.loading")}</p>
          ) : accountsEmpty ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-white/15 bg-white/[0.01] py-14 text-center">
              <p className="text-sm text-muted-foreground">
                {t("select.accounts.noneLinked")}
              </p>
              <Button
                type="button"
                size="sm"
                onClick={() => setDialogOpen(true)}
                className="rounded-full px-4"
              >
                <Plus className="size-4" />
                {t("select.accounts.addAccountBtn")}
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {visibleAccounts.map((a) => (
                <AccountPickCard
                  key={a.id}
                  account={a}
                  planName={t(`pricing.plans.${user?.plan ?? "free"}.name`)}
                  paid={(user?.plan ?? "free") !== "free"}
                  onPick={pickAccount}
                  onRemove={removeAccount}
                />
              ))}
              {!atLimit && (
                <button
                  type="button"
                  onClick={() => setDialogOpen(true)}
                  className="flex min-h-[110px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-white/15 bg-white/[0.01] p-4 text-xs text-neutral-400 transition-colors hover:border-white/30 hover:bg-white/[0.04] hover:text-white"
                >
                  <Plus className="size-5" />
                  <span className="font-medium">{t("select.accounts.addAccount")}</span>
                </button>
              )}
            </div>
          )}
        </section>

        <section className="mt-8 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Layers className="size-4 text-neutral-400" />
              <h2 className="text-lg font-semibold text-white">{t("select.groups.title")}</h2>
              <span className="text-xs text-muted-foreground">{t("select.groups.subtitle")}</span>
            </div>
            {groupsEnabled && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <span tabIndex={groupsAtLimit ? 0 : -1}>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setGroupDialogOpen(true)}
                      disabled={groupsAtLimit}
                      className="shrink-0 rounded-full"
                    >
                      <Plus className="size-3.5" />
                      {t("select.groups.addGroup")}
                    </Button>
                  </span>
                </TooltipTrigger>
                {groupsAtLimit && (
                  <TooltipContent>
                    {t("select.groups.planLimit", { count: maxGroups })}
                  </TooltipContent>
                )}
              </Tooltip>
            )}
          </div>

          {!groupsEnabled ? (
            <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.02] px-5 py-4 text-xs text-muted-foreground">
              <span>{t("select.groups.planGate")}</span>
              <Link to="/pricing" className="font-medium text-white underline-offset-4 hover:underline">
                View plans →
              </Link>
            </div>
          ) : !groupsLoaded ? (
            <p className="mt-2 text-center text-sm italic text-muted-foreground">
              {t("select.accounts.loading")}
            </p>
          ) : groups.length === 0 ? (
            <div className="flex items-center justify-between rounded-2xl border border-dashed border-white/15 bg-white/[0.01] px-5 py-4">
              <p className="text-xs text-muted-foreground">
                {t("select.groups.none")}
              </p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setGroupDialogOpen(true)}
                className="h-7 gap-1 rounded-full px-3 text-xs"
              >
                <Plus className="size-3.5" />
                {t("select.groups.addGroup")}
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {groups.map((g) => (
                <GroupPickCard
                  key={g.id}
                  group={g}
                  onPick={pickGroup}
                  onRemove={removeGroup}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      <AddAccountDialog open={dialogOpen} onOpenChange={setDialogOpen} />
      <CreateGroupDialog
        open={groupDialogOpen}
        onOpenChange={setGroupDialogOpen}
        onCreated={() => void refreshGroups()}
      />
    </div>
  )
}

export default SelectPage