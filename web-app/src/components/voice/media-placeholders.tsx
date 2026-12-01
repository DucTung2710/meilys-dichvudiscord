import { useTranslation } from "react-i18next"
import { Music, Radio, Video } from "lucide-react"

/**
 * "In development" placeholder for the three media-mode cards
 * (Play Audio / Play Camera / Send Live Stream). The card TITLES stay
 * sharp per the spec; the interactive body is blurred with an overlay.
 */
export function MediaModesPanel() {
  const { t } = useTranslation()
  const modes = [
    {
      key: "audio",
      title: t("voiceCamping.media.playAudio.title"),
      desc: t("voiceCamping.media.playAudio.desc"),
      icon: <Music className="size-4" />,
    },
    {
      key: "camera",
      title: t("voiceCamping.media.playCamera.title"),
      desc: t("voiceCamping.media.playCamera.desc"),
      icon: <Video className="size-4" />,
    },
    {
      key: "live",
      title: t("voiceCamping.media.sendLive.title"),
      desc: t("voiceCamping.media.sendLive.desc"),
      icon: <Radio className="size-4" />,
    },
  ]
  return (
    <div className="flex flex-col gap-3">
      {modes.map((m) => (
        <div
          key={m.key}
          className="relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02] p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold">
                {m.icon}
                {m.title}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{m.desc}</p>
            </div>
          </div>
          <div className="relative mt-3">
            <div className="pointer-events-none select-none blur-sm">
              <div className="flex items-center gap-3">
                <span className="text-xs text-muted-foreground">
                  {t("voiceCamping.media.modeLabel")}
                </span>
                <div className="inline-flex gap-1 rounded-md border border-white/10 bg-white/5 p-0.5 text-xs">
                  <span className="px-2 py-0.5">Once</span>
                  <span className="px-2 py-0.5">Loop</span>
                  <span className="px-2 py-0.5">Random</span>
                </div>
              </div>
              <div className="mt-3 flex h-24 items-center justify-center rounded-xl border border-dashed border-white/10 bg-white/[0.02] text-xs text-muted-foreground">
                {t("voiceCamping.media.dragDrop")}
              </div>
            </div>
            <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-background/40 text-xs italic text-muted-foreground">
              {t("voiceCamping.media.notOnPlan")}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

export function MediaGalleryPanel() {
  const { t } = useTranslation()
  return (
    <div className="relative flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02] p-4">
      <div className="text-sm font-semibold">
        {t("voiceCamping.media.gallery.title")}
      </div>
      <div className="relative mt-3 min-h-[280px] flex-1">
        <div className="pointer-events-none absolute inset-0 select-none blur-sm">
          <div className="grid h-full grid-cols-3 gap-2">
            {Array.from({ length: 9 }).map((_, i) => (
              <div
                key={i}
                className="rounded-md border border-white/10 bg-white/[0.02]"
              />
            ))}
          </div>
        </div>
        <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-background/40 text-xs italic text-muted-foreground">
          {t("voiceCamping.media.notOnPlan")}
        </div>
      </div>
    </div>
  )
}
