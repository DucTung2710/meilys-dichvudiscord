import * as React from "react"
import { Link } from "react-router-dom"
import { useTranslation } from "react-i18next"
import useEmblaCarousel from "embla-carousel-react"
import { ArrowRight, Check } from "lucide-react"

import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Segmented } from "@/components/presence/segmented"
import { RichPreview } from "@/components/presence/config-grid"
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { scopeBase, useScope } from "@/lib/scope/scope-context"
import type { PresenceMode } from "@/lib/api/presence"

/** Fired by the onboarding tour to auto-slide the carousel one full loop. */
export const FEATURES_DEMO_EVENT = "meilys:features-demo"

export interface RichConfigOption {
  id: number
  name: string
  data: Record<string, unknown>
}

export interface RecentVoice {
  id: string
  name: string
  icon_url?: string | null
  /** Currently camped in this guild right now. */
  camped: boolean
}

export interface QuestItem {
  id: string
  name: string
  seconds_done: number
  seconds_needed: number
  /** Currently being auto-completed by the worker. */
  active: boolean
}

export interface FeaturesGridProps {
  presenceMode: PresenceMode
  presenceBusy: boolean
  richConfigs: RichConfigOption[]
  presenceStaticId: number | null
  onPresenceMode: (mode: PresenceMode) => void
  onSelectStatic: (configId: number) => void
  recentVoices: RecentVoice[]
  quests: QuestItem[]
}

// The card fills its slide wrapper; the wrapper owns the carousel sizing.
const CARD_CLS = "h-full w-full"

// Slide wrapper: fixed flex-basis on mobile with LEFT padding on EVERY slide
// for the gap (embla's loop transform drops CSS `gap`; and `first:pl-0` would
// leave no gap at the wrap seam, where the last card sits left of the first).
// The container cancels the leading slide's padding with `-ml-4`. From `sm:` up
// it's a plain grid cell.
const SLIDE_CLS =
  "min-w-0 flex-[0_0_82%] pl-4 sm:flex-none sm:basis-auto sm:pl-0"

function FeatureCard({
  title,
  active,
  status,
  footer,
  dimmed,
  className,
  children,
}: {
  title: string
  active: boolean
  status: string
  footer: React.ReactNode
  dimmed?: boolean
  className?: string
  children: React.ReactNode
}) {
  return (
    <Card
      className={cn(
        "group flex flex-col border-white/[0.08] bg-[#0d0e13]/85 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-all duration-300 hover:border-white/[0.16] hover:bg-[#111319]",
        dimmed && "opacity-60",
        className,
      )}
    >
      <div className="flex flex-col gap-3">
        <span className="font-heading text-base font-semibold leading-none">
          {title}
        </span>
        {children}
      </div>

      <div className="mt-auto flex items-center justify-between gap-2 border-t border-border/50 pt-4">
        <div className="flex min-w-0 items-center gap-1.5">
          <span
            className={cn(
              "size-2 shrink-0 rounded-full",
              active ? "bg-emerald-500" : "bg-muted-foreground/35",
            )}
          />
          <span className="truncate text-xs font-medium text-muted-foreground">
            {status}
          </span>
        </div>
        {footer}
      </div>
    </Card>
  )
}

function ConfigureLink({ url }: { url: string }) {
  const { t } = useTranslation()
  return (
    <Button
      asChild
      variant="ghost"
      size="sm"
      className="h-8 shrink-0 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
    >
      <Link to={url}>
        {t("dashboard.features.configure")}
        <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
      </Link>
    </Button>
  )
}

// --- The four feature cards, each its own component. -------------------------

function PresenceCard({
  presenceMode,
  presenceBusy,
  richConfigs,
  presenceStaticId,
  onPresenceMode,
  onSelectStatic,
  previewConfig,
}: {
  presenceMode: PresenceMode
  presenceBusy: boolean
  richConfigs: RichConfigOption[]
  presenceStaticId: number | null
  onPresenceMode: (mode: PresenceMode) => void
  onSelectStatic: (configId: number) => void
  previewConfig: RichConfigOption | null
}) {
  const { t } = useTranslation()
  const base = scopeBase(useScope())
  const canSelectStatic = richConfigs.length > 0
  const [staticOpen, setStaticOpen] = React.useState(false)

  const modeOptions = React.useMemo(
    () => [
      { value: "off" as PresenceMode, label: t("presence.modes.off") },
      { value: "loop" as PresenceMode, label: t("presence.modes.loop") },
      { value: "random" as PresenceMode, label: t("presence.modes.random") },
      { value: "static" as PresenceMode, label: t("presence.modes.static") },
    ],
    [t],
  )

  const segmented = (
    <div className={cn(presenceBusy && "pointer-events-none opacity-60")}>
      <Segmented
        options={modeOptions}
        value={presenceMode}
        onChange={(m) => {
          if (m === "static") setStaticOpen(true)
          else onPresenceMode(m)
        }}
        disabledValues={canSelectStatic ? undefined : ["static"]}
      />
    </div>
  )

  return (
    <FeatureCard
      className={CARD_CLS}
      title={t("dashboard.features.presence.title")}
      active={presenceMode !== "off"}
      status={
        presenceMode !== "off"
          ? t(`dashboard.features.presence.active.${presenceMode}`)
          : t("dashboard.features.presence.inactive")
      }
      footer={<ConfigureLink url={`${base}/presence/rich-presence`} />}
    >
      <Popover open={staticOpen} onOpenChange={setStaticOpen}>
        <PopoverAnchor asChild>{segmented}</PopoverAnchor>
        <PopoverContent align="start" className="w-56 gap-1 p-1.5">
            <span className="px-2 py-1 text-xs font-medium text-muted-foreground">
              {t("dashboard.features.presence.pickConfig")}
            </span>
            <div className="flex max-h-52 flex-col overflow-y-auto">
              {richConfigs.map((c) => {
                const selected =
                  presenceMode === "static" && presenceStaticId === c.id
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      onSelectStatic(c.id)
                      setStaticOpen(false)
                    }}
                    className={cn(
                      "flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors hover:bg-accent/50",
                      selected && "bg-accent/40",
                    )}
                  >
                    <span className="min-w-0 flex-1 truncate">{c.name}</span>
                    {selected && (
                      <Check className="size-3.5 shrink-0 text-emerald-500" />
                    )}
                  </button>
                )
              })}
            </div>
        </PopoverContent>
      </Popover>

      {previewConfig && (
        <div className="pointer-events-none mt-1">
          <RichPreview data={previewConfig.data} />
        </div>
      )}
    </FeatureCard>
  )
}

function VoiceCard({ recentVoices }: { recentVoices: RecentVoice[] }) {
  const { t } = useTranslation()
  const base = scopeBase(useScope())
  const campedCount = recentVoices.filter((v) => v.camped).length
  return (
    <FeatureCard
      className={CARD_CLS}
      title={t("dashboard.features.voice.title")}
      active={campedCount > 0}
      status={
        campedCount > 0
          ? t("dashboard.features.voice.active")
          : t("dashboard.features.voice.inactive")
      }
      footer={<ConfigureLink url={`${base}/voice/voice-camping`} />}
    >
      {recentVoices.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {t("dashboard.features.voice.noRecent")}
        </p>
      ) : (
        <div className="flex max-h-28 flex-col gap-1.5 overflow-y-auto">
          {recentVoices.map((v) => (
            <Link
              key={v.id}
              to={`${base}/voice/voice-camping?guild=${encodeURIComponent(v.id)}`}
              className="flex items-center gap-2 rounded-lg border border-white/5 bg-white/[0.02] px-2 py-1.5 transition-colors hover:bg-white/[0.06] hover:border-white/10 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              {v.icon_url ? (
                <img
                  src={v.icon_url}
                  alt=""
                  className="size-6 shrink-0 rounded-full object-cover"
                />
              ) : (
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-[10px] font-semibold uppercase text-muted-foreground">
                  {v.name.slice(0, 2)}
                </span>
              )}
              <span className="min-w-0 flex-1 truncate text-xs font-medium">
                {v.name}
              </span>
              {v.camped && (
                <span
                  className="size-2 shrink-0 rounded-full bg-emerald-500"
                  title={t("dashboard.features.voice.active")}
                />
              )}
            </Link>
          ))}
        </div>
      )}
    </FeatureCard>
  )
}

function QuestCard({ quests }: { quests: QuestItem[] }) {
  const { t } = useTranslation()
  const base = scopeBase(useScope())
  const runningQuestCount = quests.filter((q) => q.active).length
  return (
    <FeatureCard
      className={CARD_CLS}
      title={t("dashboard.features.quest.title")}
      active={runningQuestCount > 0}
      status={
        runningQuestCount > 0
          ? t("dashboard.features.quest.active", { count: runningQuestCount })
          : t("dashboard.features.quest.inactive")
      }
      footer={<ConfigureLink url={`${base}/miscellaneous/auto-quest`} />}
    >
      {quests.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {t("dashboard.features.quest.none")}
        </p>
      ) : (
        <div className="flex max-h-28 flex-col gap-2 overflow-y-auto">
          {quests.map((q) => {
            const pct =
              q.seconds_needed > 0
                ? Math.min(
                    100,
                    Math.round((q.seconds_done / q.seconds_needed) * 100),
                  )
                : 0
            return (
              <div key={q.id} className="flex flex-col gap-1">
                <div className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      "size-1.5 shrink-0 rounded-full",
                      q.active ? "bg-emerald-500" : "bg-muted-foreground/35",
                    )}
                  />
                  <span className="min-w-0 flex-1 truncate text-xs font-medium">
                    {q.name}
                  </span>
                  <span className="shrink-0 text-[10px] tabular-nums text-muted-foreground">
                    {pct}%
                  </span>
                </div>
                <div className="h-1 overflow-hidden rounded-full bg-white/10">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all",
                      q.active ? "bg-emerald-500" : "bg-muted-foreground/40",
                    )}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      )}
    </FeatureCard>
  )
}

export function FeaturesGrid(props: FeaturesGridProps) {
  const {
    presenceMode,
    presenceBusy,
    richConfigs,
    presenceStaticId,
    onPresenceMode,
    onSelectStatic,
    recentVoices,
    quests,
  } = props

  // Fill the Rich Presence card with a compact preview of the presence that's
  // actually showing right now. Static → the pinned config; loop/random → the
  // first config in the rotation. Off → nothing.
  const previewConfig = React.useMemo(() => {
    if (presenceMode === "off" || richConfigs.length === 0) return null
    if (presenceMode === "static") {
      return (
        richConfigs.find((c) => c.id === presenceStaticId) ??
        richConfigs[0] ??
        null
      )
    }
    return richConfigs[0] ?? null
  }, [presenceMode, presenceStaticId, richConfigs])

  // Embla powers an infinite-loop carousel on mobile; it's disabled from `sm:`
  // up (`active: false` per breakpoint) so the container falls back to a plain
  // CSS grid. Loop is transform-based (slides are repositioned, not cloned) so
  // there's no duplicate Popover and no scroll-jump jank.
  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: true,
    align: "center",
    containScroll: false,
    breakpoints: { "(min-width: 640px)": { active: false } },
  })

  // Onboarding tour: advance through every card once, then return to the first.
  React.useEffect(() => {
    const run = () => {
      if (!emblaApi) return
      const total = emblaApi.scrollSnapList().length
      if (total <= 1) return
      let i = 1
      const step = () => {
        if (!emblaApi) return
        if (i < total) {
          emblaApi.scrollTo(i)
          i += 1
          window.setTimeout(step, 850)
        } else {
          window.setTimeout(() => emblaApi.scrollTo(0), 850)
        }
      }
      window.setTimeout(step, 300)
    }
    window.addEventListener(FEATURES_DEMO_EVENT, run)
    return () => window.removeEventListener(FEATURES_DEMO_EVENT, run)
  }, [emblaApi])

  return (
    <div
      ref={emblaRef}
      data-tour="features-grid"
      className="-mx-4 overflow-hidden px-4 sm:mx-0 sm:overflow-visible sm:px-0"
    >
      <div className="-ml-4 flex sm:ml-0 sm:grid sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
        <div className={SLIDE_CLS}>
          <VoiceCard recentVoices={recentVoices} />
        </div>
        <div className={SLIDE_CLS}>
          <QuestCard quests={quests} />
        </div>
        <div className={SLIDE_CLS}>
          <PresenceCard
            presenceMode={presenceMode}
            presenceBusy={presenceBusy}
            richConfigs={richConfigs}
            presenceStaticId={presenceStaticId}
            onPresenceMode={onPresenceMode}
            onSelectStatic={onSelectStatic}
            previewConfig={previewConfig}
          />
        </div>
      </div>
    </div>
  )
}
