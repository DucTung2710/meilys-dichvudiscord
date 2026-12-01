import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

export type SwitchChannelDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  guildName: string
  currentChannel: string
  targetChannel: string
  onConfirm: () => void
}

export function SwitchChannelDialog({
  open,
  onOpenChange,
  guildName,
  currentChannel,
  targetChannel,
  onConfirm,
}: SwitchChannelDialogProps) {
  const { t } = useTranslation()
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("voiceCamping.switch.title")}</DialogTitle>
          <DialogDescription>
            {t("voiceCamping.switch.body", {
              guild: guildName,
              current: currentChannel,
              target: targetChannel,
            })}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("voiceCamping.switch.cancel")}
          </Button>
          <Button onClick={onConfirm}>{t("voiceCamping.switch.confirm")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
