import { useEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { useAuth } from "@/lib/auth/context"
import {
  Mic,
  MicOff,
  MonitorOff,
  MonitorUp,
  Video,
  VideoOff,
  Volume2,
  VolumeOff,
  LogOut,
  Plus,
  ArrowUpRight,
  CheckCircle2,
  Sparkles,
  Trophy,
  Play,
  Pause,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/ui/accordion"
import { LanguageSwitcher } from "@/components/language-switcher"
import { LandingNotifyBanner } from "@/components/landing-notify-banner"
import GradualBlur from "@/components/gradual-blur"
import { ObsidianAuroraBackdrop } from "@/components/obsidian-aurora-backdrop"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import { defaultAvatarUrl } from "@/lib/discord-avatar"

function DiscordIcon({ className }: { className?: string }) {
  return (
    <img
      src="/assets/discordlogo.svg"
      alt=""
      aria-hidden="true"
      className={className}
    />
  )
}

function formatTimer(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${seconds.toString().padStart(2, "0")}`
}

function discordAvatarUrl(
  profile: any,
  fallbackHash: string | null,
  discordId: string | undefined
) {
  const id = profile?.id ?? discordId
  const hash = profile?.avatar ?? fallbackHash
  if (!id || !hash) return undefined
  const ext = hash.startsWith("a_") ? "gif" : "png"
  return `https://cdn.discordapp.com/avatars/${id}/${hash}.${ext}?size=128`
}

function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "?"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}


function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)")
    const update = () => setIsDesktop(mq.matches)
    update()
    mq.addEventListener("change", update)
    return () => mq.removeEventListener("change", update)
  }, [])
  return isDesktop
}

function introAnim(delay: number): React.CSSProperties {
  return {
    animation: `meilys-blur-in 1100ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms both`,
  }
}

// Scroll-reveal: fade + rise + de-blur an element the first time it scrolls
// into view. Mirrors the hero's `meilys-blur-in` feel so the sections
// below read as part of the same motion language instead of popping in.
// Reveals once (disconnects after), and short-circuits to visible under
// `prefers-reduced-motion` so it never withholds content from those users.
function useReveal<T extends HTMLElement = HTMLDivElement>(
  delay = 0,
  y = 28,
): { ref: React.RefObject<T | null>; style: React.CSSProperties } {
  const ref = useRef<T | null>(null)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(true)
      return
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true)
          io.disconnect()
        }
      },
      // Trigger a touch before the block is fully in frame so the reveal
      // is already settling by the time it's centered — feels responsive,
      // not laggy behind the scroll.
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return {
    ref,
    style: {
      opacity: shown ? 1 : 0,
      transform: shown ? "none" : `translateY(${y}px)`,
      filter: shown ? "blur(0px)" : "blur(8px)",
      transition:
        "opacity 850ms cubic-bezier(0.22, 1, 0.36, 1), transform 850ms cubic-bezier(0.22, 1, 0.36, 1), filter 850ms cubic-bezier(0.22, 1, 0.36, 1)",
      transitionDelay: `${delay}ms`,
      willChange: "opacity, transform",
    },
  }
}

type VoiceChannelPreviewProps = {
  speaker: boolean
  mic: boolean
  camera: boolean
  stream: boolean
}
function VoiceChannelPreview({
  speaker,
  mic,
  camera,
  stream,
}: VoiceChannelPreviewProps) {
  const { t } = useTranslation()
  const [elapsed, setElapsed] = useState(0)
  useEffect(() => {
    const id = window.setInterval(() => setElapsed((s) => s + 1), 1000)
    return () => window.clearInterval(id)
  }, [])

  return (
    <div
      className="w-[310px] rounded-2xl border border-white/10 bg-[#141519]/95 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_28px_70px_rgba(0,0,0,0.75)] backdrop-blur-xl"
      style={{ fontFamily: "'gg sans', system-ui, sans-serif" }}
    >
      <div className="box-border rounded-xl bg-[#0e0f12] p-2.5 ring-1 ring-white/[0.06]">
        <div className="group flex cursor-pointer items-center justify-between rounded-[10px] px-2 py-1 hover:bg-[#212124]">
          <div className="flex items-center gap-2">
            <svg
              className="text-[20px] leading-[1em] text-[#5eb479]"
              xmlns="http://www.w3.org/2000/svg"
              width="1em"
              height="1em"
              fill="none"
              viewBox="0 0 24 24"
            >
              <path
                fill="currentColor"
                d="M12 3a1 1 0 0 0-1-1h-.06a1 1 0 0 0-.74.32L5.92 7H3a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h2.92l4.28 4.68a1 1 0 0 0 .74.32H11a1 1 0 0 0 1-1zm3.1 17.75c-.58.14-1.1-.33-1.1-.92v-.03c0-.5.37-.92.85-1.05a7 7 0 0 0 0-13.5A1.11 1.11 0 0 1 14 4.2v-.03c0-.6.52-1.06 1.1-.92a9 9 0 0 1 0 17.5"
              />
              <path
                fill="currentColor"
                d="M15.16 16.51c-.57.28-1.16-.2-1.16-.83v-.14c0-.43.28-.8.63-1.02a3 3 0 0 0 0-5.04c-.35-.23-.63-.6-.63-1.02v-.14c0-.63.59-1.1 1.16-.83a5 5 0 0 1 0 9.02"
              />
            </svg>
            <p
              className="m-0 text-[16px] text-white select-none"
              id="componentVoiceName"
            >
              {t("landing.voice.channelName")}
            </p>
          </div>
          <div>
            <p
              id="timer"
              className="m-0 text-[12px] text-[#5eb479] group-hover:hidden"
            >
              {formatTimer(elapsed)}
            </p>
            <div className="hidden content-center gap-[5px] group-hover:flex">
              <svg
                className="text-[16px] text-white"
                xmlns="http://www.w3.org/2000/svg"
                width="1em"
                height="1em"
                fill="none"
                viewBox="0 0 24 24"
              >
                <path
                  fill="currentColor"
                  d="M12 22a10 10 0 1 0-8.45-4.64c.13.19.11.44-.04.61l-2.06 2.37A1 1 0 0 0 2.2 22H12Z"
                />
              </svg>
              <svg
                className="text-[16px] text-white"
                xmlns="http://www.w3.org/2000/svg"
                width="1em"
                height="1em"
                fill="none"
                viewBox="0 0 24 24"
              >
                <path
                  d="M19 14a1 1 0 0 1 1 1v3h3a1 1 0 0 1 0 2h-3v3a1 1 0 0 1-2 0v-3h-3a1 1 0 1 1 0-2h3v-3a1 1 0 0 1 1-1Z"
                  fill="currentColor"
                />
                <path
                  d="M16.83 12.93c.26-.27.26-.75-.08-.92A9.5 9.5 0 0 0 12.47 11h-.94A9.53 9.53 0 0 0 2 20.53c0 .81.66 1.47 1.47 1.47h.22c.24 0 .44-.17.5-.4.29-1.12.84-2.17 1.32-2.91.14-.21.43-.1.4.15l-.26 2.61c-.02.3.2.55.5.55h7.64c.12 0 .17-.31.06-.36C12.82 21.14 12 20.22 12 19a3 3 0 0 1 3-3h.5a.5.5 0 0 0 .5-.5V15c0-.8.31-1.53.83-2.07ZM12 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"
                  fill="currentColor"
                />
              </svg>
              <svg
                className="text-[16px] text-white"
                xmlns="http://www.w3.org/2000/svg"
                width="1em"
                height="1em"
                fill="none"
                viewBox="0 0 24 24"
              >
                <path
                  fill="currentColor"
                  fillRule="evenodd"
                  d="M10.56 1.1c-.46.05-.7.53-.64.98.18 1.16-.19 2.2-.98 2.53-.8.33-1.79-.15-2.49-1.1-.27-.36-.78-.52-1.14-.24-.77.59-1.45 1.27-2.04 2.04-.28.36-.12.87.24 1.14.96.7 1.43 1.7 1.1 2.49-.33.8-1.37 1.16-2.53.98-.45-.07-.93.18-.99.64a11.1 11.1 0 0 0 0 2.88c.06.46.54.7.99.64 1.16-.18 2.2.19 2.53.98.33.8-.14 1.79-1.1 2.49-.36.27-.52.78-.24 1.14.59.77 1.27 1.45 2.04 2.04.36.28.87.12 1.14-.24.7-.95 1.7-1.43 2.49-1.1.8.33 1.16 1.37.98 2.53-.07.45.18.93.64.99a11.1 11.1 0 0 0 2.88 0c.46-.06.7-.54.64-.99-.18-1.16.19-2.2.98-2.53.8-.33 1.79.14 2.49 1.1.27.36.78.52 1.14.24.77-.59 1.45-1.27 2.04-2.04.28-.36.12-.87-.24-1.14-.96-.7-1.43-1.7-1.1-2.49.33-.8 1.37-1.16 2.53-.98.45.07.93-.18.99-.64a11.1 11.1 0 0 0 0-2.88c-.06-.46-.54-.7-.99-.64-1.16.18-2.2-.19-2.53-.98-.33-.8.14-1.79 1.1-2.49.36-.27.52-.78.24-1.14a11.07 11.07 0 0 0-2.04-2.04c-.36-.28-.87-.12-1.14.24-.7.96-1.7 1.43-2.49 1.1-.8-.33-1.16-1.37-.98-2.53.07-.45-.18-.93-.64-.99a11.1 11.1 0 0 0-2.88 0ZM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
          </div>
        </div>
        <ul className="mt-1 mb-0 list-none pb-[10px] pl-[35px]">
          <li className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <img
                src="/superutils-logo.png"
                alt="Meilys avatar"
                className="h-[24px] w-[24px] shrink-0 rounded-full object-cover ring-1 ring-white/15"
              />
              <p className="m-0 overflow-hidden text-[15px] text-ellipsis whitespace-nowrap text-[#dbdee1] select-none">
                Meilys
              </p>
              <div className="flex flex-shrink-0 items-center gap-[3px] rounded-[5px] bg-[#97979F1F] px-[5px] py-[2px] select-none">
                <img
                  src="/superutils-logo.png"
                  alt="Meilys badge"
                  className="h-[13px] w-[13px] shrink-0 rounded-full object-cover"
                />
                <span className="text-[11px] font-medium text-[#e4d4b7]">
                  SU
                </span>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-[3px]">
              {!mic ? (
                <svg
                  id="mic"
                  className="text-[#818284]"
                  xmlns="http://www.w3.org/2000/svg"
                  width="1em"
                  height="1em"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <path
                    fill="currentColor"
                    d="m2.7 22.7 20-20a1 1 0 0 0-1.4-1.4l-20 20a1 1 0 1 0 1.4 1.4m8.1-5.38c-.21.21-.1.58.2.62V20H9a1 1 0 1 0 0 2h6a1 1 0 1 0 0-2h-2v-2.06A8 8 0 0 0 20 10a1 1 0 0 0-2 0c0 1.45-.52 2.79-1.38 3.83l-.02.02A6 6 0 0 1 12.32 16a.52.52 0 0 0-.34.15l-1.18 1.18Zm4.56-12.8c.15-.15.19-.38.08-.56A4 4 0 0 0 8 6v4c0 .3.03.58.1.86.07.34.49.43.74.18zm-10.3 9.46c.16.28.53.31.75.09l.75-.75c.16-.16.19-.4.08-.61A6 6 0 0 1 6 10a1 1 0 0 0-2 0c0 1.45.39 2.81 1.06 3.98"
                  />
                </svg>
              ) : null}
              {!speaker ? (
                <svg
                  id="speaker"
                  className="text-[#818284]"
                  xmlns="http://www.w3.org/2000/svg"
                  width="1em"
                  height="1em"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <path
                    fill="currentColor"
                    d="M22.7 2.7a1 1 0 0 0-1.4-1.4l-20 20a1 1 0 1 0 1.4 1.4zm-5.64.24a.48.48 0 0 0-.11-.77A11 11 0 0 0 2.18 16.94c.14.3.53.35.76.12l3.2-3.2c.25-.25.15-.68-.2-.76a5 5 0 0 0-1.02-.1H3.05a9 9 0 0 1 12.66-9.2c.2.09.44.05.59-.1zm3.14 5.34a.52.52 0 0 1 .1-.58l.76-.76a.48.48 0 0 1 .77.11 11 11 0 0 1-4.5 14.57c-1.27.71-2.73.23-3.55-.74a3.1 3.1 0 0 1-.17-3.78l1.38-1.97a5 5 0 0 1 4.1-2.13h1.86a9.1 9.1 0 0 0-.75-4.72M10.1 17.9c.25-.25.65-.18.74.14a3.1 3.1 0 0 1-.62 2.84 2.85 2.85 0 0 1-3.55.74.16.16 0 0 1-.04-.25l3.48-3.48Z"
                  />
                </svg>
              ) : null}
              {camera ? (
                <svg
                  id="camera"
                  className="text-[#818284]"
                  xmlns="http://www.w3.org/2000/svg"
                  width="1em"
                  height="1em"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <path
                    fill="currentColor"
                    d="M4 4a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h11a3 3 0 0 0 3-3v-2.12a1 1 0 0 0 .55.9l3 1.5a1 1 0 0 0 1.45-.9V7.62a1 1 0 0 0-1.45-.9l-3 1.5a1 1 0 0 0-.55.9V7a3 3 0 0 0-3-3z"
                  />
                </svg>
              ) : null}
              {stream ? (
                <div className="rounded-[15px] bg-[#DA3E44] px-[6px] py-[2px] select-none">
                  <p className="m-0 text-[12px] font-semibold text-white uppercase">
                    live
                  </p>
                </div>
              ) : null}
              <img
                src="/superutils-logo.png"
                alt="Meilys Activity"
                className="h-[16px] w-[16px] shrink-0 rounded-full object-cover"
              />
            </div>
          </li>
        </ul>
      </div>
    </div>
  )
}

type ToggleIconProps = {
  label: string
  checked: boolean
  onCheckedChange: (next: boolean) => void
  onIcon: React.ReactNode
  offIcon: React.ReactNode
}

function ToggleIcon({
  label,
  checked,
  onCheckedChange,
  onIcon,
  offIcon,
}: ToggleIconProps) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={checked}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "flex size-12 cursor-pointer items-center justify-center rounded-full border transition-all duration-200 active:scale-95",
        checked
          ? "border-white bg-white text-background shadow-[0_6px_20px_rgba(255,255,255,0.2)]"
          : "border-white/10 bg-white/[0.04] text-muted-foreground hover:border-white/25 hover:bg-white/10 hover:text-white"
      )}
    >
      {checked ? onIcon : offIcon}
    </button>
  )
}

function VoiceCampingSection() {
  const { t } = useTranslation()
  const [speaker, setSpeaker] = useState(true)
  const [mic, setMic] = useState(true)
  const [camera, setCamera] = useState(false)
  const [stream, setStream] = useState(false)
  const preview = useReveal(0)
  const copy = useReveal(120)

  return (
    <section
      id="features"
      className="relative z-10 px-6 py-24 md:px-10 md:py-32"
    >
      <div
        className="mx-auto max-w-7xl"
      >
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Voice Preview on Left on Desktop to alternate cleanly with RPC section */}
          <div
            ref={preview.ref}
            style={preview.style}
            className="order-2 flex w-full flex-col items-center justify-center gap-6 lg:order-1 lg:items-center"
          >
            <div className="flex flex-col items-center justify-center gap-6">
              <VoiceChannelPreview
                speaker={speaker}
                mic={mic}
                camera={camera}
                stream={stream}
              />

              <div className="flex flex-wrap items-center justify-center gap-3">
                <ToggleIcon
                  label={t("landing.voice.toggles.speaker")}
                  checked={speaker}
                  onCheckedChange={setSpeaker}
                  onIcon={<Volume2 className="size-5" />}
                  offIcon={<VolumeOff className="size-5" />}
                />
                <ToggleIcon
                  label={t("landing.voice.toggles.microphone")}
                  checked={mic}
                  onCheckedChange={setMic}
                  onIcon={<Mic className="size-5" />}
                  offIcon={<MicOff className="size-5" />}
                />
                <ToggleIcon
                  label={t("landing.voice.toggles.camera")}
                  checked={camera}
                  onCheckedChange={setCamera}
                  onIcon={<Video className="size-5" />}
                  offIcon={<VideoOff className="size-5" />}
                />
                <ToggleIcon
                  label={t("landing.voice.toggles.screenShare")}
                  checked={stream}
                  onCheckedChange={setStream}
                  onIcon={<MonitorUp className="size-5" />}
                  offIcon={<MonitorOff className="size-5" />}
                />
              </div>
            </div>
          </div>

          {/* Right Column: Title, Subtitle, and Feature List */}
          <div
            ref={copy.ref}
            style={copy.style}
            className="order-1 flex max-w-2xl flex-col items-start text-left lg:order-2 lg:max-w-none"
          >
            <span className="text-xs tracking-[0.2em] text-muted-foreground uppercase">
              {t("landing.voice.tag")}
            </span>
            <h2 className="mt-5 text-3xl leading-tight font-semibold tracking-tight text-white md:text-5xl">
              {t("landing.voice.title")}
            </h2>
            <p className="mt-4 text-base text-muted-foreground md:text-lg">
              {t("landing.voice.subtitle")}
            </p>

            <div className="mt-10 w-full border-t border-white/5 pt-8">
              <h3 className="text-xs font-bold tracking-[0.2em] text-muted-foreground uppercase">
                {t("landing.voice.features.header")}
              </h3>
              <ul className="mt-5 space-y-3.5 text-sm font-semibold tracking-wider text-neutral-400">
                <li className="cursor-default transition-colors hover:text-white">
                  {t("landing.voice.features.keepalive").toUpperCase()}
                </li>
                <li className="cursor-default transition-colors hover:text-white">
                  {t("landing.voice.features.media").toUpperCase()}
                </li>
                <li className="cursor-default transition-colors hover:text-white">
                  {t("landing.voice.features.toggles").toUpperCase()}
                </li>
                <li className="cursor-default transition-colors hover:text-white">
                  {t("landing.voice.features.reconnect").toUpperCase()}
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

type NeyaCardItem = {
  header: string
  image: string
  title: string
  line1: string
  line2?: string
  baseSeconds: number
  kind: "playing" | "watching" | "listening"
}

function formatLiveTimer(totalSec: number) {
  const s = Math.max(0, Math.floor(totalSec))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const pad = (n: number) => String(n).padStart(2, "0")
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`
}

const NEYA_MARQUEE_COLS: NeyaCardItem[][] = [
  [
    {
      header: "Watching Meilys.",
      image: "/assets/pin-1.jpg",
      title: "Meilys Cloud",
      line1: "dichvudiscord.xyz",
      baseSeconds: 33 * 60 + 21,
      kind: "watching",
    },
    {
      header: "Playing",
      image: "/assets/pin-2.jpg",
      title: "Night Presence",
      line1: "Custom Status + Live RPC",
      line2: "dichvudiscord.xyz · 24/7 Cloud",
      baseSeconds: 2 * 3600 + 21 * 60 + 4,
      kind: "playing",
    },
    {
      header: "Watching Meilys",
      image: "/superutils-logo.png",
      title: "Meilys.",
      line1: "independent operation,",
      line2: "absolute presence.",
      baseSeconds: 8 * 60 + 23,
      kind: "watching",
    },
    {
      header: "Playing",
      image: "/assets/pin-3.jpg",
      title: "Meilys Cloud",
      line1: "Zero-drop presence",
      line2: "Latency 14ms",
      baseSeconds: 5 * 3600 + 12 * 60 + 9,
      kind: "playing",
    },
  ],
  [
    {
      header: "Playing",
      image: "/assets/pin-3.jpg",
      title: "Hairnzx_",
      line1: "code 12 tiếng 1 ngày",
      line2: "Currently AFK · ig.",
      baseSeconds: 40,
      kind: "playing",
    },
    {
      header: "Watching Meilys",
      image: "/assets/pin-4.jpg",
      title: "Meilys.",
      line1: "own your presence,",
      line2: "command the night.",
      baseSeconds: 2 * 3600 + 37 * 60 + 54,
      kind: "watching",
    },
    {
      header: "Listening to Spotify",
      image: "/assets/pin-1.jpg",
      title: "LOCK IN",
      line1: "XOLITXO, wAvy",
      line2: "Midnight Session",
      baseSeconds: 1 * 3600 + 54 * 60 + 13,
      kind: "listening",
    },
    {
      header: "Competing in",
      image: "/superutils-logo.png",
      title: "Orbital Scrims",
      line1: "Match in progress",
      line2: "Squad 4/4 Ready",
      baseSeconds: 42 * 60 + 18,
      kind: "playing",
    },
  ],
  [
    {
      header: "Playing",
      image: "/assets/pin-4.jpg",
      title: "Meta Quest ∞",
      line1: "iam the god",
      line2: "god c++",
      baseSeconds: 23,
      kind: "playing",
    },
    {
      header: "Watching Meilys",
      image: "/assets/pin-2.jpg",
      title: "superutils.",
      line1: "code 12 tiếng 1 ngày",
      line2: "24/7 gateway",
      baseSeconds: 4 * 3600 + 12 * 60 + 8,
      kind: "watching",
    },
    {
      header: "Playing",
      image: "/assets/pin-3.jpg",
      title: "Visual Studio Code",
      line1: "Editing superutils.ts",
      line2: "Workspace: Meilys",
      baseSeconds: 1 * 3600 + 18 * 60 + 45,
      kind: "playing",
    },
    {
      header: "Streaming",
      image: "/assets/pin-1.jpg",
      title: "Meilys Live Node",
      line1: "Voice + Camera Ready",
      line2: "Uptime 99.98%",
      baseSeconds: 9 * 3600 + 4 * 60 + 31,
      kind: "playing",
    },
  ],
]

function LiveRpcTimer({ baseSeconds }: { baseSeconds: number }) {
  const [tick, setTick] = useState(0)
  useEffect(() => {
    const id = window.setInterval(() => setTick((n) => n + 1), 1000)
    return () => window.clearInterval(id)
  }, [])
  return <span>{formatLiveTimer(baseSeconds + tick)}</span>
}

function NeyaRpcCard({ item }: { item: NeyaCardItem }) {
  return (
    <div className="w-full rounded-xl border border-white/[0.07] bg-[#141519]/95 p-3.5 shadow-[0_18px_40px_rgba(0,0,0,0.65)] [backface-visibility:hidden]">
      <div className="mb-2.5 truncate text-[11px] font-medium text-neutral-400">
        {item.header}
      </div>
      <div className="flex items-center gap-3">
        <img
          src={item.image}
          alt={item.title}
          loading="eager"
          decoding="async"
          className="size-[64px] shrink-0 rounded-lg object-cover ring-1 ring-white/10"
        />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] font-bold text-white leading-tight">
            {item.title}
          </div>
          <div className="mt-0.5 truncate text-[11.5px] text-neutral-300 leading-snug">
            {item.line1}
          </div>
          {item.line2 && (
            <div className="truncate text-[11px] text-neutral-400 leading-snug">
              {item.line2}
            </div>
          )}
          <div className="mt-1 flex items-center gap-1.5 font-mono text-[11px] font-medium text-[#43b581]">
            <span className="inline-block size-2 rounded-full bg-[#43b581]" />
            <LiveRpcTimer baseSeconds={item.baseSeconds} />
          </div>
        </div>
      </div>
    </div>
  )
}

function RpcCustomizationSection() {
  const { t } = useTranslation()
  const copy = useReveal(0)
  const marquee = useReveal(120)

  return (
    <section className="relative z-10 overflow-hidden px-6 py-24 md:px-10 md:py-32">
      <div className="relative z-10 mx-auto max-w-7xl">
        <div className="grid items-center gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-10">
          {/* Left Column: Neya-style ambient glow + title */}
          <div
            ref={copy.ref}
            style={copy.style}
            className="relative flex max-w-2xl flex-col items-start text-left lg:max-w-none"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 -left-24 h-72 w-72 rounded-full bg-white/[0.06] blur-3xl"
            />
            <span className="text-xs tracking-[0.2em] text-muted-foreground uppercase">
              {t("landing.rpc.tag")}
            </span>
            <h2 className="mt-4 text-3xl leading-[1.1] font-bold tracking-tight text-white md:text-5xl">
              {t("landing.rpc.title")}
            </h2>
            <p className="mt-4 text-base text-muted-foreground md:text-lg">
              {t("landing.rpc.subtitle")}
            </p>

            <div className="mt-8 w-full border-t border-white/5 pt-6">
              <h3 className="text-xs font-bold tracking-[0.2em] text-muted-foreground uppercase">
                {t("landing.rpc.features.header")}
              </h3>
              <ul className="mt-4 space-y-3 text-sm font-semibold tracking-wider text-neutral-400">
                <li className="cursor-default transition-colors hover:text-white">
                  {t("landing.rpc.features.customApp").toUpperCase()}
                </li>
                <li className="cursor-default transition-colors hover:text-white">
                  {t("landing.rpc.features.mediaButtons").toUpperCase()}
                </li>
                <li className="cursor-default transition-colors hover:text-white">
                  {t("landing.rpc.features.realtime").toUpperCase()}
                </li>
                <li className="cursor-default transition-colors hover:text-white">
                  {t("landing.rpc.features.timestamp").toUpperCase()}
                </li>
              </ul>
            </div>
          </div>

          {/* Right Column: Glitch-free single-layer alpha-masked 3-Column 3D Diagonal Marquee */}
          <div
            ref={marquee.ref}
            style={marquee.style}
            className="relative flex w-full items-center justify-center"
          >
            <div
              className="relative -mx-4 h-[470px] w-[calc(100%+2rem)] overflow-hidden"
              style={{
                maskImage:
                  "linear-gradient(to right, transparent 0%, black 14%, black 86%, transparent 100%), linear-gradient(to bottom, transparent 0%, black 16%, black 84%, transparent 100%)",
                WebkitMaskImage:
                  "linear-gradient(to right, transparent 0%, black 14%, black 86%, transparent 100%), linear-gradient(to bottom, transparent 0%, black 16%, black 84%, transparent 100%)",
                maskComposite: "intersect",
                WebkitMaskComposite: "source-in",
                transform: "translateZ(0)",
              }}
            >
              <div
                className="grid h-full grid-cols-1 gap-4 sm:grid-cols-3"
                style={{
                  transform:
                    "perspective(1100px) rotateY(-10deg) rotateX(6deg) rotateZ(-9deg) scale(1.12) translateZ(0)",
                  transformStyle: "flat",
                }}
              >
                {NEYA_MARQUEE_COLS.map((items, colIdx) => (
                  <div key={colIdx} className="relative h-full overflow-hidden">
                    <div
                      className="flex flex-col"
                      style={{
                        animation: `${colIdx % 2 === 0 ? "rpcMarqueeDown" : "rpcMarqueeUp"} ${30 + colIdx * 4}s linear infinite`,
                        willChange: "transform",
                      }}
                    >
                      <div className="flex flex-col gap-4 pb-4">
                        {items.map((item, i) => (
                          <NeyaRpcCard key={`a-${i}`} item={item} />
                        ))}
                      </div>
                      <div className="flex flex-col gap-4 pb-4" aria-hidden="true">
                        {items.map((item, i) => (
                          <NeyaRpcCard key={`b-${i}`} item={item} />
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function AutoQuestShowcaseSection() {
  const { i18n } = useTranslation()
  const isVi = i18n.language.startsWith("vi")
  const copy = useReveal(0)
  const card = useReveal(120)
  const [running, setRunning] = useState(true)
  const [elapsedSec, setElapsedSec] = useState(768) // 12:48 / 15:00
  const totalSec = 900

  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => {
      setElapsedSec((s) => (s >= totalSec ? 640 : s + 1))
    }, 1000)
    return () => window.clearInterval(id)
  }, [running])

  const pct = Math.min(100, Math.round((elapsedSec / totalSec) * 100))
  const r = 24
  const circ = 2 * Math.PI * r
  const dashOffset = circ * (1 - pct / 100)

  return (
    <section
      id="auto-quest"
      className="relative z-10 px-6 py-24 md:px-10 md:py-32"
    >
      <div className="mx-auto max-w-6xl">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          {/* Left Copy — matches Voice & RPC editorial lowercase hierarchy */}
          <div ref={copy.ref} style={copy.style} className="lg:col-span-5">
            <span className="text-xs tracking-[0.2em] text-muted-foreground uppercase">
              AUTO QUEST
            </span>
            <h2 className="mt-4 text-3xl leading-[1.1] font-bold tracking-tight text-white md:text-5xl">
              {isVi ? (
                <>nhận thưởng quest. không cần tải game.</>
              ) : (
                <>claim quest rewards. zero downloads.</>
              )}
            </h2>
            <p className="mt-4 text-base text-muted-foreground md:text-lg">
              {isVi
                ? "chạy thủ công miễn phí ở gói Free, hoặc bật lịch tự động 24 giờ trên đám mây để nhận Orbs & Avatar Decoration."
                : "run manual quests free forever, or enable 24-hour cloud schedules to claim Orbs & Avatar Decorations automatically."}
            </p>

            <div className="mt-8 w-full border-t border-white/5 pt-6">
              <h3 className="text-xs font-bold tracking-[0.2em] text-muted-foreground uppercase">
                {isVi ? "TÍNH NĂNG" : "FEATURES"}
              </h3>
              <ul className="mt-4 space-y-3 text-sm font-semibold tracking-wider text-neutral-400">
                <li className="cursor-default transition-colors hover:text-white">
                  {isVi ? "MIỄN PHÍ CHẠY THỦ CÔNG" : "FREE MANUAL RUNS"}
                </li>
                <li className="cursor-default transition-colors hover:text-white">
                  {isVi ? "LỊCH TỰ ĐỘNG MỖI 24 GIỜ" : "24H AUTOMATIC SCHEDULE"}
                </li>
                <li className="cursor-default transition-colors hover:text-white">
                  {isVi ? "NHẬN ORBS & AVATAR DECORATION" : "ORBS & AVATAR DECORATIONS"}
                </li>
                <li className="cursor-default transition-colors hover:text-white">
                  {isVi ? "THÔNG BÁO DM NGAY KHI HOÀN THÀNH" : "INSTANT DM NOTIFICATIONS"}
                </li>
              </ul>
            </div>
          </div>

          {/* Right Layered Editorial Discord Quest Stack (Apple Wallet depth + Cloud Worker HUD, no Avatar Claim box) */}
          <div ref={card.ref} style={card.style} className="relative flex justify-center lg:col-span-7 lg:justify-end">
            <div className="relative w-full max-w-[460px] pt-6">
              {/* Back Stacked Peek Card #2 */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-8 top-0 h-14 rounded-t-2xl border border-white/[0.06] bg-[#0e0f14]/65 backdrop-blur-sm"
              />
              {/* Back Stacked Peek Card #1 */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-4 top-3 h-14 rounded-t-2xl border border-white/[0.08] bg-[#121319]/80 backdrop-blur-md"
              />

              {/* Main Hero Quest Card */}
              <div className="relative overflow-hidden rounded-2xl border border-white/12 bg-[#141519]/95 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_28px_80px_rgba(0,0,0,0.8)] backdrop-blur-xl">
                {/* Full-bleed 16:9 Quest Artwork Banner */}
                <div className="relative h-48 w-full overflow-hidden bg-black">
                  <img
                    src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSGPIqzKe3TKyqm_UNTyZjPMW7OqHP9DmlheSCUSFZuMA&s"
                    alt="VALORANT Discord Quest"
                    className="size-full object-cover object-center opacity-90 transition-transform duration-700 hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#141519] via-[#141519]/35 to-transparent" />
                  <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-black/65 px-2.5 py-1 font-mono text-[10px] font-medium text-neutral-200 backdrop-blur-md">
                    <span
                      className={cn(
                        "size-1.5 rounded-full",
                        running ? "bg-emerald-400" : "bg-neutral-500",
                      )}
                    />
                    <span>{running ? "CLOUD RUNNING" : "PAUSED"}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRunning((v) => !v)}
                    className="absolute top-3 right-3 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-black/65 px-2.5 py-1 font-mono text-[10px] text-white backdrop-blur-md transition-colors hover:bg-black/85"
                  >
                    {running ? <Pause className="size-3" /> : <Play className="size-3" />}
                    <span>{running ? (isVi ? "Tạm dừng" : "Pause") : (isVi ? "Chạy tiếp" : "Resume")}</span>
                  </button>
                </div>

                {/* Card Body */}
                <div className="p-5 pt-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] tracking-wider text-neutral-400 uppercase">
                        Riot Games · Discord Quest
                      </div>
                      <h3 className="mt-1 truncate text-lg font-semibold tracking-tight text-white">
                        VALORANT — Play 15m
                      </h3>
                    </div>
                    <span className="su-champagne-pill shrink-0 rounded-full px-2.5 py-1 font-mono text-[11px] font-semibold">
                      +700 Orbs
                    </span>
                  </div>

                  {/* Thin Champagne Progress Bar */}
                  <div className="mt-4">
                    <div className="flex items-center justify-between font-mono text-[11px] tabular-nums">
                      <span className="text-[#e4d4b7]">
                        {formatTimer(elapsedSec)} / {formatTimer(totalSec)}
                      </span>
                      <span className="text-neutral-300">{pct}%</span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                      <div
                        className="h-full rounded-full bg-[#e4d4b7] transition-all duration-700 ease-out"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Integrated Cloud Worker Telemetry Strip */}
                <div className="flex items-center justify-between border-t border-white/[0.06] bg-black/35 px-5 py-2.5 font-mono text-[10.5px] text-neutral-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-1.5 rounded-full bg-emerald-400" />
                    Cloud Worker SG-01 · 0% CPU
                  </span>
                  <span className="text-[#e4d4b7]/90">Auto 24h</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function FaqSection() {
  const { t, i18n } = useTranslation()
  const isVi = i18n.language.startsWith("vi")
  const copy = useReveal(0)
  const list = useReveal(120)

  const items = [
    {
      num: "01",
      q: isVi
        ? "Tắt máy tính hoặc điện thoại thì Meilys có còn chạy không?"
        : "Does Meilys keep running when my PC or phone is turned off?",
      a: isVi
        ? "Có. Toàn bộ Rich Presence, Custom Status xoay vòng, Voice Camping, Video Stream và lịch Auto Quest 24h chạy độc lập trên cụm server đám mây của Meilys — không tốn pin hay CPU thiết bị của bạn."
        : "Yes. Rich Presence, rotating Custom Status, Voice Camping, Video Stream, and 24-hour Auto Quest schedules run entirely on Meilys cloud servers with zero drain on your devices.",
    },
    {
      num: "02",
      q: isVi
        ? "Gói Free khác gì với các gói Luna, Terra và Sol?"
        : "What is the difference between Free, Luna, Terra, and Sol?",
      a: isVi
        ? "Gói Free miễn phí vĩnh viễn cho phép chạy Auto Quest thủ công nhận Orbs & Avatar Decor. Các gói trả phí (Luna 35k · 2 slot, Terra 55k · 4 slot, Sol 80k · 6 slot) mở khóa toàn bộ hệ sinh thái: Rich Presence đa scene, Custom Status & Lyric Sync, Voice, Video Stream, Auto Chat/Reply, Huy hiệu Discord, Kho ảnh và lịch Quest tự động 24h."
        : "Free lets you run Auto Quests manually at zero cost. Luna (35k · 2 slots), Terra (55k · 4 slots), and Sol (80k · 6 slots) unlock the full cloud suite: multi-scene Rich Presence, Lyric Sync Status, Voice, Video Stream, Auto Chat/Reply, Badges, Media Library, and 24h Auto Quest.",
    },
    {
      num: "03",
      q: isVi
        ? "Custom Status xoay vòng có làm mất status gốc của mình không?"
        : "Will rotating Custom Status overwrite my original status?",
      a: isVi
        ? "Không. Hệ thống tự chụp lại nội dung và emoji Custom Status ban đầu trước khi bật xoay vòng, và tự động khôi phục nguyên trạng ngay khi bạn tắt tính năng."
        : "Never. Meilys snapshots your original Custom Status text and emoji before starting rotation, and automatically restores it when turned off.",
    },
    {
      num: "04",
      q: isVi
        ? "Hỗ trợ những hình thức nạp tiền và gia hạn gói nào?"
        : "What payment and top-up methods are supported?",
      a: isVi
        ? "Hệ thống hỗ trợ chuyển khoản ngân hàng qua VietQR (SePay) tự động cộng số dư trong vài giây và nạp thẻ cào đầy đủ nhà mạng. Bạn có thể xem chi tiết và nâng cấp trực tiếp tại trang Bảng giá."
        : "We support instant VietQR bank transfers (SePay) with automatic balance crediting in seconds, plus mobile top-up cards directly from the dashboard.",
    },
    {
      num: "05",
      q: isVi
        ? "Cần hỗ trợ thanh toán hoặc xử lý lỗi tài khoản thì liên hệ ở đâu?"
        : "Where can I get billing help or technical support?",
      a: isVi
        ? "Bạn chỉ cần tham gia máy chủ Discord chính thức của Meilys và mở Ticket hỗ trợ trực tiếp — đội ngũ sẽ kiểm tra và xử lý nhanh nhất."
        : "Join the official Meilys Discord server and open a Support Ticket directly — our team handles billing and diagnostics there.",
    },
  ]

  return (
    <section id="faq" className="relative z-10 px-6 py-24 md:px-10 md:py-32">
      <div className="mx-auto max-w-6xl">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start">
          {/* Left Sticky Column (35%): Heading + Discord Ticket Support Card */}
          <div ref={copy.ref} style={copy.style} className="lg:sticky lg:top-24 lg:col-span-4">
            <span className="font-mono text-xs tracking-[0.2em] text-neutral-400 uppercase">
              {t("landing.faq.tag")}
            </span>
            <h2 className="mt-4 text-3xl leading-tight font-semibold tracking-tight text-white md:text-4xl">
              {t("landing.faq.title")}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-neutral-400 md:text-base">
              {t("landing.faq.subtitle")}
            </p>

            <div className="mt-8 rounded-2xl border border-white/10 bg-[#0b0c10]/90 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-md">
              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#5865F2] text-white shadow-[0_8px_24px_rgba(88,101,242,0.35)]">
                  <svg viewBox="0 0 24 24" className="size-5 fill-current" aria-hidden="true">
                    <path d="M20.317 4.369A19.8 19.8 0 0 0 15.885 3c-.191.342-.403.8-.552 1.166a18.27 18.27 0 0 0-6.666 0A12.6 12.6 0 0 0 8.115 3 19.74 19.74 0 0 0 3.68 4.37C.876 8.55.117 12.63.496 16.65a19.9 19.9 0 0 0 5.418 2.766 13.4 13.4 0 0 0 1.161-1.895 12.7 12.7 0 0 1-1.828-.873c.153-.112.302-.228.447-.347 3.522 1.649 7.347 1.649 10.827 0 .147.12.296.236.447.347-.584.34-1.196.632-1.829.874.337.677.726 1.31 1.16 1.895a19.86 19.86 0 0 0 5.42-2.766c.445-4.66-.76-8.704-3.503-12.282ZM8.02 14.204c-1.058 0-1.924-.964-1.924-2.148s.845-2.149 1.924-2.149c1.078 0 1.944.965 1.924 2.15 0 1.184-.846 2.147-1.924 2.147Zm6.91 0c-1.058 0-1.924-.964-1.924-2.148s.845-2.149 1.924-2.149c1.078 0 1.944.965 1.924 2.15 0 1.184-.845 2.147-1.924 2.147Z" />
                  </svg>
                </span>
                <div>
                  <div className="text-sm font-semibold text-white">
                    {isVi ? "Cần hỗ trợ trực tiếp?" : "Still have questions?"}
                  </div>
                  <div className="text-xs text-neutral-400">
                    {isVi ? "Hỗ trợ qua Ticket 24/7 trên Discord" : "Direct ticket support on Discord"}
                  </div>
                </div>
              </div>
              <Button
                asChild
                className="mt-4 h-10 w-full rounded-full bg-white text-xs font-semibold text-black hover:bg-neutral-200"
              >
                <a
                  href="https://discord.gg/rennii"
                  target="_blank"
                  rel="noreferrer"
                >
                  {isVi ? "Mở Ticket Hỗ Trợ" : "Open Support Ticket"}
                  <ArrowUpRight className="ml-1 size-3.5" />
                </a>
              </Button>
            </div>
          </div>

          {/* Right Column (65%): Numbered Hairline Accordion */}
          <div ref={list.ref} style={list.style} className="lg:col-span-8">
            <Accordion
              type="single"
              collapsible
              defaultValue="faq-0"
              className="divide-y divide-white/10 border-y border-white/10"
            >
              {items.map((item, i) => (
                <AccordionItem
                  key={item.num}
                  value={`faq-${i}`}
                  className="border-none"
                >
                  <AccordionTrigger className="py-5 text-left hover:no-underline">
                    <div className="flex items-baseline gap-4 pr-4">
                      <span className="font-mono text-xs text-neutral-500">
                        {item.num}
                      </span>
                      <span className="text-base font-medium text-white">
                        {item.q}
                      </span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="pb-5 pl-9 text-sm leading-relaxed text-neutral-400">
                    {item.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </div>
      </div>
    </section>
  )
}

function ClosingCtaSection() {
  const { t } = useTranslation()
  const reveal = useReveal(0)
  return (
    <section className="relative z-10 px-6 py-32 md:px-10 md:py-40">
      <div
        ref={reveal.ref}
        style={reveal.style}
        className="mx-auto max-w-3xl text-center"
      >
        {/* <span className="inline-flex items-center rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs uppercase tracking-[0.2em] text-muted-foreground">
          Cross the veil
        </span> */}
        <h2 className="mt-5 text-4xl leading-tight font-semibold tracking-tight md:text-6xl">
          {t("landing.closing.title")}
        </h2>
        <p className="mx-auto mt-5 max-w-xl text-base text-muted-foreground md:text-lg">
          {t("landing.closing.subtitle")}
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Button
            asChild
            className="h-11 gap-2 rounded-full bg-foreground px-6 text-background hover:bg-foreground/90"
          >
            <Link to="/login">{t("landing.closing.getStarted")}</Link>
          </Button>
          <Button asChild variant="outline" className="h-11 rounded-full px-6">
            <Link to="/pricing">{t("landing.closing.viewPlans")}</Link>
          </Button>
        </div>
      </div>
    </section>
  )
}

type SiteFooterProps = {
  logoAnchorRef: React.RefObject<HTMLSpanElement | null>
  staticLogoRef: React.RefObject<HTMLImageElement | null>
  landed: boolean
}
function SiteFooter({ logoAnchorRef, staticLogoRef, landed }: SiteFooterProps) {
  const { t } = useTranslation()
  const { user } = useAuth()

  return (
    <footer className="relative z-10 border-t border-white/10 px-6 py-10 md:px-10 md:py-14">
      <div className="mx-auto flex max-w-7xl flex-col gap-10 md:grid md:grid-cols-[1.6fr_1fr_1fr_1fr] md:gap-10">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span
              ref={logoAnchorRef}
              aria-hidden="true"
              className="relative inline-flex size-7 shrink-0 items-center justify-center"
            >
              {/* Static in-flow logo. Hidden by default; the fly-down
                  completion path shows it (and hides the fixed-position
                  flying logo) so the landed logo scrolls natively with
                  the footer instead of chasing the anchor from JS. */}
              <img
                ref={staticLogoRef}
                src="/meilys-avatar.jpg"
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 size-full rounded-full object-cover ring-1 ring-white/15 opacity-0"
              />
            </span>
            <span
              className={cn(
                "inline-block overflow-hidden whitespace-nowrap font-mono text-base font-semibold tracking-wide align-middle transition-[max-width,opacity,margin-left] duration-500 ease-out",
                landed
                  ? "ml-0 max-w-[8rem] opacity-100 delay-[350ms]"
                  : "-ml-2 max-w-0 opacity-0",
              )}
            >
              {t("common.brand")}
            </span>
          </div>
          <p className="max-w-xs text-sm text-muted-foreground">
            {t("landing.footer.tagline")}
          </p>
        </div>

        {/* On mobile the three link columns share a compact 3-col grid so
            the footer doesn't stretch into a tall stack. On desktop
            `md:contents` dissolves this wrapper so the three groups
            become direct children of the outer grid again. */}
        <div className="grid grid-cols-3 gap-4 md:contents">
          <div className="space-y-3">
            <h3 className="text-[10px] font-semibold tracking-[0.18em] text-muted-foreground uppercase md:text-xs md:tracking-[0.2em]">
              {t("landing.footer.product")}
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  to="/dashboard"
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  {t("landing.footer.dashboard")}
                </Link>
              </li>
              <li>
                <Link
                  to="/pricing"
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  {t("landing.footer.pricing")}
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-[10px] font-semibold tracking-[0.18em] text-muted-foreground uppercase md:text-xs md:tracking-[0.2em]">
              {t("landing.footer.community")}
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <a
                  href="https://discord.gg/rennii"
                  target="_blank"
                  rel="noreferrer noopener"
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  {t("landing.footer.discord")}
                </a>
              </li>
              <li>
                <Link
                  to="/login"
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  {t("landing.footer.signIn")}
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-[10px] font-semibold tracking-[0.18em] text-muted-foreground uppercase md:text-xs md:tracking-[0.2em]">
              {t("landing.footer.legal")}
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  to="/terms"
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  {t("landing.footer.terms")}
                </Link>
              </li>
              <li>
                <Link
                  to="/privacy"
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  {t("landing.footer.privacy")}
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-10 flex max-w-7xl flex-col gap-3 border-t border-white/5 pt-6 text-xs text-muted-foreground md:mt-12 md:flex-row md:items-center md:justify-between md:gap-3">
        <div className="flex flex-col gap-1">
          <span>{t("landing.footer.copyright")}</span>
          <span className="text-[10px] text-muted-foreground/75">
            meilys @ version {__COMMIT_SHA__}. Security Infrastructure maintained by{" "}
            <a
              href="https://discord.com"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-foreground transition-colors"
            >
              hairnzx_
            </a>
            .
          </span>
        </div>
        <div className="flex items-center gap-4">
          {/* Language Switcher — appears in the footer for logged-out
              users once the shared-element logo has landed. Uses the same
              350ms delay as the brand text so both feel like a single
              coordinated reveal. */}
          {!user && (
            <div
              aria-hidden={!landed || undefined}
              className={cn(
                "transition-opacity duration-500 ease-out",
                landed
                  ? "opacity-100 delay-[350ms]"
                  : "pointer-events-none opacity-0",
              )}
            >
              <LanguageSwitcher />
            </div>
          )}
          <span className="opacity-70">{t("landing.footer.motto")}</span>
        </div>
      </div>
    </footer>
  )
}

export function LandingPage() {
  const { t } = useTranslation()
  const { user, discordProfile, isAdmin, logout } = useAuth()
  const [logoIntroDone, setLogoIntroDone] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [mobileMenuMounted, setMobileMenuMounted] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [pastHero, setPastHero] = useState(false)
  // Shared-element logo state — one <img> in the DOM travels between the
  // nav anchor and the footer anchor as the user scrolls. `landed` = at
  // footer. `rotationSteps` accumulates so each round trip rotates in the
  // same direction instead of un-spinning.
  const [landed, setLanded] = useState(false)
  const [rotationSteps, setRotationSteps] = useState(0)
  const navLogoAnchorRef = useRef<HTMLSpanElement | null>(null)
  const footerLogoAnchorRef = useRef<HTMLSpanElement | null>(null)
  const flyingLogoRef = useRef<HTMLImageElement | null>(null)
  // The landing notify banner sits in-flow between the header and the hero.
  // Its height is dynamic (0 when absent, taller with more/longer messages),
  // so we measure it and subtract it from the hero's min-height — otherwise
  // header + banner + hero overflow the first viewport instead of the hero
  // settling neatly below the banner.
  const notifyBannerRef = useRef<HTMLDivElement | null>(null)
  const [notifyBannerHeight, setNotifyBannerHeight] = useState(0)
  // In-flow logo rendered inside the footer anchor. While landed, the
  // flying logo is hidden and this one takes over — it scrolls natively
  // with the anchor so there's no per-frame JS position tracking to lag
  // behind momentum scrolling.
  const staticLogoRef = useRef<HTMLImageElement | null>(null)
  const landedRef = useRef(false)
  const fadingOutRef = useRef(false)
  // True while the down-flight itself is in progress (before landing).
  // The landing spin phase is treated as "already landed" for the
  // purposes of the scroll-up response, so it uses the fade+intro-spin
  // path rather than flying back.
  const inFlightRef = useRef(false)
  const isDesktop = useIsDesktop()
  useEffect(() => {
    if (isDesktop) {
      setMobileMenuOpen(false)
    }
  }, [isDesktop])

  // Native smooth scrolling for in-page anchor jumps + keyboard paging while
  // the landing is mounted (scoped so it doesn't affect the dashboard, where
  // instant jumps are preferable). Skipped under prefers-reduced-motion.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const root = document.documentElement
    const prev = root.style.scrollBehavior
    root.style.scrollBehavior = "smooth"
    return () => {
      root.style.scrollBehavior = prev
    }
  }, [])

  // Track the notify banner's rendered height so the hero can reserve exactly
  // that much space below the header. The banner mounts async (public fetch)
  // and its height reflows with content, so a ResizeObserver keeps it exact.
  useEffect(() => {
    const el = notifyBannerRef.current
    if (!el) return
    const measure = () => setNotifyBannerHeight(el.offsetHeight)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Keep the drawer mounted while its exit animation plays; unmount is
  // driven by onAnimationEnd so the timing matches the CSS exactly and
  // there's no visible flash between animation-end and unmount.
  useEffect(() => {
    if (mobileMenuOpen) setMobileMenuMounted(true)
  }, [mobileMenuOpen])

  // Lock body scroll while the mobile drawer is open — the drawer covers
  // the full viewport, so background scrolling behind it is disorienting.
  useEffect(() => {
    if (!mobileMenuOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prev
    }
  }, [mobileMenuOpen])

  // Header transitions from transparent → frosted glass once the user
  // scrolls past a few pixels. The 8px threshold keeps it settled at the
  // top and avoids jitter from browser rubber-band scrolling.
  useEffect(() => {
    let scheduled = false
    let cancelled = false
    let flyingTimer: number | null = null
    // The active flight, or null when the logo is simply pinned to an anchor.
    // `from` is the logo's live position captured once at launch; the
    // destination anchor is re-read every frame so the path tracks the footer
    // as the page scrolls instead of easing toward a stale endpoint (which is
    // what caused the mid-scroll lurch). Advanced by a self-sustaining rAF
    // pump so it completes even if the user stops scrolling mid-flight.
    let flight:
      | { start: number; down: boolean; from: { top: number; left: number } }
      | null = null
    // Last position we wrote to the flying logo, so an interrupted flight can
    // resume from wherever it currently is rather than snapping to an anchor.
    let curTop: number | null = null
    let curLeft: number | null = null
    const FLIGHT_MS = 650
    const FADE_OUT_MS = 140
    // Punchy ease-out — arrives crisply, no residual settling drift. Only the
    // rotation (transform) rides a CSS transition now; top/left are tweened in
    // JS below so scrolling can never restart a position transition.
    const FLIGHT_EASE = "cubic-bezier(0.22, 1, 0.36, 1)"
    const FLIGHT_TRANSITION = `transform ${FLIGHT_MS}ms ${FLIGHT_EASE}`
    const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)

    const setLogoPos = (top: number, left: number) => {
      const logo = flyingLogoRef.current
      if (!logo) return
      logo.style.top = `${top}px`
      logo.style.left = `${left}px`
      curTop = top
      curLeft = left
    }

    const update = () => {
      const now = performance.now()
      const y = window.scrollY
      setScrolled(y > 8)
      // Header is h-14 (3.5rem = 56px); trigger the brand-text collapse
      // once the user has scrolled past the halfway point of the hero.
      setPastHero(y > (window.innerHeight - 56) / 2)

      const footer = footerLogoAnchorRef.current
      const nav = navLogoAnchorRef.current
      const logo = flyingLogoRef.current
      if (!footer || !nav || !logo) return

      const footerRect = footer.getBoundingClientRect()
      const navRect = nav.getBoundingClientRect()
      // Hysteresis: fly down the moment the footer anchor enters the
      // viewport from below (1.0 — its top edge crosses the viewport
      // bottom), and only un-land once it's clearly off the bottom
      // (1.15 — 15% below viewport bottom, so the fade-out freeze point
      // stays off-screen and never flashes mid-screen). On tall mobile
      // viewports the previous 0.85 threshold could leave the anchor
      // still in the bottom 15% at page-bottom, which never triggered.
      const landThreshold = landedRef.current ? 1.15 : 1.0
      const shouldLand = footerRect.top < window.innerHeight * landThreshold

      if (shouldLand !== landedRef.current) {
        landedRef.current = shouldLand
        setLanded(shouldLand)
        if (flyingTimer !== null) {
          window.clearTimeout(flyingTimer)
          flyingTimer = null
        }
        const from = {
          top: curTop ?? navRect.top,
          left: curLeft ?? navRect.left,
        }
        if (shouldLand) {
          // Nav → footer: fly down with a single rotation over the course
          // of the flight. No extra landing spin — arrival is clean.
          fadingOutRef.current = false
          inFlightRef.current = true
          setRotationSteps((prev) => prev + 1)
          setLogoIntroDone(true)
          logo.style.opacity = "1"
          logo.style.animation = "none"
          logo.style.transition = "none"
          void logo.offsetWidth
          logo.style.transition = FLIGHT_TRANSITION
          if (staticLogoRef.current) {
            staticLogoRef.current.style.opacity = "0"
          }
          flight = { start: now, down: true, from }
        } else if (inFlightRef.current) {
          // Interrupted mid-flight → fly back up to the nav, starting from
          // wherever the logo currently is (`from`) so there's no snap.
          fadingOutRef.current = false
          setRotationSteps((prev) => prev + 1)
          setLogoIntroDone(true)
          logo.style.opacity = "1"
          logo.style.animation = "none"
          logo.style.transition = FLIGHT_TRANSITION
          if (staticLogoRef.current) {
            staticLogoRef.current.style.opacity = "0"
          }
          flight = { start: now, down: false, from }
        } else {
          // Landed → un-land: freeze at the footer, fade out, then hard-snap
          // to the nav and replay the intro spin for the next cycle.
          flight = null
          setLogoIntroDone(true)
          logo.style.transition = "none"
          logo.style.animation = "none"
          setLogoPos(footerRect.top, footerRect.left)
          logo.style.opacity = "1"
          if (staticLogoRef.current) {
            staticLogoRef.current.style.opacity = "0"
          }
          void logo.offsetWidth
          logo.style.transition = `opacity ${FADE_OUT_MS}ms ease-out`
          logo.style.opacity = "0"
          fadingOutRef.current = true
          flyingTimer = window.setTimeout(() => {
            const l = flyingLogoRef.current
            const navEl = navLogoAnchorRef.current
            if (!l || !navEl) {
              fadingOutRef.current = false
              flyingTimer = null
              return
            }
            const nr = navEl.getBoundingClientRect()
            l.style.transition = "none"
            setLogoPos(nr.top, nr.left)
            // Force the intro-spin's 0% state onto the element BEFORE the
            // animation attaches. If the browser sneaks a paint in between
            // the snap and the animation kick-in, we don't want a bright
            // rotate(0deg) scale(1) logo flashing at the nav (or anywhere
            // else) for one frame.
            l.style.opacity = "0"
            l.style.transform = "rotate(-180deg) scale(0.6)"
            // Clearing then re-assigning forces the animation to restart
            // cleanly even if the same name was set previously.
            l.style.animation = "none"
            void l.offsetWidth
            l.style.animation =
              "meilys-intro-spin 1200ms cubic-bezier(0.22, 1, 0.36, 1) both"
            setRotationSteps(0)
            setLogoIntroDone(false)
            fadingOutRef.current = false
            flyingTimer = null
          }, FADE_OUT_MS)
        }
      }

      if (flight) {
        // Tween top/left toward the live destination anchor. Because the
        // endpoint is re-read every frame and blended by a monotonic
        // time-based progress, scrolling mid-flight moves the whole path
        // with the page — no transition restart, no lurch.
        const p = easeOut(Math.min(1, (now - flight.start) / FLIGHT_MS))
        const to = flight.down ? footerRect : navRect
        setLogoPos(
          flight.from.top + (to.top - flight.from.top) * p,
          flight.from.left + (to.left - flight.from.left) * p,
        )
        if (p >= 1) {
          logo.style.transition = "none"
          if (flight.down) {
            // Hand off to the in-flow static footer logo.
            logo.style.opacity = "0"
            if (staticLogoRef.current) {
              staticLogoRef.current.style.opacity = "1"
            }
          }
          inFlightRef.current = false
          flight = null
        } else {
          schedule()
        }
      } else if (!fadingOutRef.current) {
        // Pinned (not flying, not fading): overlay the active anchor
        // instantly — no transition — so scrolling can't induce lag.
        const target = shouldLand ? footerRect : navRect
        setLogoPos(target.top, target.left)
      }
    }
    const schedule = () => {
      if (scheduled) return
      scheduled = true
      requestAnimationFrame(() => {
        scheduled = false
        if (!cancelled) update()
      })
    }
    update()
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule)
    return () => {
      cancelled = true
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
      if (flyingTimer !== null) window.clearTimeout(flyingTimer)
    }
  }, [])

  const displayName =
    discordProfile?.global_name ??
    discordProfile?.username ??
    user?.username ??
    ""
  const avatarUrl = user
    ? discordAvatarUrl(discordProfile, user.avatar, user.discord_id)
    : undefined
  const avatarFallbackUrl =
    (discordProfile?.id ?? user?.discord_id)
      ? defaultAvatarUrl(discordProfile?.id ?? user?.discord_id ?? "")
      : undefined
  const fallback = displayName ? initialsOf(displayName) : "?"

  return (
    <div className="relative overflow-x-clip bg-background text-foreground">
      {/* Seamless single full-viewport Obsidian Aurora Silk (Champagne & Silver) backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-80"
        style={{
          maskImage: "radial-gradient(ellipse 92% 85% at 50% 35%, black 40%, transparent 100%)",
          WebkitMaskImage: "radial-gradient(ellipse 92% 85% at 50% 35%, black 40%, transparent 100%)",
        }}
      >
        <ObsidianAuroraBackdrop contained intensity="normal" />
      </div>
      {/* Single shared logo element. Positioned via useEffect above — its
          top/left are updated to overlay whichever anchor placeholder is
          active (nav slot when at top, footer slot when scrolled down),
          and it spins one full turn during each cross-page flight. */}
      <img
        ref={flyingLogoRef}
        src="/meilys-avatar.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-50 size-7 rounded-full object-cover ring-1 ring-white/15 will-change-transform"
        style={{
          opacity: logoIntroDone ? undefined : 0,
          transform: logoIntroDone
            ? `rotate(${rotationSteps * 360}deg)`
            : undefined,
          animation: logoIntroDone
            ? undefined
            : "meilys-intro-spin 1200ms cubic-bezier(0.22, 1, 0.36, 1) both",
        }}
        onAnimationEnd={(e) => {
          if (e.animationName === "meilys-intro-spin")
            setLogoIntroDone(true)
        }}
      />
      {/* Gradual top-of-page blur behind the nav (replaces the header's own
          backdrop-blur + border). zIndex=-70 → page-target final z is 30,
          so it sits under the header (40) and flying logo/menu (50) but over
          page content (0): only scrolled-up content is blurred, nav stays sharp. */}
      <GradualBlur
        target="page"
        position="top"
        height="5rem"
        strength={4}
        divCount={8}
        curve="ease-out"
        opacity={scrolled ? 1 : 0}
        animated
        zIndex={-70}
      />
      <header
        className={cn(
          "sticky top-3 z-40 mx-auto flex h-13 w-[calc(100%-2rem)] max-w-5xl items-center justify-between rounded-full border border-white/10 bg-black/55 px-5 backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.45)] transition-all",
        )}
      >
          <div className="group/brand flex items-center gap-2 select-none">
            <span
              ref={navLogoAnchorRef}
              aria-hidden="true"
              className="relative inline-flex size-7 items-center justify-center"
            />
            <span
              className={cn(
                "inline-block overflow-hidden whitespace-nowrap font-mono text-base font-semibold tracking-wide align-middle transition-[max-width,opacity,margin-left] duration-500 ease-out",
                pastHero
                  ? "-ml-2 max-w-0 opacity-0"
                  : "ml-0 max-w-[8rem] opacity-100",
              )}
              style={introAnim(100)}
            >
              {t("common.brand")}
            </span>
          </div>

          {/* Desktop Navigation (md and up) */}
          <div
            className="animate-fade-in hidden items-center gap-6 md:flex"
            style={introAnim(400)}
          >
            {/* Standalone Language Switcher (only when not signed in) —
                collapses when landed so it can re-appear inside the
                footer. Wrapper handles the width+opacity transition; the
                inner component is left untouched. */}
            {!user && (
              <div
                aria-hidden={landed || undefined}
                className={cn(
                  "overflow-hidden transition-[max-width,opacity] duration-500 ease-out",
                  landed
                    ? "pointer-events-none max-w-0 opacity-0"
                    : "max-w-[6rem] opacity-100",
                )}
              >
                <LanguageSwitcher />
              </div>
            )}

            {/* Pricing — collapses when landed. */}
            <Link
              to="/pricing"
              aria-hidden={landed || undefined}
              tabIndex={landed ? -1 : undefined}
              className={cn(
                "inline-block overflow-hidden whitespace-nowrap font-mono text-xs font-semibold tracking-wider text-neutral-400 uppercase transition-[max-width,opacity,color] duration-500 ease-out hover:text-white",
                landed
                  ? "pointer-events-none max-w-0 opacity-0"
                  : "max-w-[6rem] opacity-100",
              )}
            >
              {t("landing.nav.pricing")}
            </Link>

            <a
              href="https://discord.gg/rennii"
              target="_blank"
              rel="noopener noreferrer"
              aria-hidden={landed || undefined}
              tabIndex={landed ? -1 : undefined}
              className={cn(
                "inline-block overflow-hidden whitespace-nowrap font-mono text-xs font-semibold tracking-wider text-neutral-400 uppercase transition-[max-width,opacity,color] duration-500 ease-out hover:text-white",
                landed
                  ? "pointer-events-none max-w-0 opacity-0"
                  : "max-w-[6rem] opacity-100",
              )}
            >
              discord
            </a>

            {/* Dashboard (only when signed in) — collapses when landed,
                same effect as Pricing. */}
            {user && (
              <Link
                to="/dashboard"
                aria-hidden={landed || undefined}
                tabIndex={landed ? -1 : undefined}
                className={cn(
                  "inline-block overflow-hidden whitespace-nowrap font-mono text-xs font-semibold tracking-wider text-neutral-400 uppercase transition-[max-width,opacity,color] duration-500 ease-out hover:text-white",
                  landed
                    ? "pointer-events-none max-w-0 opacity-0"
                    : "max-w-[7rem] opacity-100",
                )}
              >
                {t("landing.nav.dashboard")}
              </Link>
            )}

            {/* Discord Sign In / User Avatar */}
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex shrink-0 cursor-pointer items-center justify-center focus:outline-none">
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt={displayName}
                        onError={(e) => {
                          if (avatarFallbackUrl && e.currentTarget.src !== avatarFallbackUrl)
                            e.currentTarget.src = avatarFallbackUrl
                        }}
                        className="size-8 rounded-full border border-white/10 object-cover shadow-sm transition-colors hover:border-white/20"
                      />
                    ) : (
                      <div className="flex size-8 items-center justify-center rounded-full border border-white/10 bg-white/10 font-mono text-xs font-semibold text-white shadow-sm transition-colors hover:border-white/20">
                        {fallback}
                      </div>
                    )}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-56 border-white/10 bg-[#18181b] p-1 font-mono text-xs text-white"
                >
                  <DropdownMenuItem
                    asChild
                    className="cursor-pointer px-3 py-2 focus:bg-white/10 focus:text-white"
                  >
                    <Link to="/dashboard" className="w-full">
                      {t("landing.nav.dashboard")}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    asChild
                    className="cursor-pointer px-3 py-2 focus:bg-white/10 focus:text-white"
                  >
                    <Link to="/select" className="w-full">
                      {t("landing.nav.manageAccounts")}
                    </Link>
                  </DropdownMenuItem>
                  {isAdmin && (
                    <DropdownMenuItem
                      asChild
                      className="cursor-pointer px-3 py-2 text-emerald-300 focus:bg-emerald-500/15 focus:text-emerald-200"
                    >
                      <Link to="/admin" className="w-full">
                        Quản trị Admin
                      </Link>
                    </DropdownMenuItem>
                  )}

                  {/* Language Switcher inside Avatar dropdown */}
                  <DropdownMenuSeparator className="bg-white/10" />
                  <div className="flex items-center justify-between px-3 py-1.5 select-none">
                    <span className="text-[10px] tracking-wider text-neutral-400 uppercase">
                      {t("landing.nav.language", { defaultValue: "Language" })}
                    </span>
                    <LanguageSwitcher className="origin-right scale-90" />
                  </div>

                  <DropdownMenuSeparator className="bg-white/10" />
                  <DropdownMenuItem
                    onClick={() => logout()}
                    className="focus:text-destructive-foreground cursor-pointer px-3 py-2 text-red-400 focus:bg-destructive/20"
                  >
                    <LogOut className="size-4 text-red-400" />
                    <span>{t("landing.nav.logout")}</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button
                asChild
                className="h-9 gap-2 bg-transparent px-3 font-mono text-white shadow-none hover:bg-white/10"
              >
                <Link to="/login">
                  <DiscordIcon className="size-4 shrink-0" />
                  {/* "Sign in" text collapses toward the Discord logo when
                      landed — same text-dồn effect as the brand text. */}
                  <span
                    className={cn(
                      "inline-block overflow-hidden whitespace-nowrap transition-[max-width,opacity,margin-left] duration-500 ease-out",
                      landed
                        ? "-ml-2 max-w-0 opacity-0"
                        : "ml-0 max-w-[6rem] opacity-100",
                    )}
                  >
                    {t("landing.nav.signIn")}
                  </span>
                </Link>
              </Button>
            )}
          </div>

          {/* Mobile Navigation Burger Button (hidden on desktop) */}
          <div
            className="flex items-center gap-3 md:hidden"
            style={introAnim(400)}
          >
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="group relative cursor-pointer p-1.5 text-white transition-all duration-300 hover:scale-110 hover:text-white active:scale-90 focus:outline-none"
              aria-label="Toggle menu"
              aria-expanded={mobileMenuOpen}
            >
              <span className="relative block size-5">
                <Plus
                  className={cn(
                    "absolute inset-0 size-5 transition-transform duration-300 ease-out",
                    mobileMenuOpen ? "rotate-[135deg]" : "rotate-0"
                  )}
                  strokeWidth={2.25}
                />
              </span>
            </button>
          </div>
        </header>

      <div ref={notifyBannerRef}>
        <LandingNotifyBanner />
      </div>

      <div
        className="relative flex flex-col"
        style={{ minHeight: `calc(100svh - 5rem - ${notifyBannerHeight}px)` }}
      >
        {/* Mobile Drawer Overlay */}
        {mobileMenuMounted && (
          <div
            data-state={mobileMenuOpen ? "open" : "closed"}
            onAnimationEnd={(e) => {
              if (e.target !== e.currentTarget) return
              if (!mobileMenuOpen) setMobileMenuMounted(false)
            }}
            className="fixed inset-x-0 top-14 bottom-0 z-50 border-t border-white/5 bg-background/40 backdrop-blur-xl duration-300 fill-mode-forwards md:hidden supports-[backdrop-filter]:bg-background/20 data-[state=open]:animate-in data-[state=open]:slide-in-from-left data-[state=open]:fade-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-left data-[state=closed]:fade-out"
          >
            <div className="flex h-full flex-col p-6">
              {/* If logged in: User Profile summary */}
              {user && (
                <div className="flex items-center gap-3 border-b border-white/5 pb-6">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={displayName}
                      onError={(e) => {
                        if (avatarFallbackUrl && e.currentTarget.src !== avatarFallbackUrl)
                          e.currentTarget.src = avatarFallbackUrl
                      }}
                      className="size-10 rounded-full border border-white/10 object-cover"
                    />
                  ) : (
                    <div className="flex size-10 items-center justify-center rounded-full border border-white/10 bg-white/10 font-mono text-sm font-semibold text-white">
                      {fallback}
                    </div>
                  )}
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-bold text-white">
                      {displayName}
                    </span>
                    <span className="truncate text-xs text-neutral-400">
                      @{discordProfile?.username ?? user.username}
                    </span>
                  </div>
                </div>
              )}

              <nav className={cn("flex flex-col space-y-4", user && "mt-6")}>
                {user && (
                  <Link
                    to="/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-2 font-mono text-sm font-semibold tracking-wider text-neutral-200 uppercase transition-colors hover:text-white"
                  >
                    {t("landing.nav.dashboard")}
                  </Link>
                )}

                <Link
                  to="/pricing"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2 font-mono text-sm font-semibold tracking-wider text-neutral-200 uppercase transition-colors hover:text-white"
                >
                  {t("landing.nav.pricing")}
                </Link>

                {user && (
                  <Link
                    to="/select"
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-2 font-mono text-sm font-semibold tracking-wider text-neutral-200 uppercase transition-colors hover:text-white"
                  >
                    {t("landing.nav.manageAccounts")}
                  </Link>
                )}
              </nav>

              <div className="mt-auto space-y-4 border-t border-white/5 pt-6">
                {/* Language Switcher */}
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs tracking-wider text-neutral-400 uppercase">
                    {t("landing.nav.language", { defaultValue: "Language" })}
                  </span>
                  <LanguageSwitcher />
                </div>

                {/* Log out or Sign in */}
                {user ? (
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false)
                      logout()
                    }}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 py-2.5 font-mono text-sm font-semibold tracking-wider text-red-400 transition-all hover:bg-destructive/20"
                  >
                    <LogOut className="size-4" />
                    {t("landing.nav.logout").toUpperCase()}
                  </button>
                ) : (
                  <Button
                    asChild
                    className="h-11 w-full gap-2 bg-[#5865F2] font-mono text-white hover:bg-[#4752c4]"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Link to="/login">
                      <DiscordIcon className="size-4" />
                      {t("landing.nav.signIn")}
                    </Link>
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}

        <main className="relative z-10 flex flex-1 items-center px-6 md:px-10">
          <style>{`
            @keyframes meilys-blur-in {
              0% { opacity: 0; filter: blur(12px); transform: translateY(6px); }
              60% { opacity: 1; }
              99% { opacity: 1; filter: blur(0); transform: translateY(0); }
              100% { opacity: 1; transform: translateY(0); }
            }
            @keyframes meilys-intro-spin {
              0% { opacity: 0; transform: rotate(-180deg) scale(0.6); }
              100% { opacity: 1; transform: rotate(0deg) scale(1); }
            }
            @keyframes meilys-float {
              0%, 100% { transform: translateY(0px) rotate(0deg); }
              50% { transform: translateY(-10px) rotate(0.8deg); }
            }
          `}</style>
          <div className="relative mx-auto flex w-full max-w-6xl flex-col items-center py-8 md:py-12">
            <div className="grid w-full grid-cols-1 items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
              <div className="flex flex-col items-center text-center md:items-start md:text-left">
                <h1
                  className="max-w-3xl text-4xl leading-[1.04] font-semibold tracking-tight text-white md:text-6xl"
                  style={introAnim(120)}
                >
                  {t("landing.hero.titleLine1")} <br />{" "}
                  <span className="text-neutral-300">{t("landing.hero.titleLine2")}</span>
                </h1>
                <p
                  className="mt-5 max-w-xl text-base leading-relaxed text-neutral-400 md:text-lg"
                  style={introAnim(260)}
                >
                  {t("landing.hero.subtitle")}
                </p>

                <div className="mt-8 flex flex-wrap items-center justify-center gap-3 md:justify-start">
                  <Button
                    asChild
                    className="h-11 gap-2 rounded-full bg-white px-7 font-semibold text-black shadow-[0_10px_30px_rgba(255,255,255,0.18)] transition-all hover:bg-neutral-200 active:scale-[0.98]"
                    style={introAnim(420)}
                  >
                    <Link to="/login">{t("landing.hero.getStarted")}</Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    className="h-11 rounded-full border-white/15 bg-white/[0.03] px-7 text-white backdrop-blur-md transition-all hover:border-white/30 hover:bg-white/[0.08] active:scale-[0.98]"
                    style={introAnim(540)}
                  >
                    <Link to="/pricing">Xem bảng giá</Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    className="h-11 gap-2.5 rounded-full border-[#5865F2]/35 bg-[#5865F2]/12 px-7 text-white backdrop-blur-md transition-all hover:border-[#5865F2]/60 hover:bg-[#5865F2]/22 active:scale-[0.98]"
                    style={introAnim(640)}
                  >
                    <a
                      href="https://discord.gg/rennii"
                      target="_blank"
                      rel="noreferrer"
                    >
                      <DiscordIcon className="size-4" />
                      <span>Discord</span>
                    </a>
                  </Button>
                </div>
              </div>

              {/* Clean Borderless Dual RPC Profile Showcase with Floating & Hover Depth */}
              <div
                className="relative flex min-h-[380px] items-center justify-center lg:justify-end"
                style={introAnim(380)}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 m-auto h-80 w-80 rounded-full bg-sky-500/12 blur-[95px]"
                />
                <img
                  src="/assets/rpc-profile-2.png"
                  alt="Meilys Live Activity Preview"
                  style={{ animation: "meilys-float 6.6s ease-in-out 0.6s infinite" }}
                  className="relative z-10 -mr-10 mt-10 hidden h-auto w-[44%] max-w-[215px] -rotate-3 rounded-2xl object-cover shadow-[0_30px_70px_-12px_rgba(0,0,0,0.85)] transition-all duration-500 hover:z-30 hover:rotate-0 hover:scale-[1.04] sm:block"
                />
                <img
                  src="/assets/rpc-profile.jpg"
                  alt="Meilys RPC Profile Showcase"
                  style={{ animation: "meilys-float 5.4s ease-in-out infinite" }}
                  className="relative z-20 h-auto w-[54%] max-w-[255px] rotate-1 rounded-2xl object-cover shadow-[0_35px_90px_-10px_rgba(0,0,0,0.92)] transition-all duration-500 hover:rotate-0 hover:scale-[1.04]"
                />
              </div>
            </div>
          </div>
        </main>
      </div>

      <RpcCustomizationSection />
      <VoiceCampingSection />
      <AutoQuestShowcaseSection />
      <FaqSection />
      <ClosingCtaSection />
      <SiteFooter
        logoAnchorRef={footerLogoAnchorRef}
        staticLogoRef={staticLogoRef}
        landed={landed}
      />
    </div>
  )
}
export default LandingPage
