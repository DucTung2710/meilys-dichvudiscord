import * as React from "react"
import { ImageOff } from "lucide-react"
import { useTranslation } from "react-i18next"

import {
  DiscordPlayingIcon,
  DiscordWatchingIcon,
} from "@/components/icons/discord-activity"
import type { PresenceConfig } from "@/lib/api/presence"
import { applyField } from "@/lib/fonts"
import { expand, hasLiveToken, type PlaceholderCtx } from "@/lib/placeholders"
import { useAuth } from "@/lib/auth/context"
import {
  ACTIVITY_OPTIONS,
  type ActivityType,
} from "@/components/presence/rich-form"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

interface Props {
  config: PresenceConfig | null
  // Editor previews keep buttons inert (disabled). The landing marquee opts in
  // to real anchors so its CTA buttons navigate to `metadata.button_urls`.
  clickableButtons?: boolean
}

type Dict = Record<string, unknown>

function s(v: unknown): string {
  return typeof v === "string" ? v : ""
}

export function detectStreamPlatform(name: string, url: string): string | null {
  const hay = `${name} ${url}`.toLowerCase()
  if (hay.includes("youtube") || hay.includes("youtu.be")) return "YouTube"
  if (hay.includes("twitch")) return "Twitch"
  if (hay.includes("kick.com")) return "Kick"
  return null
}

export function activityHeader(
  t: any,
  type: ActivityType,
  name: string,
  url: string
): string {
  if (type === 0) return "Playing"
  if (type === 1) {
    const platform = detectStreamPlatform(name, url)
    return platform ? `Streaming ${platform}` : "Streaming"
  }
  if (type === 2) {
    const isSpotify = name.toLowerCase() === "spotify"
    return isSpotify ? "Listening to Spotify" : `Listening to ${name}`
  }
  if (type === 3) return `Watching ${name}`
  if (type === 5) return `Competing in ${name}`

  const opt = ACTIVITY_OPTIONS.find((o) => o.value === type)
  const verb = t(`presence.activityOptions.${type}.verb`, {
    defaultValue: opt?.verb ?? "Playing",
  })
  return verb
}

function useElapsed(
  startMs: number | null,
  endMs: number | null
): string | null {
  const { t } = useTranslation()
  const [now, setNow] = React.useState(() => Date.now())
  React.useEffect(() => {
    if (startMs === null && endMs === null) return
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [startMs, endMs])

  if (endMs !== null) {
    const remaining = formatDuration(Math.max(0, endMs - now))
    return t("presence.preview.left", {
      duration: remaining,
      defaultValue: `${remaining} left`,
    })
  }
  if (startMs !== null) {
    const elapsed = formatDuration(Math.max(0, now - startMs))
    return t("presence.preview.elapsed", {
      duration: elapsed,
      defaultValue: `${elapsed} elapsed`,
    })
  }
  return null
}

function useMusicProgress(startMs: number | null, endMs: number | null) {
  const [now, setNow] = React.useState(() => Date.now())

  React.useEffect(() => {
    if (startMs === null || endMs === null) return
    const id = window.setInterval(() => setNow(Date.now()), 500)
    return () => window.clearInterval(id)
  }, [startMs, endMs])

  if (startMs === null || endMs === null) return null

  const total = Math.max(0, endMs - startMs)
  const current = Math.min(total, Math.max(0, now - startMs))
  const percent = total > 0 ? (current / total) * 100 : 0

  return {
    currentStr: formatMusicDuration(current),
    totalStr: formatMusicDuration(total),
    percent,
  }
}

function formatMusicDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000)
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${s.toString().padStart(2, "0")}`
}

function PreviewImage({
  src,
  alt,
  className,
}: {
  src: string
  alt: string
  className?: string
}) {
  const [failed, setFailed] = React.useState(false)
  React.useEffect(() => setFailed(false), [src])

  if (!src || failed) {
    return (
      <div
        className={
          "flex items-center justify-center bg-white/5 text-white/30 " +
          (className ?? "size-16 rounded-lg")
        }
      >
        <ImageOff className="size-1/3" />
      </div>
    )
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      className={(className ?? "size-16 rounded-lg") + " object-cover"}
      onError={() => setFailed(true)}
    />
  )
}

// Discord-styled hover bubble. Renders the shadcn Tooltip only when there is
// actual text to show — an image with no `large_text`/`small_text` set stays
// silent instead of surfacing the ugly browser-default `title` tooltip.
function ImageHover({
  text,
  children,
  side = "top",
}: {
  text: string
  children: React.ReactElement
  side?: "top" | "bottom" | "left" | "right"
}) {
  if (!text) return children
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent
        side={side}
        sideOffset={8}
        className="max-w-[240px] rounded-[4px] border-0 bg-[#111214] px-2 py-1 text-[13px] font-medium text-white shadow-[0_2px_10px_0_rgba(0,0,0,0.4)] [&_svg]:bg-[#111214] [&_svg]:fill-[#111214]"
      >
        {text}
      </TooltipContent>
    </Tooltip>
  )
}

function formatDuration(ms: number): string {
  const total = Math.floor(ms / 1000)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const sec = total % 60
  const pad = (n: number) => n.toString().padStart(2, "0")
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`
}

export function RpcPreview({ config, clickableButtons = false }: Props) {
  const { t } = useTranslation()
  const { discordProfile, user } = useAuth()
  const data = (config?.data ?? {}) as Dict

  // Placeholder expansion mirrors the worker (expand → font). Live tokens
  // ({time}, {clock}, {uptime}, …) tick once a second so the preview animates
  // just like the running selfbot. `{cpu}`/`{ram}`/`{temp}` show sample values
  // the browser can't know — the real bot substitutes live readings.
  const mountRef = React.useRef(Date.now())
  const [nowMs, setNowMs] = React.useState(() => Date.now())
  const placeholderCtx = React.useMemo<PlaceholderCtx>(
    () => ({
      username: discordProfile?.username ?? user?.username ?? "user",
      displayName:
        discordProfile?.global_name ??
        discordProfile?.username ??
        user?.username ??
        "user",
      userId: discordProfile?.id ?? user?.discord_id ?? "000000000000000000",
      tz: null,
      tempUnit: "C",
      uptimeSec: Math.floor((nowMs - mountRef.current) / 1000),
    }),
    [discordProfile, user, nowMs]
  )
  const anyLiveToken = React.useMemo(() => {
    const d = (config?.data ?? {}) as Dict
    const assets = (d.assets ?? {}) as Dict
    const parts = [
      s(d.name),
      s(d.details),
      s(d.state),
      s(assets.large_text),
      s(assets.small_text),
      ...(Array.isArray(d.buttons) ? d.buttons.map((b) => s(b)) : []),
    ]
    return parts.some((p) => hasLiveToken(p))
  }, [config])
  React.useEffect(() => {
    if (!anyLiveToken) return
    const id = window.setInterval(() => setNowMs(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [anyLiveToken])
  const timestamps = (data.timestamps ?? {}) as Dict
  const rawStartMs =
    typeof timestamps.start === "number" ? timestamps.start : null
  const rawEndMs = typeof timestamps.end === "number" ? timestamps.end : null
  // Repeat: mirror the worker by re-anchoring the [start, end] window onto now,
  // looping the elapsed offset so the preview timer counts up and restarts. Re-
  // anchor once per cycle (when the window elapses) via `cycle` so it loops live.
  const isRepeat =
    timestamps.repeat === true &&
    rawStartMs !== null &&
    rawEndMs !== null &&
    rawEndMs > rawStartMs
  const [cycle, setCycle] = React.useState(0)
  React.useEffect(() => {
    if (!isRepeat || rawStartMs === null || rawEndMs === null) return
    const span = rawEndMs - rawStartMs
    const now = Date.now()
    const remaining = span - (((now - rawStartMs) % span + span) % span)
    const id = window.setTimeout(() => setCycle((c) => c + 1), remaining + 50)
    return () => window.clearTimeout(id)
  }, [isRepeat, rawStartMs, rawEndMs, cycle])
  const { startMs, endMs } = React.useMemo(() => {
    if (isRepeat && rawStartMs !== null && rawEndMs !== null) {
      const span = rawEndMs - rawStartMs
      const now = Date.now()
      const offset = ((now - rawStartMs) % span + span) % span
      return { startMs: now - offset, endMs: now - offset + span }
    }
    return { startMs: rawStartMs, endMs: rawEndMs }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRepeat, rawStartMs, rawEndMs, cycle])

  const isStreaming = data.type === 1
  // Music progress bar is Listening-with-both-timestamps only. Listening with
  // just `start` (no end) should fall through to the elapsed row like Playing —
  // otherwise the preview shows nothing.
  const isMusic = data.type === 2 && startMs !== null && endMs !== null
  const musicProgress = useMusicProgress(
    isMusic ? startMs : null,
    isMusic ? endMs : null
  )
  // Streaming never shows a timer in Discord's real client — skip the interval too.
  const elapsed = useElapsed(
    !isMusic && !isStreaming ? startMs : null,
    !isMusic && !isStreaming ? endMs : null
  )

  if (!config) {
    return (
      <div className="flex min-h-[160px] items-center justify-center rounded-xl border border-dashed border-muted-foreground/30 bg-card/30 p-6 text-center text-xs text-muted-foreground">
        {t("presence.preview.placeholder", {
          defaultValue: "Configure rich presence to see details",
        })}
      </div>
    )
  }

  const type = ((): ActivityType => {
    const tVal = data.type
    return tVal === 0 || tVal === 2 || tVal === 3 || tVal === 5 ? tVal : 1
  })()
  const font = typeof data.font === "string" ? data.font : "Default"
  const fontButton = typeof data.font_button === "string" ? data.font_button : "Default"
  // Worker order: expand placeholders first, then apply the font transform.
  const ph = (v: string) => expand(v, placeholderCtx, new Date(nowMs))
  const f = (v: string) => applyField(font, ph(v))
  const fBtn = (v: string) => applyField(fontButton, ph(v))
  // The `name` is system-controlled for some activities (Spotify → "Spotify",
  // Watching YouTube → "YouTube", Streaming → platform), so the user font must
  // not mangle it. Mirrors the worker's `name_is_locked`.
  const nameStr = s(data.name)
  const nameLocked =
    data.id === "spotify:1" ||
    data.type === 1 ||
    (data.type === 3 && nameStr.toLowerCase() === "youtube")
  const rawName =
    (nameLocked ? nameStr : f(nameStr)) ||
    t("presence.preview.fallbackName", { defaultValue: "Custom Activity" })
  const rawDetails = f(s(data.details))
  const state = f(s(data.state))
  // Streaming (type 1) puts the *platform* in the header, so its `name` still
  // needs a body slot — details wins, name falls back when details is empty.
  // Watching/Listening/Competing (2/3/5) already surface `name` in the header
  // verb ("Watching X"), so their bold slot becomes `details` and the name is
  // not repeated. Playing (0) keeps `name` bold with `details` beneath.
  const isStreamingType = data.type === 1
  const nameInHeader =
    data.type === 2 || data.type === 3 || data.type === 5
  const bodyTitle = isStreamingType
    ? rawDetails || rawName
    : nameInHeader
      ? rawDetails
      : rawName
  const details = isStreamingType || nameInHeader ? "" : rawDetails
  const assets = (data.assets ?? {}) as Dict
  // URL fields get placeholder expansion (so `{random:…}`/tokens resolve) but no
  // font transform — mirrors the worker's `transform_rich` URL handling.
  const largeImage = ph(s(assets.large_image))
  const largeText = f(s(assets.large_text))
  const smallImage = ph(s(assets.small_image))
  const smallText = f(s(assets.small_text))
  const buttons = Array.isArray(data.buttons) ? (data.buttons as unknown[]) : []
  const metadata = (data.metadata ?? {}) as Dict
  const buttonUrls = Array.isArray(metadata.button_urls)
    ? (metadata.button_urls as unknown[])
    : []
  const party = (data.party ?? {}) as Dict
  const partySizeArray = Array.isArray(party.size)
    ? (party.size as unknown[])
    : []
  const party_size =
    typeof partySizeArray[0] === "number" ? partySizeArray[0] : null
  const party_max =
    typeof partySizeArray[1] === "number" ? partySizeArray[1] : null
  const partyText =
    party_size !== null && party_max !== null
      ? t("presence.preview.partyOf", {
          current: party_size,
          max: party_max,
          defaultValue: `(${party_size} of ${party_max})`,
        })
      : ""

  // Platform badge in the header verb ("Playing on Meta Quest", "Watching on
  // Meta Quest") — Discord's `platform` field on Playing (0) / Watching (3).
  // YouTube (Watching) is carried in the name instead, so it's not a badge here.
  const platformValue =
    (type === 0 || type === 3) && typeof data.platform === "string"
      ? data.platform
      : null
  const gamePlatformInfo =
    platformValue === "meta_quest"
      ? { label: "Meta Quest", icon: "/playing/metaquest.svg" }
      : platformValue === "ps5"
        ? { label: "PlayStation", icon: "/playing/playstation.svg" }
        : platformValue === "xbox"
          ? { label: "Xbox", icon: "/playing/xbox.svg" }
          : null

  const isSpotify = rawName.toLowerCase() === "spotify"
  const isTwitch =
    type === 1 &&
    (rawName.toLowerCase().includes("twitch") ||
      (typeof data.url === "string" &&
        data.url.toLowerCase().includes("twitch.tv")))
  const isYoutube =
    type === 1 &&
    (rawName.toLowerCase().includes("youtube") ||
      (typeof data.url === "string" &&
        data.url.toLowerCase().includes("youtube.com")))

  return (
    <TooltipProvider delayDuration={150}>
      <div
        className="mx-auto w-full max-w-[500px] rounded-xl border border-[#2f3136]/50 bg-[#1f2023] p-4 text-white shadow-lg select-none"
        style={{
          fontFamily:
            "'gg sans', 'Source Sans Pro', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
        }}
      >
        <div className="mb-3 flex items-center text-xs font-semibold text-[#dbdee1]">
          <div className="flex items-center gap-1.5">
            <span>
              {gamePlatformInfo
                ? `${activityHeader(t, type, rawName, s(data.url))} on ${gamePlatformInfo.label}`
                : activityHeader(t, type, rawName, s(data.url))}
            </span>
            {gamePlatformInfo && (
              <img
                src={gamePlatformInfo.icon}
                className="size-3.5 shrink-0"
                alt={gamePlatformInfo.label}
              />
            )}
            {isYoutube && (
              <img
                src="/youtube.svg"
                className="size-3.5 shrink-0 opacity-60"
                alt="YouTube"
              />
            )}
            {isTwitch && (
              <img
                src="/twitch.svg"
                className="size-3.5 shrink-0 opacity-60"
                alt="Twitch"
              />
            )}
            {type === 2 && isSpotify && (
              <img
                src="/playing/spotify.svg"
                className="size-3.5 shrink-0"
                alt="Spotify"
              />
            )}
          </div>
        </div>

        <div
          className={
            "flex gap-3 " +
            (buttons.length > 0 ? "items-start" : "items-center")
          }
        >
          {(largeImage || smallImage) && (
            <div className="relative shrink-0 select-none">
              <ImageHover text={largeText}>
                <div className="cursor-default">
                  <PreviewImage
                    src={largeImage}
                    alt={largeText || ""}
                    className="size-[60px] rounded-lg sm:size-[88px]"
                  />
                </div>
              </ImageHover>
              {smallImage && (
                <ImageHover text={smallText}>
                  <div className="absolute -right-1 -bottom-1 cursor-default">
                    <PreviewImage
                      src={smallImage}
                      alt={smallText || ""}
                      className="size-5 rounded-full border-2 border-[#1f2023] bg-neutral-800 sm:size-7"
                    />
                  </div>
                </ImageHover>
              )}
            </div>
          )}

          <div className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 leading-tight">
            {bodyTitle && (
              <p className="truncate text-sm font-semibold text-white">
                {bodyTitle}
              </p>
            )}
            {details && (
              <p className="truncate text-xs text-[#dbdee1]">{details}</p>
            )}
            {(state || partyText) && (
              <p className="truncate text-xs text-[#dbdee1]">
                {state}
                {state && partyText ? " " : ""}
                {partyText}
              </p>
            )}
            {isStreaming && largeText && (
              <p className="truncate text-xs text-[#dbdee1]">{largeText}</p>
            )}
            {isStreaming && smallText && (
              <p className="truncate text-xs text-[#dbdee1]">{smallText}</p>
            )}
            {!isMusic && elapsed && (
              <div className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-[#949ba4] select-none">
                {(() => {
                  // Playing / Watching / Competing all render the elapsed row
                  // in Discord's green with a filled activity glyph. Listening
                  // (only-start fallback) stays plain gray with no icon.
                  const isColored = type === 0 || type === 3 || type === 5
                  if (!isColored) return <span>{elapsed}</span>
                  const Icon =
                    type === 3 ? DiscordWatchingIcon : DiscordPlayingIcon
                  return (
                    <>
                      <Icon className="size-3.5 shrink-0 text-[#23a55a]" />
                      <span className="font-medium text-[#23a55a]">
                        {elapsed.replace(/elapsed|đã\s*trôi qua|trôi qua|đã/gi, "").trim()}
                      </span>
                    </>
                  )
                })()}
              </div>
            )}
            {isMusic && musicProgress && (
              <div className="mt-1.5 flex items-center gap-2 font-mono text-[11px] leading-none text-[#949ba4]">
                <span>{musicProgress.currentStr}</span>
                <div className="relative h-1 flex-1 rounded-full bg-[#4e5058]/40">
                  <div
                    className="h-full rounded-full bg-white transition-[width] duration-500 ease-linear"
                    style={{ width: `${musicProgress.percent}%` }}
                  />
                </div>
                <span>{musicProgress.totalStr}</span>
              </div>
            )}

            {buttons.length > 0 && (
              <div className="mt-2 flex gap-2">
                {buttons.slice(0, 2).map((label, i) => {
                  const text =
                    fBtn(s(label)) ||
                    t("presence.preview.buttonFallback", {
                      index: i + 1,
                      defaultValue: `Button ${i + 1}`,
                    })
                  const href = ph(s(buttonUrls[i]))
                  const btnClass =
                    "block min-w-0 flex-1 truncate rounded-[8px] border border-[#37383D] bg-[#2C2D31] px-4 py-[7px] text-center text-sm font-medium text-white transition-colors duration-150 hover:bg-[#3a3b40]"
                  if (clickableButtons && href) {
                    return (
                      <a
                        key={i}
                        href={href}
                        target="_blank"
                        rel="noreferrer noopener"
                        className={btnClass}
                      >
                        {text}
                      </a>
                    )
                  }
                  return (
                    <button key={i} type="button" disabled className={btnClass}>
                      {text}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </TooltipProvider>
  )
}
