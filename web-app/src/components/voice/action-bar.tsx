import * as React from "react"
import { useTranslation } from "react-i18next"
import {
  Mic,
  MicOff,
  MonitorOff,
  MonitorUp,
  PhoneOff,
  Video,
  VideoOff,
  Volume2,
  VolumeOff,
} from "lucide-react"

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { VOICE_CAMERA, VOICE_DEAFEN, VOICE_LIVE, VOICE_MUTE, hasFlag } from "@/lib/voice/flags"

export type ActionBarProps = {
  flags: number
  connected: boolean
  /** Starter+ — may un-deafen. */
  canToggleDeafen: boolean
  /** Basic+ — may toggle camera. */
  canCamera: boolean
  /** Plus+ — may toggle live stream. */
  canLive: boolean
  onToggle: (bit: number) => void
  onDisconnect: () => void
  disabled: boolean
}

type Def = {
  key: "mute" | "deafen" | "camera" | "live"
  bit: number
  label: string
  featureOnIcon: React.ReactNode
  featureOffIcon: React.ReactNode
  invertVisual?: boolean
  gate?: "deafen" | "camera" | "live"
  needsConnection?: boolean
}

export function ActionBar({
  flags,
  connected,
  canToggleDeafen,
  canCamera,
  canLive,
  onToggle,
  onDisconnect,
  disabled,
}: ActionBarProps) {
  const { t } = useTranslation()

  const defs: Def[] = [
    {
      key: "mute",
      bit: VOICE_MUTE,
      label: t("voiceCamping.actions.mute"),
      featureOnIcon: <Mic className="size-5" />,
      featureOffIcon: <MicOff className="size-5" />,
      invertVisual: true,
    },
    {
      key: "deafen",
      bit: VOICE_DEAFEN,
      label: t("voiceCamping.actions.deafen"),
      featureOnIcon: <Volume2 className="size-5" />,
      featureOffIcon: <VolumeOff className="size-5" />,
      invertVisual: true,
      gate: "deafen",
    },
    {
      key: "camera",
      bit: VOICE_CAMERA,
      label: t("voiceCamping.actions.camera"),
      featureOnIcon: <Video className="size-5" />,
      featureOffIcon: <VideoOff className="size-5" />,
      gate: "camera",
    },
    {
      key: "live",
      bit: VOICE_LIVE,
      label: t("voiceCamping.actions.live"),
      featureOnIcon: <MonitorUp className="size-5" />,
      featureOffIcon: <MonitorOff className="size-5" />,
      gate: "live",
    },
  ]

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {defs.map((d) => {
          const gateOpen =
            d.gate === "deafen"
              ? canToggleDeafen
              : d.gate === "camera"
                ? canCamera
                : d.gate === "live"
                  ? canLive
                  : true
          const locked = !gateOpen

          const bitOn = hasFlag(flags, d.bit) || (locked && d.bit === VOICE_DEAFEN)
          const featureOn = d.invertVisual ? !bitOn : bitOn
          const isDisabled =
            disabled || locked || (d.needsConnection && !connected)

          const statusText = locked
            ? "Gói cao hơn"
            : featureOn
              ? "Đang bật"
              : "Đã tắt"

          const tile = (
            <button
              type="button"
              aria-label={d.label}
              aria-pressed={bitOn}
              disabled={isDisabled}
              onClick={() => onToggle(d.bit)}
              className={cn(
                "flex w-full cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-all duration-200 active:scale-[0.98]",
                locked
                  ? "cursor-not-allowed border-white/[0.08] bg-white/[0.02] text-muted-foreground opacity-55"
                  : featureOn
                    ? "border-white/80 bg-white text-black shadow-[0_6px_20px_rgba(255,255,255,0.16)]"
                    : "border-white/10 bg-[#121318] text-neutral-300 hover:border-white/25 hover:bg-white/[0.06] hover:text-white",
                isDisabled && !locked && "cursor-not-allowed opacity-50",
              )}
            >
              <span className="shrink-0">
                {featureOn ? d.featureOnIcon : d.featureOffIcon}
              </span>
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block truncate text-xs font-semibold">
                  {d.label}
                </span>
                <span
                  className={cn(
                    "block truncate font-mono text-[10px]",
                    featureOn && !locked ? "text-black/65" : "text-neutral-400",
                  )}
                >
                  {statusText}
                </span>
              </span>
            </button>
          )

          return locked ? (
            <Tooltip key={d.key}>
              <TooltipTrigger asChild>
                <span className="inline-flex w-full">{tile}</span>
              </TooltipTrigger>
              <TooltipContent>
                <span className="italic">
                  {t("voiceCamping.actions.notOnPlan")}
                </span>
              </TooltipContent>
            </Tooltip>
          ) : (
            <React.Fragment key={d.key}>{tile}</React.Fragment>
          )
        })}
      </div>

      {connected && (
        <button
          type="button"
          aria-label={t("voiceCamping.actions.disconnect")}
          disabled={disabled}
          onClick={onDisconnect}
          className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 text-xs font-semibold text-rose-300 transition-all hover:border-rose-500/55 hover:bg-rose-500/20 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <PhoneOff className="size-4" />
          <span>{t("voiceCamping.actions.disconnect")}</span>
        </button>
      )}
    </div>
  )
}
