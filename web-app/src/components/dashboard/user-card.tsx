import * as React from "react"
import { Link } from "react-router-dom"
import { CheckIcon, CopyIcon, RefreshCw } from "lucide-react"
import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  AvatarWithDecoration,
  DiscordBadges,
} from "@/components/discord/profile-elements"
import { cn } from "@/lib/utils"
import {
  formatTimestamp,
  serverLimit,
  snowflakeToDate,
} from "@/lib/discord"
import { isPaidPlan, type PlanId } from "@/lib/pricing/data"
import { avatarSrcPair } from "@/lib/discord-avatar"

export type LinkedAccount = {
  id: number
  username: string
  global_name: string | null
  discord_id: string
  avatar: string | null
  premium_type: number | null
  public_flags?: number | null
  avatar_decoration_asset?: string | null
}

function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "?"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function avatarOf(account: LinkedAccount, size = 256) {
  return avatarSrcPair(account.discord_id, account.avatar, undefined, size)
}

function CopyButton({ value }: { value: string }) {
  const { t } = useTranslation()
  const [copied, setCopied] = React.useState(false)
  const onClick = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      /* ignore */
    }
  }
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={t("dashboard.userCard.copyId")}
      title={copied ? t("dashboard.userCard.copied") : t("dashboard.userCard.copyId")}
      className="inline-flex size-6 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-white/10 hover:text-white"
    >
      {copied ? <CheckIcon className="size-3.5 text-emerald-400" /> : <CopyIcon className="size-3.5" />}
    </button>
  )
}

function ServerRingGauge({
  count,
  limit,
  refreshing,
  cooldownLeft,
  onRefresh,
}: {
  count: number
  limit: number
  refreshing: boolean
  cooldownLeft: number
  onRefresh: () => void
}) {
  const { t } = useTranslation()
  const pct = limit > 0 ? Math.min(1, count / limit) : 0
  const r = 34
  const circ = 2 * Math.PI * r
  const offset = circ * (1 - pct)
  const canRefresh = cooldownLeft <= 0 && !refreshing

  return (
    <div className="flex flex-col items-center gap-1.5">
      <button
        type="button"
        onClick={onRefresh}
        disabled={!canRefresh}
        title={
          refreshing
            ? t("dashboard.userCard.refreshing")
            : cooldownLeft > 0
              ? t("dashboard.userCard.refreshIn", { count: cooldownLeft })
              : t("dashboard.userCard.refresh")
        }
        className={cn(
          "group relative flex size-[86px] items-center justify-center rounded-full transition-transform",
          canRefresh ? "cursor-pointer hover:scale-[1.03]" : "cursor-default",
        )}
      >
        <svg viewBox="0 0 84 84" className="size-full -rotate-90">
          <circle
            cx="42"
            cy="42"
            r={r}
            fill="none"
            stroke="rgba(255,255,255,0.1)"
            strokeWidth="6"
          />
          <circle
            cx="42"
            cy="42"
            r={r}
            fill="none"
            stroke="url(#meilysServerRingGrad)"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            className="transition-[stroke-dashoffset] duration-700 ease-out"
          />
          <defs>
            <linearGradient id="meilysServerRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#38bdf8" />
            </linearGradient>
          </defs>
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center leading-tight">
          <span className="font-mono text-base font-bold text-white tabular-nums">
            {count.toLocaleString()}
          </span>
          <span className="font-mono text-[10px] text-neutral-400">
            /{limit.toLocaleString()}
          </span>
        </div>
        {refreshing && (
          <RefreshCw className="absolute right-0 bottom-0 size-3.5 animate-spin text-sky-400" />
        )}
      </button>
      <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] tracking-[0.16em] text-neutral-300 uppercase">
        SERVERS
      </span>
    </div>
  )
}

function PlanBadge({ plan }: { plan: PlanId }) {
  const { t } = useTranslation()
  const paid = isPaidPlan(plan)
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
        paid
          ? "bg-white/15 text-white"
          : "bg-white/5 text-neutral-400",
      )}
    >
      {t(`pricing.plans.${plan}.name`)}
    </span>
  )
}

function nitroInfo(premiumType?: number | null) {
  switch (premiumType) {
    case 2:
      return {
        label: "Nitro Boost",
        color: "text-white",
      }
    case 1:
      return {
        label: "Nitro Classic",
        color: "text-white",
      }
    case 3:
      return {
        label: "Nitro Basic",
        color: "text-white",
      }
    default:
      return {
        label: "Không có Nitro",
        color: "text-neutral-300",
      }
  }
}

export function DashboardUserCard({
  account,
  serverCount,
  plan,
  planExpiresAt,
  running = false,
  refreshing,
  cooldownLeft,
  onRefresh,
  onEditToken,
}: {
  account: LinkedAccount
  serverCount: number
  plan: PlanId
  planExpiresAt?: string | null
  running?: boolean
  refreshing: boolean
  cooldownLeft: number
  onRefresh: () => void
  onEditToken?: () => void
}) {
  const { t } = useTranslation()
  const displayName = account.global_name ?? account.username
  const fallback = initialsOf(displayName)
  const createdDate = snowflakeToDate(account.discord_id)
  const limit = serverLimit(account.premium_type)
  const nitro = nitroInfo(account.premium_type)
  const avPair = avatarOf(account)

  const planExpiryInfo = React.useMemo(() => {
    if (!isPaidPlan(plan)) {
      return { label: "Chưa thuê gói", color: "text-neutral-400" }
    }
    if (!planExpiresAt) {
      return { label: "Vĩnh viễn", color: "text-emerald-400" }
    }
    const expMs = new Date(planExpiresAt).getTime()
    if (!Number.isFinite(expMs)) {
      return { label: "Đang hoạt động", color: "text-emerald-400" }
    }
    const diffDays = Math.ceil((expMs - Date.now()) / 86_400_000)
    const dateStr = formatTimestamp(new Date(expMs)).slice(0, 10)
    if (diffDays <= 0) {
      return { label: `Hết hạn (${dateStr})`, color: "text-red-400" }
    }
    return {
      label: `${dateStr} (còn ${diffDays} ngày)`,
      color: diffDays <= 5 ? "text-amber-400" : "text-emerald-400",
    }
  }, [plan, planExpiresAt])

  return (
    <Card
      data-tour="user-card"
      className="flex h-full flex-col rounded-2xl border-white/[0.09] bg-[#0d0e13]/90 p-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.07)]"
    >
      <div className="flex flex-1 flex-col gap-5 p-6">
        {/* Top Row: Avatar with Decoration Frame + Badges + Name + Thay token */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <AvatarWithDecoration
              src={avPair.src}
              fallbackSrc={avPair.fallbackSrc}
              alt={displayName}
              initials={fallback}
              decorationAsset={account.avatar_decoration_asset}
              status={running ? "online" : "idle"}
              sizePx={72}
              ringBg="#0d0e13"
            />
            <div className="flex min-w-0 flex-col gap-1">
              <DiscordBadges
                publicFlags={account.public_flags}
                premiumType={account.premium_type}
              />
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <span className="truncate text-xl font-bold leading-tight text-white">
                  {displayName}
                </span>
                <PlanBadge plan={plan} />
                {!isPaidPlan(plan) && (
                  <Link
                    to="/pricing"
                    className="text-xs font-medium text-sky-400 hover:underline"
                  >
                    {t("dashboard.userCard.upgrade")}
                  </Link>
                )}
              </div>
              <span className="truncate text-xs text-neutral-400">
                @{account.username}
              </span>
            </div>
          </div>

          {onEditToken && (
            <Button
              type="button"
              size="sm"
              onClick={onEditToken}
              className="h-9 shrink-0 rounded-full bg-white px-4 text-xs font-semibold text-black transition-all hover:bg-neutral-200 active:scale-[0.97]"
            >
              {t("dashboard.settingsCard.editToken", { defaultValue: "Thay token" })}
            </Button>
          )}
        </div>

        <div className="h-px w-full bg-white/[0.08]" />

        {/* Bottom Row: User ID + Nitro (row 1), Plan Expiry + Created Date (row 2) on left & Server Gauge on right */}
        <div className="grid grid-cols-1 items-center gap-5 sm:grid-cols-[1fr_auto]">
          <div className="flex min-w-0 flex-col gap-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-6">
              <div>
                <div className="font-mono text-[10px] tracking-[0.16em] text-neutral-400 uppercase">
                  USER ID
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 font-mono text-sm font-medium text-white">
                  <span className="truncate">{account.discord_id}</span>
                  <CopyButton value={account.discord_id} />
                </div>
              </div>
              <div>
                <div className="font-mono text-[10px] tracking-[0.16em] text-neutral-400 uppercase">
                  TRẠNG THÁI NITRO
                </div>
                <div className={cn("mt-0.5 text-sm font-semibold", nitro.color)}>
                  {nitro.label}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-white/[0.06] pt-3 sm:grid-cols-2 sm:gap-6">
              <div>
                <div className="font-mono text-[10px] tracking-[0.16em] text-neutral-400 uppercase">
                  HẠN PLAN ĐANG THUÊ
                </div>
                <div className={cn("mt-0.5 font-mono text-xs font-semibold", planExpiryInfo.color)}>
                  {planExpiryInfo.label}
                </div>
              </div>
              <div>
                <div className="font-mono text-[10px] tracking-[0.16em] text-neutral-400 uppercase">
                  {t("dashboard.userCard.accountCreated")}
                </div>
                <div className="mt-0.5 font-mono text-xs text-neutral-300">
                  {formatTimestamp(createdDate)}
                </div>
              </div>
            </div>
          </div>

          <div className="justify-self-center sm:justify-self-end sm:border-l sm:border-white/[0.06] sm:pl-5">
            <ServerRingGauge
              count={serverCount}
              limit={limit}
              refreshing={refreshing}
              cooldownLeft={cooldownLeft}
              onRefresh={onRefresh}
            />
          </div>
        </div>
      </div>
    </Card>
  )
}
