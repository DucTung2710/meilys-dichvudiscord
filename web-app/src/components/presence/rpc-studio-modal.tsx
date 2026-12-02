import * as React from "react"
import {
  Check,
  ChevronDown,
  Clock,
  Gamepad2,
  ImageIcon,
  Layers,
  Monitor,
  MousePointerClick,
  Music2,
  Play,
  RotateCcw,
  Smartphone,
  Sparkles,
  Trophy,
  Tv,
  X,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { RpcPreview } from "@/components/presence/rpc-preview"
import type { PresenceConfig } from "@/lib/api/presence"
import { VariablePickerButton } from "@/lib/variables"
import { cn } from "@/lib/utils"

type StudioTab = "core" | "media" | "time" | "buttons"

type ActivityOption = {
  id: string
  type: number
  label: string
  presetName?: string
  icon: React.ReactNode
}

const ACTIVITY_OPTIONS: ActivityOption[] = [
  {
    id: "playing",
    type: 0,
    label: "Đang chơi",
    icon: <Gamepad2 className="size-4 text-emerald-400" />,
  },
  {
    id: "watching",
    type: 3,
    label: "Đang xem",
    icon: <Tv className="size-4 text-emerald-400" />,
  },
  {
    id: "listening",
    type: 2,
    label: "Đang nghe",
    icon: <Music2 className="size-4 text-emerald-400" />,
  },
  {
    id: "streaming",
    type: 1,
    label: "Đang stream",
    icon: <Play className="size-4 text-emerald-400" />,
  },
  {
    id: "competing",
    type: 5,
    label: "Đang thi đấu",
    icon: <Trophy className="size-4 text-emerald-400" />,
  },
  {
    id: "spotify",
    type: 2,
    label: "Spotify",
    presetName: "Spotify",
    icon: (
      <svg viewBox="0 0 24 24" className="size-4 text-[#1DB954]" fill="currentColor">
        <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm4.58 14.42a.62.62 0 0 1-.86.21c-2.36-1.44-5.33-1.77-8.83-.97a.62.62 0 1 1-.28-1.22c3.83-.88 7.12-.5 9.76 1.12.29.18.38.57.21.86Zm1.22-2.72a.78.78 0 0 1-1.07.26c-2.7-1.66-6.82-2.14-10.01-1.17a.78.78 0 0 1-.46-1.49c3.65-1.11 8.19-.57 11.29 1.33.36.22.48.7.25 1.07Zm.11-2.83c-3.24-1.92-8.58-2.1-11.67-1.16a.94.94 0 1 1-.54-1.79c3.55-1.08 9.45-.87 13.17 1.34a.94.94 0 0 1-.96 1.61Z" />
      </svg>
    ),
  },
]

function MetaQuestIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className={className}>
      <path d="M12 12c-1.8-2.8-3.6-4.2-5.4-4.2a4.2 4.2 0 1 0 0 8.4c1.8 0 3.6-1.4 5.4-4.2Zm0 0c1.8 2.8 3.6 4.2 5.4 4.2a4.2 4.2 0 1 0 0-8.4c-1.8 0-3.6 1.4-5.4 4.2Z" />
    </svg>
  )
}

function XboxIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M6.8 6.8c2.6 1.7 5.2 5 5.2 5s2.6-3.3 5.2-5M6.2 17.4c2.4-2.8 5.8-5.4 5.8-5.4s3.4 2.6 5.8 5.4" />
    </svg>
  )
}

function PlayStationIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M10.4 4.2v14.1l2.8.9V7.8c0-.8.3-1.3.9-1.1.7.2.9.8.9 1.6v4.6c1.9.9 3.4 0 3.4-2.5 0-2.6-.9-3.7-3.6-4.7-1.2-.4-3-.9-4.4-1.5Zm-6.8 11c-1.4.8-1.2 2.2.7 2.8 1.5.5 3.4.4 4.9-.2v-1.7l-1.9.6c-.8.2-1.5 0-1.7-.3-.2-.4.3-.8 1.2-1.1l2.4-.8v-1.7l-5.6 2.4Zm16.9-.1c-1.3-.4-2.8-.4-4.1.1l-2.3.8v1.7l3.1-1c.8-.3 1.5-.1 1.7.3.2.4-.3.8-1.2 1.1l-3.6 1.2v1.7l5.8-2c1.7-.6 2.2-2.9.6-3.9Z" />
    </svg>
  )
}

const PLATFORM_OPTIONS = [
  {
    value: "desktop",
    label: "Máy tính",
    icon: <Monitor className="size-4 text-neutral-300" />,
  },
  {
    value: "meta_quest",
    label: "Meta Quest",
    icon: <MetaQuestIcon className="size-4 text-neutral-300" />,
  },
  {
    value: "xbox",
    label: "Xbox",
    icon: <XboxIcon className="size-4 text-neutral-300" />,
  },
  {
    value: "ps5",
    label: "PlayStation",
    icon: <PlayStationIcon className="size-4 text-neutral-300" />,
  },
  {
    value: "samsung",
    label: "Samsung",
    icon: <Smartphone className="size-4 text-neutral-300" />,
  },
]

const QUICK_VARS = [
  "{hour:2}:{min:2}",
  "{en=date:1}",
  "{uptime:full}",
  "{temp:c}",
  "{city}",
  "{servers}",
]

const QUICK_TEMPLATES = [
  {
    label: "Coding",
    patch: {
      type: 0,
      name: "Visual Studio Code",
      details: "Editing meilys-core.ts",
      state: "{hour:2}:{min:2} · {en=date:1}",
      large_image: "https://i.pinimg.com/1200x/35/cf/89/35cf89c145971daa523729c9fee64602.jpg",
      platform: "desktop",
    },
  },
  {
    label: "Night Shift",
    patch: {
      type: 0,
      name: "Meta Quest ∞",
      details: "{hour:2}:{min:2} ✦ {en=date:1}",
      state: "code 12 tiếng 1 ngày",
      large_image: "https://i.pinimg.com/736x/a5/36/40/a53640f87ec9edef222e96677e929584.jpg",
      platform: "meta_quest",
    },
  },
  {
    label: "Spotify",
    patch: {
      type: 2,
      name: "Spotify",
      details: "Midnight Session",
      state: "LO-FI · {temp:c} {city}",
      large_image: "https://i.pinimg.com/736x/b4/81/69/b48169e5a141f4ad14cbb9e2fd3ac743.jpg",
      platform: "desktop",
    },
  },
  {
    label: "Meilys",
    patch: {
      type: 3,
      name: "Meilys",
      details: "own your presence,",
      state: "uptime {uptime:full} · {servers} servers",
      large_image: "https://i.pinimg.com/736x/c2/85/0a/c2850a12176b926a7c91ccddb0e77569.jpg",
      platform: "desktop",
    },
  },
]

const ASSET_PRESETS = [
  {
    label: "Dark Anime",
    url: "https://i.pinimg.com/736x/c2/85/0a/c2850a12176b926a7c91ccddb0e77569.jpg",
  },
  {
    label: "Cat Night",
    url: "https://i.pinimg.com/736x/a5/36/40/a53640f87ec9edef222e96677e929584.jpg",
  },
  {
    label: "Cyber",
    url: "https://i.pinimg.com/1200x/35/cf/89/35cf89c145971daa523729c9fee64602.jpg",
  },
  {
    label: "Aesthetic",
    url: "https://i.pinimg.com/736x/b4/81/69/b48169e5a141f4ad14cbb9e2fd3ac743.jpg",
  },
]

function appendToken(
  setter: React.Dispatch<React.SetStateAction<string>>,
  token: string,
  maxLen: number,
) {
  setter((prev) => `${prev}${prev && !prev.endsWith(" ") ? " " : ""}${token}`.slice(0, maxLen))
}

function normalizeUrl(raw: string): string {
  const t = raw.trim()
  if (!t) return "https://discord.gg/rennii"
  if (/^https?:\/\//i.test(t) || t.startsWith("{")) return t
  return `https://${t}`
}

export function RpcStudioModal({
  open,
  onOpenChange,
  initialConfig,
  saving,
  onSave,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  initialConfig: PresenceConfig | null
  saving: boolean
  onSave: (payload: {
    id?: number
    name: string
    data: Record<string, unknown>
  }) => Promise<void> | void
}) {
  const [tab, setTab] = React.useState<StudioTab>("core")
  const [presetName, setPresetName] = React.useState("Meilys RPC")
  const [type, setType] = React.useState(0)
  const [isSpotify, setIsSpotify] = React.useState(false)
  const [platform, setPlatform] = React.useState("meta_quest")
  const [appName, setAppName] = React.useState("Meta Quest ∞")
  const [details, setDetails] = React.useState("iam the god")
  const [stateText, setStateText] = React.useState("god c++")
  const [largeImage, setLargeImage] = React.useState(
    "https://i.pinimg.com/736x/a5/36/40/a53640f87ec9edef222e96677e929584.jpg",
  )
  const [largeText, setLargeText] = React.useState("Meilys")
  const [smallImage, setSmallImage] = React.useState("")
  const [smallText, setSmallText] = React.useState("")
  const [timerMode, setTimerMode] = React.useState<"elapsed" | "none" | "countdown">("elapsed")
  const [elapsedHours, setElapsedHours] = React.useState(0)
  const [elapsedMins, setElapsedMins] = React.useState(2)
  const [elapsedSecs, setElapsedSecs] = React.useState(5)
  const [countdownMins, setCountdownMins] = React.useState(60)
  const [partyCur, setPartyCur] = React.useState("")
  const [partyMax, setPartyMax] = React.useState("")
  const [btn1Label, setBtn1Label] = React.useState("Join Meilys")
  const [btn1Url, setBtn1Url] = React.useState("https://discord.gg/rennii")
  const [btn2Label, setBtn2Label] = React.useState("")
  const [btn2Url, setBtn2Url] = React.useState("")
  const [actMenuOpen, setActMenuOpen] = React.useState(false)
  const [platMenuOpen, setPlatMenuOpen] = React.useState(false)

  React.useEffect(() => {
    if (!open) return
    const d = (initialConfig?.data ?? {}) as Record<string, unknown>
    const assets = (d.assets as Record<string, unknown> | undefined) ?? {}
    const party = (d.party as { size?: [number, number] } | undefined) ?? {}
    const btns = Array.isArray(d.buttons) ? d.buttons : []
    const meta = (d.metadata as { button_urls?: string[] } | undefined) ?? {}
    const nextType = typeof d.type === "number" ? d.type : 0
    const nextApp = typeof d.name === "string" && d.name ? d.name : "Meilys"

    setPresetName(initialConfig?.name || "Meilys RPC")
    setType(nextType)
    setIsSpotify(nextType === 2 && nextApp.toLowerCase() === "spotify")
    setPlatform(typeof d.platform === "string" ? d.platform : "desktop")
    setAppName(nextApp)
    setDetails(typeof d.details === "string" ? d.details : "")
    setStateText(typeof d.state === "string" ? d.state : "")
    setLargeImage(
      typeof assets.large_image === "string"
        ? assets.large_image
        : "https://i.pinimg.com/736x/a5/36/40/a53640f87ec9edef222e96677e929584.jpg",
    )
    setLargeText(typeof assets.large_text === "string" ? assets.large_text : "")
    setSmallImage(typeof assets.small_image === "string" ? assets.small_image : "")
    setSmallText(typeof assets.small_text === "string" ? assets.small_text : "")
    const ts = (d.timestamps as { start?: number; end?: number; offset_seconds?: number; countdown_seconds?: number } | undefined) ?? {}
    if (!d.timestamps) {
      setTimerMode("elapsed")
      setElapsedHours(0)
      setElapsedMins(0)
      setElapsedSecs(0)
    } else if (typeof ts.countdown_seconds === "number" || typeof ts.end === "number") {
      setTimerMode("countdown")
      const cSec =
        typeof ts.countdown_seconds === "number"
          ? ts.countdown_seconds
          : Math.max(1, Math.round(((ts.end ?? 0) - (ts.start ?? Date.now())) / 1000))
      setCountdownMins(Math.max(1, Math.round(cSec / 60)))
    } else {
      setTimerMode("elapsed")
      const oSec =
        typeof ts.offset_seconds === "number"
          ? ts.offset_seconds
          : typeof ts.start === "number"
            ? Math.max(0, Math.round((Date.now() - ts.start) / 1000))
            : 0
      setElapsedHours(Math.floor(oSec / 3600))
      setElapsedMins(Math.floor((oSec % 3600) / 60))
      setElapsedSecs(oSec % 60)
    }
    setPartyCur(party.size?.[0] != null ? String(party.size[0]) : "")
    setPartyMax(party.size?.[1] != null ? String(party.size[1]) : "")
    setBtn1Label(typeof btns[0] === "string" ? btns[0] : "")
    setBtn1Url(typeof meta.button_urls?.[0] === "string" ? meta.button_urls[0] : "")
    setBtn2Label(typeof btns[1] === "string" ? btns[1] : "")
    setBtn2Url(typeof meta.button_urls?.[1] === "string" ? meta.button_urls[1] : "")
  }, [open, initialConfig])

  const liveData = React.useMemo(() => {
    const data: Record<string, unknown> = {
      type,
      platform,
      name: (isSpotify ? "Spotify" : appName.trim()) || "Meilys",
      ...(isSpotify ? { id: "spotify:1" } : {}),
    }
    if (details.trim()) data.details = details.trim()
    if (stateText.trim()) data.state = stateText.trim()
    if (largeImage.trim() || smallImage.trim()) {
      data.assets = {
        ...(largeImage.trim() ? { large_image: largeImage.trim() } : {}),
        ...(largeText.trim() ? { large_text: largeText.trim() } : {}),
        ...(smallImage.trim() ? { small_image: smallImage.trim() } : {}),
        ...(smallText.trim() ? { small_text: smallText.trim() } : {}),
      }
    }
    const offsetSec = Math.max(
      0,
      (Number(elapsedHours) || 0) * 3600 +
        (Number(elapsedMins) || 0) * 60 +
        (Number(elapsedSecs) || 0),
    )
    const countSec = Math.max(60, (Number(countdownMins) || 1) * 60)
    if (timerMode === "elapsed") {
      data.timestamps = {
        start: Date.now() - offsetSec * 1000,
        offset_seconds: offsetSec,
      }
    } else if (timerMode === "countdown") {
      data.timestamps = {
        start: Date.now(),
        end: Date.now() + countSec * 1000,
        countdown_seconds: countSec,
      }
    }
    const p1 = Number(partyCur)
    const p2 = Number(partyMax)
    if (Number.isFinite(p1) && Number.isFinite(p2) && p1 > 0 && p2 >= p1) {
      data.party = { size: [p1, p2] }
    }
    const buttons: string[] = []
    const button_urls: string[] = []
    if (btn1Label.trim()) {
      buttons.push(btn1Label.trim())
      button_urls.push(normalizeUrl(btn1Url))
    }
    if (btn2Label.trim()) {
      buttons.push(btn2Label.trim())
      button_urls.push(normalizeUrl(btn2Url))
    }
    if (buttons.length > 0) {
      data.buttons = buttons
      data.metadata = { button_urls }
    }
    return data
  }, [
    type,
    isSpotify,
    platform,
    appName,
    details,
    stateText,
    largeImage,
    largeText,
    smallImage,
    smallText,
    timerMode,
    elapsedHours,
    elapsedMins,
    elapsedSecs,
    countdownMins,
    partyCur,
    partyMax,
    btn1Label,
    btn1Url,
    btn2Label,
    btn2Url,
  ])

  const previewConfig = React.useMemo<PresenceConfig>(
    () => ({
      id: initialConfig?.id ?? -1,
      kind: "rich",
      name: presetName || "Live",
      data: liveData,
      created_at: "",
      updated_at: "",
    }),
    [initialConfig?.id, presetName, liveData],
  )

  const currentActivity =
    ACTIVITY_OPTIONS.find((a) => (isSpotify ? a.id === "spotify" : a.type === type && a.id !== "spotify")) ??
    ACTIVITY_OPTIONS[0]

  const currentPlatform =
    PLATFORM_OPTIONS.find((p) => p.value === platform) ?? PLATFORM_OPTIONS[0]

  const resetFields = () => {
    setAppName("Meilys")
    setDetails("")
    setStateText("")
    setLargeText("")
    setSmallImage("")
    setSmallText("")
    setPartyCur("")
    setPartyMax("")
    setBtn1Label("")
    setBtn1Url("")
    setBtn2Label("")
    setBtn2Url("")
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="!w-[95vw] !max-w-[1120px] overflow-hidden rounded-3xl border border-white/[0.12] bg-[#0a0b0e]/95 p-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.09),0_36px_110px_rgba(0,0,0,0.9)] backdrop-blur-2xl duration-300"
      >
        <style>{`
          @keyframes rpcStudioTabIn {
            from { opacity: 0; transform: translateY(6px); filter: blur(4px); }
            to { opacity: 1; transform: translateY(0); filter: blur(0); }
          }
        `}</style>

        {/* Top Studio Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-white/[0.02] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-xl border border-white/15 bg-white/[0.07] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
              <Sparkles className="size-4 text-white transition-transform duration-500 hover:rotate-12" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight text-white">
                Meilys RPC Studio
              </h2>
              <p className="text-xs text-neutral-400">
                Preset đang chỉnh:{" "}
                <span className="font-medium text-neutral-200">{presetName || "Mới"}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {QUICK_TEMPLATES.map((tpl) => (
              <button
                key={tpl.label}
                type="button"
                onClick={() => {
                  setType(tpl.patch.type)
                  setIsSpotify(tpl.patch.type === 2 && tpl.patch.name === "Spotify")
                  setAppName(tpl.patch.name)
                  setDetails(tpl.patch.details)
                  setStateText(tpl.patch.state)
                  setLargeImage(tpl.patch.large_image)
                  setPlatform(tpl.patch.platform)
                }}
                className="cursor-pointer rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium text-neutral-300 transition-all duration-200 hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/12 hover:text-white active:scale-95"
              >
                + {tpl.label}
              </button>
            ))}
            <button
              type="button"
              onClick={resetFields}
              title="Làm trống các trường"
              className="flex size-8 cursor-pointer items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-neutral-400 transition-all hover:bg-white/10 hover:text-white active:scale-90"
            >
              <RotateCcw className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-neutral-400 transition-all hover:bg-white/10 hover:text-white active:scale-90"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* Distinct Meilys Horizontal Section Tabs + Fluid Animated Editor Stage */}
        <div className="grid max-h-[72vh] grid-cols-1 overflow-y-auto lg:grid-cols-[1.22fr_0.78fr]">
          {/* Left Editor Stage */}
          <div className="flex flex-col gap-5 border-b border-white/[0.08] p-6 lg:border-r lg:border-b-0">
            {/* Horizontal Animated Pill Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/[0.07] bg-black/40 p-1.5">
              {[
                { id: "core", label: "Thông tin chính", icon: Gamepad2 },
                { id: "media", label: "Hình ảnh", icon: ImageIcon },
                { id: "time", label: "Thời gian & Party", icon: Clock },
                { id: "buttons", label: "Nút bấm", icon: MousePointerClick },
              ].map((t) => {
                const Icon = t.icon
                const active = tab === t.id
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id as StudioTab)}
                    className={cn(
                      "inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-all duration-200 active:scale-[0.97]",
                      active
                        ? "bg-white text-black shadow-[0_4px_16px_rgba(255,255,255,0.18)]"
                        : "text-neutral-400 hover:bg-white/[0.06] hover:text-white",
                    )}
                  >
                    <Icon className="size-3.5 shrink-0" />
                    <span className="truncate">{t.label}</span>
                  </button>
                )
              })}
            </div>

            {tab === "core" && (
              <div
                key="core"
                style={{ animation: "rpcStudioTabIn 240ms cubic-bezier(0.22, 1, 0.36, 1) both" }}
                className="flex flex-col gap-4"
              >
                <div>
                  <div className="mb-1.5 flex justify-between text-xs font-medium text-neutral-300">
                    <span>Tên Preset</span>
                    <span className="font-mono text-[11px] text-neutral-500">
                      {presetName.length}/64
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      value={presetName}
                      maxLength={64}
                      onChange={(e) => setPresetName(e.target.value)}
                      placeholder="Tên preset..."
                      className="h-10 flex-1 rounded-xl border-white/10 bg-[#121318] transition-colors focus:border-white/30"
                    />
                    <VariablePickerButton
                      compact
                      onInsert={(tk) => appendToken(setPresetName, tk, 64)}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex justify-between text-xs font-medium text-neutral-300">
                    <span>Tên ứng dụng / Game (Title)</span>
                    <span className="font-mono text-[11px] text-neutral-500">
                      {appName.length}/128
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      value={appName}
                      maxLength={128}
                      disabled={isSpotify}
                      onChange={(e) => setAppName(e.target.value)}
                      placeholder="Ví dụ: Meta Quest ∞, Visual Studio Code..."
                      className="h-10 flex-1 rounded-xl border-white/10 bg-[#121318] transition-colors focus:border-white/30"
                    />
                    {!isSpotify && (
                      <VariablePickerButton
                        compact
                        onInsert={(tk) => appendToken(setAppName, tk, 128)}
                      />
                    )}
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex justify-between text-xs font-medium text-neutral-300">
                    <span>Dòng chi tiết (Details)</span>
                    <span className="font-mono text-[11px] text-neutral-500">
                      {details.length}/128
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      value={details}
                      maxLength={128}
                      onChange={(e) => setDetails(e.target.value)}
                      placeholder="Ví dụ: {hour:2}:{min:2} ✦ {en=date:1}"
                      className="h-10 flex-1 rounded-xl border-white/10 bg-[#121318] transition-colors focus:border-white/30"
                    />
                    <VariablePickerButton
                      compact
                      onInsert={(tk) => appendToken(setDetails, tk, 128)}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex justify-between text-xs font-medium text-neutral-300">
                    <span>Dòng trạng thái (State)</span>
                    <span className="font-mono text-[11px] text-neutral-500">
                      {stateText.length}/128
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      value={stateText}
                      maxLength={128}
                      onChange={(e) => setStateText(e.target.value)}
                      placeholder="Ví dụ: uptime {uptime:full} · {temp:c} {city}"
                      className="h-10 flex-1 rounded-xl border-white/10 bg-[#121318] transition-colors focus:border-white/30"
                    />
                    <VariablePickerButton
                      compact
                      onInsert={(tk) => appendToken(setStateText, tk, 128)}
                    />
                  </div>
                </div>

                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-3.5">
                  <div className="mb-2 text-[11px] font-semibold tracking-wider text-neutral-400 uppercase">
                    Chèn nhanh biến phổ biến vào State
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_VARS.map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => appendToken(setStateText, v, 128)}
                        className="cursor-pointer rounded-lg border border-white/10 bg-black/50 px-2.5 py-1 font-mono text-xs text-sky-300 transition-all hover:-translate-y-0.5 hover:border-sky-400/40 hover:bg-white/10 active:scale-95"
                      >
                        + {v}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === "media" && (
              <div
                key="media"
                style={{ animation: "rpcStudioTabIn 240ms cubic-bezier(0.22, 1, 0.36, 1) both" }}
                className="flex flex-col gap-4"
              >
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-neutral-300">
                    URL Ảnh Lớn (Large Image)
                  </label>
                  <Input
                    value={largeImage}
                    onChange={(e) => setLargeImage(e.target.value)}
                    placeholder="https://i.pinimg.com/... (ảnh HTTPS công khai)"
                    className="h-10 rounded-xl border-white/10 bg-[#121318] transition-colors focus:border-white/30"
                  />
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {ASSET_PRESETS.map((a) => (
                      <button
                        key={a.url}
                        type="button"
                        onClick={() => setLargeImage(a.url)}
                        className={cn(
                          "flex cursor-pointer items-center gap-2 rounded-xl border px-2.5 py-1.5 text-xs transition-all duration-200 hover:-translate-y-0.5 active:scale-95",
                          largeImage === a.url
                            ? "border-white/45 bg-white/15 text-white shadow-sm"
                            : "border-white/10 bg-white/[0.03] text-neutral-300 hover:bg-white/10",
                        )}
                      >
                        <img src={a.url} alt="" className="size-5 rounded-md object-cover" />
                        <span>{a.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-neutral-300">
                    Chú thích Ảnh Lớn (Hover Text)
                  </label>
                  <div className="flex items-center gap-2">
                    <Input
                      value={largeText}
                      onChange={(e) => setLargeText(e.target.value)}
                      placeholder="Meilys · {uptime:full}"
                      className="h-10 flex-1 rounded-xl border-white/10 bg-[#121318]"
                    />
                    <VariablePickerButton
                      compact
                      onInsert={(tk) => appendToken(setLargeText, tk, 128)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-neutral-300">
                      URL Ảnh Nhỏ (Small Image)
                    </label>
                    <Input
                      value={smallImage}
                      onChange={(e) => setSmallImage(e.target.value)}
                      placeholder="https://..."
                      className="h-10 rounded-xl border-white/10 bg-[#121318]"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-neutral-300">
                      Chú thích Ảnh Nhỏ
                    </label>
                    <div className="flex items-center gap-2">
                      <Input
                        value={smallText}
                        onChange={(e) => setSmallText(e.target.value)}
                        placeholder="Verified · {temp:c}"
                        className="h-10 flex-1 rounded-xl border-white/10 bg-[#121318]"
                      />
                      <VariablePickerButton
                        compact
                        onInsert={(tk) => appendToken(setSmallText, tk, 128)}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {tab === "time" && (
              <div
                key="time"
                style={{ animation: "rpcStudioTabIn 240ms cubic-bezier(0.22, 1, 0.36, 1) both" }}
                className="flex flex-col gap-4"
              >
                <div>
                  <label className="mb-2 block text-xs font-medium text-neutral-300">
                    Chế độ Bộ đếm giờ (Timestamp)
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: "elapsed", label: "Đếm tăng dần" },
                      { id: "countdown", label: "Đếm ngược" },
                      { id: "none", label: "Tắt đồng hồ" },
                    ].map((tm) => (
                      <button
                        key={tm.id}
                        type="button"
                        onClick={() => setTimerMode(tm.id as typeof timerMode)}
                        className={cn(
                          "cursor-pointer rounded-xl border px-3 py-2.5 text-xs font-medium transition-all duration-200 active:scale-[0.97]",
                          timerMode === tm.id
                            ? "border-white/30 bg-white/15 text-white shadow-sm"
                            : "border-white/10 bg-[#121318] text-neutral-400 hover:bg-white/[0.06] hover:text-white",
                        )}
                      >
                        {tm.label}
                      </button>
                    ))}
                  </div>
                </div>

                {timerMode === "elapsed" && (
                  <div className="space-y-3 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white">
                        Tùy chỉnh thời gian đã chạy (Giờ / Phút / Giây)
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { label: "00:00", h: 0, m: 0, s: 0 },
                          { label: "15p", h: 0, m: 15, s: 0 },
                          { label: "1 giờ", h: 1, m: 0, s: 0 },
                          { label: "12 giờ", h: 12, m: 0, s: 0 },
                        ].map((p) => (
                          <button
                            key={p.label}
                            type="button"
                            onClick={() => {
                              setElapsedHours(p.h)
                              setElapsedMins(p.m)
                              setElapsedSecs(p.s)
                            }}
                            className="cursor-pointer rounded-lg border border-white/10 bg-black/50 px-2 py-0.5 font-mono text-[11px] text-neutral-300 transition-colors hover:border-white/25 hover:text-white"
                          >
                            {p.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2.5">
                      <div>
                        <label className="mb-1 block font-mono text-[10px] text-neutral-400 uppercase">
                          Giờ
                        </label>
                        <Input
                          type="number"
                          min={0}
                          max={999}
                          value={elapsedHours}
                          onChange={(e) => setElapsedHours(Math.max(0, Number(e.target.value) || 0))}
                          className="h-9 rounded-xl border-white/10 bg-[#121318] font-mono text-xs"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-mono text-[10px] text-neutral-400 uppercase">
                          Phút
                        </label>
                        <Input
                          type="number"
                          min={0}
                          max={59}
                          value={elapsedMins}
                          onChange={(e) =>
                            setElapsedMins(Math.min(59, Math.max(0, Number(e.target.value) || 0)))
                          }
                          className="h-9 rounded-xl border-white/10 bg-[#121318] font-mono text-xs"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-mono text-[10px] text-neutral-400 uppercase">
                          Giây
                        </label>
                        <Input
                          type="number"
                          min={0}
                          max={59}
                          value={elapsedSecs}
                          onChange={(e) =>
                            setElapsedSecs(Math.min(59, Math.max(0, Number(e.target.value) || 0)))
                          }
                          className="h-9 rounded-xl border-white/10 bg-[#121318] font-mono text-xs"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {timerMode === "countdown" && (
                  <div className="space-y-2.5 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-white">
                        Thời lượng đếm ngược (Phút)
                      </span>
                      <div className="flex gap-1.5">
                        {[15, 60, 180].map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setCountdownMins(m)}
                            className="cursor-pointer rounded-lg border border-white/10 bg-black/50 px-2 py-0.5 font-mono text-[11px] text-neutral-300 hover:border-white/25 hover:text-white"
                          >
                            {m}p
                          </button>
                        ))}
                      </div>
                    </div>
                    <Input
                      type="number"
                      min={1}
                      max={10080}
                      value={countdownMins}
                      onChange={(e) => setCountdownMins(Math.max(1, Number(e.target.value) || 1))}
                      className="h-9 rounded-xl border-white/10 bg-[#121318] font-mono text-xs"
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-neutral-300">
                      Party Hiện tại
                    </label>
                    <Input
                      type="number"
                      min={0}
                      value={partyCur}
                      onChange={(e) => setPartyCur(e.target.value)}
                      placeholder="Ví dụ: 1"
                      className="h-10 rounded-xl border-white/10 bg-[#121318]"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-neutral-300">
                      Party Tối đa
                    </label>
                    <Input
                      type="number"
                      min={0}
                      value={partyMax}
                      onChange={(e) => setPartyMax(e.target.value)}
                      placeholder="Ví dụ: 4"
                      className="h-10 rounded-xl border-white/10 bg-[#121318]"
                    />
                  </div>
                </div>
              </div>
            )}

            {tab === "buttons" && (
              <div
                key="buttons"
                style={{ animation: "rpcStudioTabIn 240ms cubic-bezier(0.22, 1, 0.36, 1) both" }}
                className="flex flex-col gap-4"
              >
                <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">Nút 1</span>
                    <span className="text-[11px] text-neutral-500">
                      URL bắt buộc bắt đầu bằng https://
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="flex items-center gap-2">
                      <Input
                        value={btn1Label}
                        maxLength={32}
                        onChange={(e) => setBtn1Label(e.target.value)}
                        placeholder="Nhãn nút (VD: Join Discord)"
                        className="h-10 flex-1 rounded-xl border-white/10 bg-[#121318]"
                      />
                      <VariablePickerButton
                        compact
                        onInsert={(tk) => appendToken(setBtn1Label, tk, 32)}
                      />
                    </div>
                    <Input
                      value={btn1Url}
                      onChange={(e) => setBtn1Url(e.target.value)}
                      placeholder="https://discord.gg/..."
                      className="h-10 rounded-xl border-white/10 bg-[#121318]"
                    />
                  </div>
                </div>

                <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                  <div className="text-xs font-semibold text-white">Nút 2</div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="flex items-center gap-2">
                      <Input
                        value={btn2Label}
                        maxLength={32}
                        onChange={(e) => setBtn2Label(e.target.value)}
                        placeholder="Nhãn nút 2 (tùy chọn)"
                        className="h-10 flex-1 rounded-xl border-white/10 bg-[#121318]"
                      />
                      <VariablePickerButton
                        compact
                        onInsert={(tk) => appendToken(setBtn2Label, tk, 32)}
                      />
                    </div>
                    <Input
                      value={btn2Url}
                      onChange={(e) => setBtn2Url(e.target.value)}
                      placeholder="https://..."
                      className="h-10 rounded-xl border-white/10 bg-[#121318]"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Live Preview Stage */}
          <div className="relative flex flex-col justify-between gap-5 overflow-hidden bg-black/40 p-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 right-0 h-56 w-56 rounded-full bg-white/[0.04] blur-3xl"
            />
            <div className="relative flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-semibold tracking-[0.16em] text-neutral-400 uppercase">
                  XEM TRƯỚC TRỰC TIẾP
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 font-mono text-[10px] text-neutral-300">
                  <Layers className="size-3 text-emerald-400" /> Live Sync
                </span>
              </div>

              <div className="transition-all duration-300">
                <RpcPreview config={previewConfig} clickableButtons />
              </div>
            </div>

            <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-3.5 py-2.5 text-[11px] leading-relaxed text-neutral-400">
              Chọn <strong className="text-neutral-200">Loại hoạt động</strong> và{" "}
              <strong className="text-neutral-200">Nền tảng</strong> ở thanh điều khiển bên dưới, mọi thay đổi đồng bộ ngay trên xem trước.
            </div>
          </div>
        </div>

        {/* Sticky Neya-inspired Bottom Action Bar with Custom Icon Popover Selectors */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] bg-[#07080b]/95 px-6 py-3.5">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Activity Type Icon Popover */}
            <DropdownMenu open={actMenuOpen} onOpenChange={setActMenuOpen}>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex h-10 cursor-pointer items-center gap-2.5 rounded-xl border border-white/12 bg-[#141519] px-3.5 text-xs font-medium text-white shadow-sm transition-all hover:border-white/25 hover:bg-[#1a1c22] active:scale-[0.98]"
                >
                  {currentActivity.icon}
                  <span>{currentActivity.label}</span>
                  <ChevronDown
                    className={cn(
                      "ml-1 size-3.5 text-neutral-400 transition-transform duration-200",
                      actMenuOpen && "rotate-180",
                    )}
                  />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                side="top"
                align="start"
                sideOffset={8}
                className="w-52 rounded-2xl border border-white/12 bg-[#141519] p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.8)] backdrop-blur-xl"
              >
                {ACTIVITY_OPTIONS.map((opt) => {
                  const selected = opt.id === currentActivity.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setType(opt.type)
                        const sp = opt.id === "spotify"
                        setIsSpotify(sp)
                        if (sp) setAppName("Spotify")
                        setActMenuOpen(false)
                      }}
                      className={cn(
                        "flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors",
                        selected
                          ? "bg-white/10 text-white"
                          : "text-neutral-300 hover:bg-white/[0.06] hover:text-white",
                      )}
                    >
                      <span className="flex items-center gap-2.5">
                        {opt.icon}
                        <span>{opt.label}</span>
                      </span>
                      {selected && <Check className="size-3.5 text-white" />}
                    </button>
                  )
                })}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Platform Icon Popover */}
            <DropdownMenu open={platMenuOpen} onOpenChange={setPlatMenuOpen}>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex h-10 cursor-pointer items-center gap-2.5 rounded-xl border border-white/12 bg-[#141519] px-3.5 text-xs font-medium text-white shadow-sm transition-all hover:border-white/25 hover:bg-[#1a1c22] active:scale-[0.98]"
                >
                  {currentPlatform.icon}
                  <span>{currentPlatform.label}</span>
                  <ChevronDown
                    className={cn(
                      "ml-1 size-3.5 text-neutral-400 transition-transform duration-200",
                      platMenuOpen && "rotate-180",
                    )}
                  />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                side="top"
                align="start"
                sideOffset={8}
                className="w-52 rounded-2xl border border-white/12 bg-[#141519] p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.8)] backdrop-blur-xl"
              >
                {PLATFORM_OPTIONS.map((p) => {
                  const selected = p.value === platform
                  return (
                    <button
                      key={p.value}
                      type="button"
                      onClick={() => {
                        setPlatform(p.value)
                        setPlatMenuOpen(false)
                      }}
                      className={cn(
                        "flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors",
                        selected
                          ? "bg-white/10 text-white"
                          : "text-neutral-300 hover:bg-white/[0.06] hover:text-white",
                      )}
                    >
                      <span className="flex items-center gap-2.5">
                        {p.icon}
                        <span>{p.label}</span>
                      </span>
                      {selected && <Check className="size-3.5 text-white" />}
                    </button>
                  )
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              className="h-10 rounded-full px-4 text-xs text-neutral-300 hover:text-white"
            >
              Hủy
            </Button>
            <Button
              type="button"
              disabled={saving}
              onClick={() =>
                void onSave({
                  id: initialConfig?.id,
                  name: presetName.trim() || appName.trim() || "Meilys RPC",
                  data: liveData,
                })
              }
              className="h-10 rounded-full bg-white px-7 text-xs font-bold text-black shadow-[0_6px_24px_rgba(255,255,255,0.2)] transition-all hover:bg-neutral-200 active:scale-95"
            >
              {saving ? "Đang lưu..." : "Lưu"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
