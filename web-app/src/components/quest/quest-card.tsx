import * as React from "react"
import { useTranslation } from "react-i18next"
import { ArrowRight, Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { OrbIcon, GiftIcon } from "@/components/icons"
import { cn } from "@/lib/utils"
import type { QuestCard as QuestCardData } from "@/lib/api/quest"

/** Locale-aware end date: vi → d/M, everything else → M/d. */
function formatEndDate(iso: string | null | undefined, lang: string): string | null {
  if (!iso) return null
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  const day = d.getDate()
  const month = d.getMonth() + 1
  return lang.startsWith("vi") ? `${day}/${month}` : `${month}/${day}`
}

/** Seconds → MM:SS (minutes unbounded, e.g. 123:45). */
function formatMMSS(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  const mm = Math.floor(s / 60)
  const ss = s % 60
  return `${mm}:${ss.toString().padStart(2, "0")}`
}

type Props = {
  quest: QuestCardData
  hasNitro: boolean
  busy: boolean
  /** All concurrency slots are busy — lock this quest's start button. */
  locked: boolean
  /** This quest is waiting in the batch start queue for a free slot. */
  queued?: boolean
  onStart: (questId: string) => void
  /** Fired once when the live countdown reaches the target (quest finished). */
  onComplete: (quest: QuestCardData) => void
  /** Multi-select mode: card becomes a checkbox target instead of a start button. */
  selectMode?: boolean
  selected?: boolean
  onToggleSelect?: (questId: string) => void
}

export function QuestCard({
  quest,
  hasNitro,
  busy,
  locked,
  queued = false,
  onStart,
  onComplete,
  selectMode = false,
  selected = false,
  onToggleSelect,
}: Props) {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage ?? i18n.language

  const endDate = formatEndDate(quest.expires_at, lang)
  const done = quest.completed || quest.claimed
  const running = quest.active

  const [hovered, setHovered] = React.useState(false)
  const [heroErr, setHeroErr] = React.useState(false)
  const [videoErr, setVideoErr] = React.useState(false)
  const [videoReady, setVideoReady] = React.useState(false)
  const videoRef = React.useRef<HTMLVideoElement>(null)
  React.useEffect(() => {
    setHeroErr(false)
  }, [quest.hero_url])
  React.useEffect(() => {
    setVideoErr(false)
    setVideoReady(false)
  }, [quest.video_url])
  React.useEffect(() => {
    const vid = videoRef.current
    if (!vid || !quest.video_url || videoErr) return
    if (hovered) {
      if (vid.readyState >= 2) setVideoReady(true)
      try {
        if (vid.readyState >= 1) vid.currentTime = 0
      } catch {
        // ignore seek before metadata
      }
      void vid.play().catch(() => {})
    } else {
      vid.pause()
    }
  }, [hovered, quest.video_url, videoErr])

  // Live progress: tick locally while running so the bar + countdown move
  // without re-fetching. `seconds_done` from the server is the baseline; we
  // extrapolate forward from when this snapshot arrived. When it reaches the
  // target we optimistically signal completion (server drops it worker-side).
  const [nowSec, setNowSec] = React.useState(() => quest.seconds_done)
  const completedRef = React.useRef(false)
  React.useEffect(() => {
    setNowSec(quest.seconds_done)
    completedRef.current = false
    if (!running || done || quest.seconds_needed <= 0) return
    const started = Date.now()
    const base = quest.seconds_done
    const id = window.setInterval(() => {
      const v = Math.min(quest.seconds_needed, base + (Date.now() - started) / 1000)
      setNowSec(v)
      if (v >= quest.seconds_needed && !completedRef.current) {
        completedRef.current = true
        window.clearInterval(id)
        onComplete(quest)
      }
    }, 1000)
    return () => window.clearInterval(id)
  }, [running, done, quest, onComplete])

  const remaining = Math.max(0, quest.seconds_needed - nowSec)
  const progressPct =
    quest.seconds_needed > 0
      ? Math.min(100, (nowSec / quest.seconds_needed) * 100)
      : 0

  // Reward: Orbs (boosted for Nitro accounts) or a gift when the quest grants a
  // decoration/collectible instead of Orbs.
  const orbs = hasNitro ? (quest.premium_orb_quantity ?? quest.orb_quantity) : quest.orb_quantity
  const hasOrbReward = typeof orbs === "number" && orbs > 0

  const disabledStart = busy || locked || done || running || quest.expired || !quest.supported

  // A quest can be batch-selected only if it's actually startable (not already
  // running/done/expired/unsupported). Selecting toggles it in the parent set.
  const selectable = !done && !running && !quest.expired && quest.supported
  const selectDisabled = selectMode && !selectable
  const handleSelectClick = () => {
    if (selectMode && selectable) onToggleSelect?.(quest.id)
  }

  return (
    <div
      className={cn(
        "group flex min-w-0 flex-col overflow-hidden rounded-2xl border bg-[#111214] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-all duration-300",
        selected ? "border-white/75 ring-1 ring-white/40" : "border-white/[0.09] hover:border-white/25",
        selectMode && selectable && "cursor-pointer hover:border-white/50",
        selectDisabled && "opacity-45",
      )}
      onClick={selectMode ? handleSelectClick : undefined}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      role={selectMode && selectable ? "button" : undefined}
      aria-pressed={selectMode && selectable ? selected : undefined}
    >
      {/* Animated kinetic motion banner (video-style motion even without external video) */}
      <div className="relative h-44 w-full overflow-hidden bg-gradient-to-br from-[#0f172a] via-[#111218] to-[#1e1b4b]">
        <style>{`
          @keyframes questKenBurns {
            0%, 100% { transform: scale(1) translate3d(0, 0, 0); }
            50% { transform: scale(1.08) translate3d(-1.5%, -1.5%, 0); }
          }
          @keyframes questSweep {
            0% { transform: translateX(-120%) skewX(-18deg); }
            100% { transform: translateX(240%) skewX(-18deg); }
          }
          @keyframes questOrbPulse {
            0%, 100% { transform: translate(0, 0) scale(1); opacity: 0.45; }
            50% { transform: translate(18px, -12px) scale(1.18); opacity: 0.8; }
          }
        `}</style>
        {/* Select-mode checkbox overlay — top-left, above the hero. */}
        {selectMode && (
          <div className="absolute left-3 top-3 z-20 rounded-md bg-black/55 p-1 backdrop-blur-sm">
            <Checkbox
              checked={selected}
              disabled={!selectable}
              aria-label={t("autoQuest.card.select", { defaultValue: "Select" })}
            />
          </div>
        )}
        {quest.video_url && !videoErr ? (
          <video
            ref={videoRef}
            src={quest.video_url}
            loop
            muted
            playsInline
            preload="metadata"
            onLoadedData={() => setVideoReady(true)}
            onCanPlay={() => setVideoReady(true)}
            onError={() => {
              setVideoErr(true)
              setVideoReady(false)
            }}
            className={cn(
              "pointer-events-none absolute inset-0 z-[5] h-full w-full object-cover object-center transition-opacity duration-300",
              hovered && videoReady ? "opacity-100" : "opacity-0",
            )}
          />
        ) : null}
        {quest.hero_url && !heroErr ? (
          <img
            src={quest.hero_url}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setHeroErr(true)}
            style={{ animation: "questKenBurns 12s ease-in-out infinite" }}
            className="h-full w-full object-cover object-center will-change-transform"
            loading="lazy"
          />
        ) : (
          <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
            <div
              className="absolute -left-10 -top-10 size-44 rounded-full bg-indigo-500/30 blur-2xl"
              style={{ animation: "questOrbPulse 6s ease-in-out infinite" }}
            />
            <div
              className="absolute -bottom-10 -right-10 size-44 rounded-full bg-sky-500/25 blur-2xl"
              style={{ animation: "questOrbPulse 7.5s ease-in-out 1s infinite" }}
            />
            <div
              className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/10 to-transparent"
              style={{ animation: "questSweep 4.5s ease-in-out infinite" }}
            />
            <OrbIcon className="relative z-10 size-12 text-white/45 transition-transform duration-500 group-hover:scale-110" />
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 z-[6] bg-gradient-to-t from-[#111214] via-[#111214]/45 to-black/15" />

        {/* game logotype — bottom-left */}
        {quest.tile_url ? (
          <img
            src={quest.tile_url}
            alt=""
            referrerPolicy="no-referrer"
            className="absolute bottom-3 left-3 z-10 max-h-9 w-auto max-w-[48%] object-contain object-left drop-shadow-md"
            loading="lazy"
          />
        ) : null}

        {/* running badge — top-right */}
        {running ? (
          <span className="absolute right-3 top-3 z-20 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-emerald-300 uppercase backdrop-blur-md">
            <span className="size-1.5 animate-pulse rounded-full bg-emerald-400" />
            {t("autoQuest.card.running")}
          </span>
        ) : null}

        {/* end date — bottom-right */}
        {endDate ? (
          <span className="absolute bottom-3 right-3 z-10 rounded-md bg-black/55 px-2 py-0.5 text-xs text-white/90 backdrop-blur-sm">
            {t("autoQuest.card.ends", { date: endDate })}
          </span>
        ) : null}
      </div>

      {/* One row: name/publisher (left, truncates) · progress-or-start (middle)
          · reward chip (right). The middle region grows so the bar fills the
          space between the truncated name and the chip. */}
      <div className="flex items-center gap-3 p-4">
        {/* Name block — capped so a long publisher can't starve the bar. */}
        <div className="min-w-0 max-w-[45%] shrink-0">
          <div className="truncate text-base font-semibold">{quest.name}</div>
          {quest.publisher ? (
            <div className="truncate text-xs text-muted-foreground">
              {t("autoQuest.card.promotedBy", { name: quest.publisher })}
            </div>
          ) : null}
        </div>

        {/* Middle: select mode → reward only; running → countdown + bar; idle →
            reward + start. */}
        {selectMode ? (
          <div className="flex flex-1 items-center justify-end">
            <span
              className="flex shrink-0 items-center gap-1.5 text-sm text-muted-foreground"
              title={hasOrbReward ? t("autoQuest.card.orbsTooltip") : t("autoQuest.card.giftTooltip")}
            >
              {hasOrbReward ? (
                <>
                  <OrbIcon className="size-4" />
                  <span className="font-semibold tabular-nums">{orbs}</span>
                </>
              ) : (
                <GiftIcon className="size-4" />
              )}
            </span>
          </div>
        ) : running && !done ? (
          <div className="min-w-0 flex-1">
            <div className="mb-1 text-right font-mono text-xs tabular-nums text-muted-foreground">
              {formatMMSS(remaining)}
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-foreground transition-all duration-1000 ease-linear"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        ) : (
          <div className="flex flex-1 items-center justify-end gap-3">
            {/* reward — plain text + icon, sits left of the start button */}
            <span
              className="flex shrink-0 items-center gap-1.5 text-sm text-muted-foreground"
              title={hasOrbReward ? t("autoQuest.card.orbsTooltip") : t("autoQuest.card.giftTooltip")}
            >
              {hasOrbReward ? (
                <>
                  <OrbIcon className="size-4" />
                  <span className="font-semibold tabular-nums">{orbs}</span>
                </>
              ) : (
                <GiftIcon className="size-4" />
              )}
            </span>

            {queued ? (
              // Waiting for a free concurrency slot — the page drains the queue
              // and starts this quest automatically, so no button here.
              <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-white/5 px-3 py-1.5 text-xs text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" />
                {t("autoQuest.card.queued")}
              </span>
            ) : (
              <Button
                className="h-9 rounded-xl bg-white px-4 text-xs font-semibold text-black transition-all hover:bg-neutral-200 active:scale-[0.97]"
                disabled={disabledStart}
                onClick={() => onStart(quest.id)}
                aria-label={t("autoQuest.card.start")}
              >
                {busy ? (
                  // Spinner inherits the button's text color (dark on the white
                  // primary button), so it stays visible.
                  <Loader2 className="size-4 animate-spin" />
                ) : done ? (
                  t("autoQuest.card.completed")
                ) : (
                  <ArrowRight className="size-4" />
                )}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
