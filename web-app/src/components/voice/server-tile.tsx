import { cn } from "@/lib/utils"
import type { VoiceGuild } from "@/lib/api/voice"

type Variant = "full" | "compact" | "avatar"

export type ServerTileProps = {
  guild: VoiceGuild
  onClick?: () => void
  variant?: Variant
  labelInVoice: string
  labelIdle: string
  selected?: boolean
  recent?: boolean
  recentLabel?: string
}

function InitialsFallback({ name }: { name: string }) {
  const letter = (name || "?").trim().charAt(0).toUpperCase() || "?"
  return (
    <span className="flex size-full items-center justify-center rounded-full bg-white/10 text-sm font-semibold text-muted-foreground">
      {letter}
    </span>
  )
}

export function ServerTile({
  guild,
  onClick,
  variant = "full",
  labelInVoice,
  labelIdle,
  selected,
  recent,
  recentLabel,
}: ServerTileProps) {
  const stateLabel = guild.in_voice ? labelInVoice : labelIdle
  const stateColor = guild.in_voice ? "text-emerald-400" : "text-muted-foreground"

  const mutualBots = guild.mutual_bots

  if (variant === "avatar") {
    return (
      <button
        type="button"
        onClick={onClick}
        title={
          mutualBots !== undefined
            ? `${guild.name}\n${stateLabel}\n${mutualBots} bots\nid ${guild.id}`
            : `${guild.name}\n${stateLabel}\nid ${guild.id}`
        }
        className={cn(
          "relative flex size-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] transition-colors hover:border-white/30 hover:bg-white/10",
          selected && "ring-2 ring-white",
        )}
      >
        {guild.icon_url ? (
          <img
            src={guild.icon_url}
            alt=""
            className="size-full rounded-full object-cover"
          />
        ) : (
          <InitialsFallback name={guild.name} />
        )}
        {mutualBots !== undefined && mutualBots > 0 ? (
          <span className="absolute -bottom-1 -right-1 flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-semibold leading-none text-primary-foreground">
            {mutualBots}
          </span>
        ) : null}
      </button>
    )
  }

  const compact = variant === "compact"

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group flex w-full cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all duration-200 active:scale-[0.98]",
        guild.in_voice
          ? "border-emerald-500/35 bg-emerald-500/[0.06] hover:border-emerald-400/55 hover:bg-emerald-500/[0.1]"
          : "border-white/10 bg-[#121318] hover:border-white/25 hover:bg-white/[0.06]",
        selected && "ring-1 ring-white/60",
      )}
    >
      <span className={cn("relative shrink-0", compact ? "size-9" : "size-11")}>
        {guild.icon_url ? (
          <img
            src={guild.icon_url}
            alt=""
            className="size-full rounded-full object-cover"
          />
        ) : (
          <InitialsFallback name={guild.name} />
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex items-center gap-2 truncate text-sm font-medium">
          <span className="truncate">{guild.name}</span>
          <span className={cn("text-xs shrink-0", stateColor)}>· {stateLabel}</span>
          {mutualBots !== undefined ? (
            <span className="shrink-0 rounded-full border border-primary/30 bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">
              {mutualBots} bots
            </span>
          ) : null}
          {recent && recentLabel ? (
            <span className="shrink-0 rounded-full border border-white/15 bg-white/[0.06] px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              {recentLabel}
            </span>
          ) : null}
        </span>
        <span className="truncate text-xs text-muted-foreground/70 font-mono">
          ID: {guild.id}
        </span>
      </span>
    </button>
  )
}
