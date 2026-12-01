import * as React from "react"
import { useTranslation } from "react-i18next"
import { ArrowLeft } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { VoiceGuild } from "@/lib/api/voice"
import { ServerTile } from "@/components/voice/server-tile"

type RecentMap = Record<string, { count: number; lastSeenAt: number }>

function sortGuilds(list: VoiceGuild[]): VoiceGuild[] {
  return [...list].sort((a, b) => {
    if (a.in_voice !== b.in_voice) return a.in_voice ? -1 : 1
    // Group voice: more mutual bots first. Account voice omits the field.
    const ma = a.mutual_bots ?? 0
    const mb = b.mutual_bots ?? 0
    if (ma !== mb) return mb - ma
    return a.name.localeCompare(b.name, undefined, { sensitivity: "base" })
  })
}

function sortGuildsWithRecent(
  list: VoiceGuild[],
  recent: RecentMap,
): { priority: VoiceGuild[]; rest: VoiceGuild[] } {
  const priority: VoiceGuild[] = []
  const rest: VoiceGuild[] = []
  for (const g of list) {
    if (recent[g.id]) priority.push(g)
    else rest.push(g)
  }
  priority.sort((a, b) => {
    const ea = recent[a.id]
    const eb = recent[b.id]
    if (eb.count !== ea.count) return eb.count - ea.count
    return eb.lastSeenAt - ea.lastSeenAt
  })
  return { priority, rest: sortGuilds(rest) }
}

function filterGuilds(list: VoiceGuild[], query: string): VoiceGuild[] {
  const q = query.trim().toLowerCase()
  if (!q) return list
  return list.filter(
    (g) => g.name.toLowerCase().includes(q) || g.id.toLowerCase().includes(q),
  )
}

/** Full-page selector (before a server is picked). */
export function ServerSelectorFull({
  guilds,
  onPick,
  recent = {},
}: {
  guilds: VoiceGuild[]
  onPick: (g: VoiceGuild) => void
  recent?: RecentMap
}) {
  const { t } = useTranslation()
  const [query, setQuery] = React.useState("")

  const filtered = React.useMemo(
    () => filterGuilds(guilds, query),
    [guilds, query],
  )
  const { priority, rest } = React.useMemo(
    () => sortGuildsWithRecent(filtered, recent),
    [filtered, recent],
  )

  const gridCls =
    "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5"

  const inVoiceCount = React.useMemo(
    () => guilds.filter((g) => g.in_voice).length,
    [guilds],
  )

  return (
    <div className="min-w-0 rounded-2xl border border-white/[0.09] bg-[#0d0e13]/90 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.07)] sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="text-sm font-semibold text-white">
            Chọn máy chủ Discord
          </span>
          <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[11px] text-neutral-300 tabular-nums">
            {guilds.length} servers{inVoiceCount > 0 ? ` · ${inVoiceCount} đang treo` : ""}
          </span>
        </div>
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("voiceCamping.selector.searchPlaceholder")}
          className="h-9 max-w-xs rounded-xl border-white/10 bg-[#121318] text-xs"
        />
      </div>
      {filtered.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">
          {query
            ? t("voiceCamping.selector.noMatches")
            : t("voiceCamping.selector.emptyGuilds")}
        </p>
      ) : (
        <div className="flex flex-col gap-6">
          {priority.length > 0 ? (
            <div>
              <div className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                {t("voiceCamping.selector.recent")}
              </div>
              <div className={gridCls}>
                {priority.map((g) => (
                  <ServerTile
                    key={g.id}
                    guild={g}
                    onClick={() => onPick(g)}
                    labelInVoice={t("voiceCamping.state.inVoice")}
                    labelIdle={t("voiceCamping.state.idle")}
                    // recentLabel={t("voiceCamping.state.recent")}
                    recent
                  />
                ))}
              </div>
            </div>
          ) : null}
          {rest.length > 0 ? (
            <div className={priority.length > 0 ? "border-t border-white/10 pt-6" : undefined}>
            <div className={gridCls}>
              {rest.map((g) => (
                <ServerTile
                  key={g.id}
                  guild={g}
                  onClick={() => onPick(g)}
                  labelInVoice={t("voiceCamping.state.inVoice")}
                  labelIdle={t("voiceCamping.state.idle")}
                />
              ))}
            </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}

/** Compact selector shown at the bottom after a server is picked. */
export function ServerSelectorCompact({
  guilds,
  activeGuildId,
  onPick,
  onBack,
}: {
  guilds: VoiceGuild[]
  activeGuildId: string | null
  onPick: (g: VoiceGuild) => void
  onBack: () => void
}) {
  const { t } = useTranslation()
  const [query, setQuery] = React.useState("")

  const filtered = React.useMemo(
    () => filterGuilds(guilds, query),
    [guilds, query],
  )
  const onlineVoice = React.useMemo(
    () =>
      filtered
        .filter((g) => g.in_voice)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [filtered],
  )
  const idle = React.useMemo(
    () =>
      filtered
        .filter((g) => !g.in_voice)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [filtered],
  )
  const IDLE_CAP = 14 * 3
  const idleVisible = idle.slice(0, IDLE_CAP - (idle.length > IDLE_CAP ? 1 : 0))
  const idleOverflow = idle.length - idleVisible.length

  return (
    <div className="min-w-0 rounded-2xl border border-white/10 bg-white/[0.02] p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-1"
          onClick={onBack}
        >
          <ArrowLeft className="size-4" />
          {t("voiceCamping.selector.backToPicker")}
        </Button>
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("voiceCamping.selector.searchPlaceholder")}
          className="max-w-xs"
        />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <div className="min-w-0">
          <div className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            {t("voiceCamping.selector.onlineVoice")}
          </div>
          {onlineVoice.length === 0 ? (
            <p className="py-6 text-center text-sm italic text-muted-foreground/70">
              {t("voiceCamping.selector.noOnlineVoice")}
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {onlineVoice.map((g) => (
                <ServerTile
                  key={g.id}
                  guild={g}
                  onClick={() => onPick(g)}
                  variant="compact"
                  labelInVoice={t("voiceCamping.state.inVoice")}
                  labelIdle={t("voiceCamping.state.idle")}
                  selected={activeGuildId === g.id}
                />
              ))}
            </div>
          )}
        </div>
        <div className="min-w-0">
          <div className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            {t("voiceCamping.selector.idle")}
          </div>
          {idle.length === 0 ? (
            <p className="py-6 text-center text-sm italic text-muted-foreground/70">
              {t("voiceCamping.selector.noIdle")}
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {idleVisible.map((g) => (
                <ServerTile
                  key={g.id}
                  guild={g}
                  onClick={() => onPick(g)}
                  variant="avatar"
                  labelInVoice={t("voiceCamping.state.inVoice")}
                  labelIdle={t("voiceCamping.state.idle")}
                  selected={activeGuildId === g.id}
                />
              ))}
              {idleOverflow > 0 ? (
                <span
                  className="flex size-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-xs font-semibold text-muted-foreground"
                  title={t("voiceCamping.selector.overflowCount", { count: idleOverflow })}
                >
                  +{idleOverflow}
                </span>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
