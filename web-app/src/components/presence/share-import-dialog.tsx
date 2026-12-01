import { useTranslation } from "react-i18next"
import { Share2 } from "lucide-react"

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"

interface ShareImportDialogProps {
  isOpen: boolean
  onClose: () => void
  payload: {
    kind: "rich" | "status"
    name: string
    data: any
  } | null
  onConfirm: () => void
}

export function ShareImportDialog({
  isOpen,
  onClose,
  payload,
  onConfirm,
}: ShareImportDialogProps) {
  const { t } = useTranslation()

  if (!payload) return null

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

  const isRich = payload.kind === "rich"
  const headerText =
    isRich && payload.data.type === 2
      ? "LISTENING TO SPOTIFY"
      : isRich && payload.data.type === 3
      ? "WATCHING"
      : "PLAYING A GAME"

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md bg-card border border-border/30 rounded-2xl shadow-2xl p-6">
        <DialogHeader className="gap-1.5 text-left">
          <DialogTitle className="flex items-center gap-2 text-xl font-bold">
            <Share2 className="size-5 text-primary" />
            {t("presence.templates.importSharedTitle", { defaultValue: "Import Shared Configuration" })}
          </DialogTitle>
          <DialogDescription>
            {t("presence.templates.importSharedDesc", {
              defaultValue: "Would you like to import this shared configuration to your slots?",
            })}
          </DialogDescription>
        </DialogHeader>

        <div className="my-4">
          {isRich ? (
            <div className="flex flex-col rounded-xl border border-border/50 bg-[#111214] p-4 text-[#dbdee1] text-left">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#949ba4] mb-2">
                {headerText}
              </p>
              <div className="flex gap-3">
                <div className="relative size-16 shrink-0 rounded-lg bg-zinc-800 overflow-hidden">
                  {payload.data.assets?.large_image && (
                    <img
                      src={payload.data.assets.large_image}
                      alt={payload.data.assets.large_text}
                      className="size-full object-cover"
                    />
                  )}
                  {payload.data.assets?.small_image && (
                    <div className="absolute -bottom-1 -right-1 size-6 rounded-full border-2 border-[#111214] bg-zinc-800 overflow-hidden">
                      <img
                        src={payload.data.assets.small_image}
                        alt={payload.data.assets.small_text}
                        className="size-full object-cover"
                      />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0 text-left">
                  <p className="truncate text-sm font-semibold text-white leading-tight">
                    {payload.data.name || payload.name}
                  </p>
                  {payload.data.details && (
                    <p className="truncate text-xs text-[#b5bac1] mt-0.5">
                      {payload.data.details}
                    </p>
                  )}
                  {payload.data.state && (
                    <p className="truncate text-xs text-[#b5bac1] mt-0.5">
                      {payload.data.state}
                    </p>
                  )}
                  {payload.data.party?.size && (
                    <p className="truncate text-xs text-[#b5bac1] mt-0.5">
                      ({payload.data.party.size[0]} of {payload.data.party.size[1]})
                    </p>
                  )}
                </div>
              </div>

              {payload.data.type === 2 && (
                <div className="mt-3 flex flex-col gap-1">
                  <div className="h-1 w-full rounded-full bg-[#35363c]">
                    <div className="h-1 w-[30%] rounded-full bg-white" />
                  </div>
                  <div className="flex justify-between text-[10px] text-[#949ba4]">
                    <span>0:45</span>
                    <span>3:00</span>
                  </div>
                </div>
              )}

              {payload.data.buttons && payload.data.buttons.length > 0 && (
                <div className="mt-3 flex flex-col gap-1.5">
                  {payload.data.buttons.map((btn: string, i: number) => (
                    <div
                      key={i}
                      className="flex h-8 items-center justify-center rounded bg-[#4f545c]/35 text-xs font-semibold text-white border border-[#4f545c]/20"
                    >
                      {btn}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center rounded-xl border border-border/50 bg-[#111214] p-4 text-[#dbdee1] text-left">
              <div className="relative size-9 shrink-0 rounded-full bg-zinc-800 flex items-center justify-center text-lg">
                {payload.data.emoji}
                <div
                  className={`absolute bottom-0 right-0 size-3 rounded-full border border-[#111214] ${getStatusColor(
                    payload.data.status,
                  )}`}
                />
              </div>
              <div className="min-w-0 ml-3">
                <p className="truncate text-sm font-semibold text-white leading-tight">
                  {payload.name}
                </p>
                <p className="truncate text-xs text-[#b5bac1] mt-0.5">
                  {payload.data.state}
                </p>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-0 mt-4">
          <Button variant="outline" onClick={onClose}>
            {t("presence.editor.cancel", { defaultValue: "Cancel" })}
          </Button>
          <Button onClick={onConfirm} className="bg-primary text-primary-foreground">
            {t("presence.templates.apply", { defaultValue: "Apply" })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
