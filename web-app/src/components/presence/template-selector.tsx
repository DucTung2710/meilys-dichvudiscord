import * as React from "react"
import { useTranslation } from "react-i18next"
import { Tv, Play, Music, Laptop } from "lucide-react"

import { DiscordPlayingIcon } from "@/components/icons/discord-activity"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import type { PresenceKind } from "@/lib/api/presence"

interface RpcTemplate {
  key: string
  name: string
  data: {
    name: string
    type: number
    details?: string
    state?: string
    assets?: {
      large_image?: string
      large_text?: string
      small_image?: string
      small_text?: string
    }
    buttons?: string[]
    metadata?: {
      button_urls?: string[]
    }
    party?: {
      id: string
      size: [number, number]
    }
    timestamps?: {
      start?: number
      end?: number
    }
  }
}

interface StatusTemplate {
  key: string
  name: string
  data: {
    state: string
    emoji?: string
    status: "online" | "idle" | "dnd" | "invisible"
  }
}

const RPC_TEMPLATES = (): RpcTemplate[] => [
  {
    key: "spotify",
    name: "Spotify",
    data: {
      name: "Spotify",
      type: 2,
      details: "Starboy",
      state: "The Weeknd",
      assets: {
        large_image: "https://upload.wikimedia.org/wikipedia/commons/1/19/Spotify_logo_without_text.svg",
        large_text: "Starboy",
      },
      buttons: ["Listen on Spotify"],
      metadata: {
        button_urls: ["https://open.spotify.com"],
      },
    },
  },
  {
    key: "vscode",
    name: "Visual Studio Code",
    data: {
      name: "Visual Studio Code",
      type: 0,
      details: "Editing rich-presence.tsx",
      state: "Workspace: meilys",
      assets: {
        large_image: "https://upload.wikimedia.org/wikipedia/commons/9/9a/Visual_Studio_Code_1.35_icon.svg",
        large_text: "Editing TypeScript React",
        small_image: "https://raw.githubusercontent.com/PKief/vscode-material-icon-theme/master/icons/git.svg",
        small_text: "In git repo",
      },
    },
  },
  {
    key: "lol",
    name: "League of Legends",
    data: {
      name: "League of Legends",
      type: 0,
      details: "Ranked Solo/Duo (In Game)",
      state: "Yasuo (0/10/0)",
      assets: {
        large_image: "https://upload.wikimedia.org/wikipedia/commons/d/d8/League_of_Legends_2019_vector.svg",
        large_text: "Yasuo (Level 18)",
        small_image: "https://raw.githubusercontent.com/CommunityDragon/Docs/master/assets/game/ranked-emblems/challenger.png",
        small_text: "Challenger 1000 LP",
      },
      party: {
        id: "meilys-party",
        size: [1, 5],
      },
    },
  },
  {
    key: "valorant",
    name: "VALORANT",
    data: {
      name: "VALORANT",
      type: 0,
      details: "Competitive (In Game)",
      state: "Score: 12 - 12",
      assets: {
        large_image: "https://upload.wikimedia.org/wikipedia/commons/f/fc/Valorant_logo_-_V_margin.svg",
        large_text: "Jett",
      },
      party: {
        id: "meilys-party",
        size: [5, 5],
      },
    },
  },
  {
    key: "netflix",
    name: "Netflix",
    data: {
      name: "Netflix",
      type: 3,
      details: "Stranger Things",
      state: "Season 4 - Episode 1",
      assets: {
        large_image: "https://upload.wikimedia.org/wikipedia/commons/6/6f/Netflix-logo.png",
        large_text: "Watching Netflix",
      },
    },
  },
  {
    key: "youtube",
    name: "YouTube",
    data: {
      name: "YouTube",
      type: 3,
      details: "Lo-Fi Beats to Code/Relax To",
      state: "ChilledCow 24/7 Live Stream",
      assets: {
        large_image: "https://upload.wikimedia.org/wikipedia/commons/0/09/YouTube_full-color_icon_%282017%29.svg",
        large_text: "YouTube Live",
      },
    },
  },
]

const STATUS_TEMPLATES = (): StatusTemplate[] => [
  {
    key: "working",
    name: "Working (DND)",
    data: {
      state: "Coding... Do not disturb",
      emoji: "💻",
      status: "dnd",
    },
  },
  {
    key: "afk",
    name: "AFK (Idle)",
    data: {
      state: "Away from Keyboard - Eating",
      emoji: "🍜",
      status: "idle",
    },
  },
  {
    key: "ghost",
    name: "Ghost (Invisible)",
    data: {
      state: "I'm not here...",
      emoji: "👻",
      status: "invisible",
    },
  },
  {
    key: "gaming",
    name: "Gaming (DND)",
    data: {
      state: "Gaming mode active",
      emoji: "🎮",
      status: "dnd",
    },
  },
]

function TemplateImage({
  src,
  fallbackIcon,
  alt,
}: {
  src: string
  fallbackIcon: React.ReactNode
  alt: string
}) {
  const [error, setError] = React.useState(false)

  React.useEffect(() => {
    setError(false)
  }, [src])

  if (error || !src) {
    return (
      <div className="flex size-full items-center justify-center bg-muted text-muted-foreground/50 rounded">
        {fallbackIcon}
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={alt}
      className="size-full object-contain p-1 rounded"
      onError={() => setError(true)}
    />
  )
}

function getFallbackIcon(key: string) {
  switch (key) {
    case "spotify":
      return <Music className="size-5" />
    case "netflix":
      return <Tv className="size-5" />
    case "youtube":
      return <Play className="size-5" />
    case "working":
      return <Laptop className="size-5" />
    default:
      return <DiscordPlayingIcon className="size-5" />
  }
}

function RichPreview({ data, tplKey }: { data: Record<string, any>; tplKey: string }) {
  const assets = (data.assets ?? {}) as Record<string, any>
  const buttons = Array.isArray(data.buttons) ? data.buttons : []
  const platform = data.name || "Streaming"
  const details = data.details || ""
  const state = data.state || ""
  const largeImage = assets.large_image || ""
  const smallImage = assets.small_image || ""

  return (
    <div className="flex flex-col gap-2 rounded-md bg-muted/40 p-2 text-left">
      <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/80">
        Streaming {platform}
      </span>
      <div className="flex gap-2">
        <div className="relative size-12 shrink-0 overflow-hidden rounded-md bg-muted flex items-center justify-center border border-border/10">
          <TemplateImage
            src={largeImage}
            fallbackIcon={getFallbackIcon(tplKey)}
            alt=""
          />
          {smallImage && (
            <div className="absolute -bottom-1 -right-1 size-4 overflow-hidden rounded-full border border-card bg-muted flex items-center justify-center">
              <img
                src={smallImage}
                alt=""
                className="size-full object-cover"
              />
            </div>
          )}
        </div>
        <div className="flex min-w-0 flex-col justify-center">
          <span className="truncate text-xs font-semibold leading-normal text-foreground">
            {platform}
          </span>
          {details && (
            <span className="truncate text-[10px] leading-normal text-muted-foreground">
              {details}
            </span>
          )}
          {state && (
            <span className="truncate text-[10px] leading-normal text-muted-foreground">
              {state}
            </span>
          )}
        </div>
      </div>
      {buttons.length > 0 && (
        <div className="flex flex-col gap-1 mt-1">
          {buttons.slice(0, 2).map((btn: string, i: number) => (
            <div
              key={i}
              className="truncate rounded-md border bg-background/60 px-2 py-1 text-center text-[10px] font-medium text-muted-foreground/90"
            >
              {btn}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function StatusPreview({ data }: { data: Record<string, any> }) {
  const emoji = data.emoji || ""
  const state = data.state || ""
  const status = data.status || "online"

  const getStatusColor = (status: string) => {
    switch (status) {
      case "online":
        return "bg-green-500"
      case "idle":
        return "bg-amber-500"
      case "dnd":
        return "bg-red-500"
      case "invisible":
      default:
        return "bg-zinc-500"
    }
  }

  return (
    <div className="flex items-center gap-2 rounded-md bg-muted/40 p-2 text-left">
      <div className="relative size-6 shrink-0 rounded-full bg-zinc-800 flex items-center justify-center text-sm border border-border/10">
        {emoji || "💬"}
        <div
          className={`absolute -bottom-0.5 -right-0.5 size-2 rounded-full border border-card ${getStatusColor(
            status,
          )}`}
        />
      </div>
      <span className="truncate text-xs text-foreground font-medium">{state || "—"}</span>
    </div>
  )
}

interface TemplateSelectorDialogProps {
  isOpen: boolean
  onClose: () => void
  kind: PresenceKind
  onSelect: (name: string, data: object) => void
}

export function TemplateSelectorDialog({
  isOpen,
  onClose,
  kind,
  onSelect,
}: TemplateSelectorDialogProps) {
  const { t } = useTranslation()

  const handleApply = (name: string, data: object) => {
    const finalData = { ...data } as Record<string, any>
    if (kind === "rich") {
      const type = finalData.type
      if (type === 2) {
        finalData.timestamps = {
          start: Date.now() - 45000,
          end: Date.now() + 135000,
        }
      } else {
        finalData.timestamps = {
          start: Date.now() - 300000,
        }
      }
    }
    onSelect(name, finalData)
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl bg-card border border-border/30 rounded-2xl shadow-2xl p-6">
        <DialogHeader className="gap-1.5 text-left border-b pb-4 border-border/20">
          <DialogTitle className="text-xl font-bold">
            {t("presence.templates.title")}
          </DialogTitle>
          <DialogDescription>
            {t("presence.templates.subtitle")}
          </DialogDescription>
        </DialogHeader>

        <div className="my-4 max-h-[380px] overflow-y-auto pr-1 scrollbar-fancy">
          {kind === "rich" ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {RPC_TEMPLATES().map((tpl) => {
                return (
                  <Card
                    key={tpl.key}
                    className="flex flex-col justify-between bg-card text-card-foreground border-border hover:border-primary/50 transition duration-200 shadow-sm"
                  >
                    <CardHeader className="text-left p-3 pb-1.5 gap-0.5">
                      <CardTitle className="text-xs font-semibold text-foreground">
                        {t(`presence.templates.rpc.${tpl.key}.title`)}
                      </CardTitle>
                      <CardDescription className="text-[10px] text-muted-foreground line-clamp-1">
                        {t(`presence.templates.rpc.${tpl.key}.desc`)}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="p-3 pt-0 flex-1 flex flex-col justify-between gap-3">
                      <div className="pointer-events-none">
                        <RichPreview data={tpl.data} tplKey={tpl.key} />
                      </div>
                      <Button
                        size="sm"
                        onClick={() => handleApply(tpl.name, tpl.data)}
                        className="w-full mt-auto h-8 text-xs font-semibold"
                      >
                        {t("presence.templates.apply")}
                      </Button>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {STATUS_TEMPLATES().map((tpl) => {
                return (
                  <Card
                    key={tpl.key}
                    className="flex flex-col justify-between bg-card text-card-foreground border-border hover:border-primary/50 transition duration-200 shadow-sm"
                  >
                    <CardHeader className="text-left p-3 pb-1.5 gap-0.5">
                      <CardTitle className="text-xs font-semibold text-foreground">
                        {t(`presence.templates.status.${tpl.key}.title`)}
                      </CardTitle>
                      <CardDescription className="text-[10px] text-muted-foreground line-clamp-1">
                        {t(`presence.templates.status.${tpl.key}.desc`)}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="p-3 pt-0 flex-1 flex flex-col justify-between gap-3">
                      <div className="pointer-events-none">
                        <StatusPreview data={tpl.data} />
                      </div>
                      <Button
                        size="sm"
                        onClick={() => handleApply(tpl.name, tpl.data)}
                        className="w-full mt-auto h-8 text-xs font-semibold"
                      >
                        {t("presence.templates.apply")}
                      </Button>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </div>

        <DialogFooter className="mt-2 border-t pt-4 border-border/20">
          <Button variant="outline" onClick={onClose} className="w-full sm:w-auto">
            {t("presence.editor.cancel", { defaultValue: "Cancel" })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
