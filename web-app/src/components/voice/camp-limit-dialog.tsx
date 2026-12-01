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

export type CampLimitDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Plan's simultaneous-voice cap, shown in the copy. */
  limit: number
  /** The server the user is trying to join. */
  targetGuildName: string
  /** The camped server that would be disconnected to make room (null when none
   *  is visible — a stale/deleted camp; then we can't offer the swap). */
  leaveGuildName: string | null
  /** Disconnect the camped server, then retry the pending join. */
  onConfirm: () => void
  busy?: boolean
}

/** Shown when a join is rejected with `camp_limit_reached`. Asks the user
 *  whether to disconnect their currently-camped server and join the new one —
 *  the escape hatch from "I hit my cap and can't camp anywhere new". */
export function CampLimitDialog({
  open,
  onOpenChange,
  limit,
  targetGuildName,
  leaveGuildName,
  onConfirm,
  busy = false,
}: CampLimitDialogProps) {
  const { t } = useTranslation()
  const canSwap = leaveGuildName !== null
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("voiceCamping.campLimit.title")}</DialogTitle>
          <DialogDescription>
            {canSwap
              ? t("voiceCamping.campLimit.body", {
                  count: limit,
                  target: targetGuildName,
                  current: leaveGuildName,
                })
              : t("voiceCamping.campLimit.empty")}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={busy}
          >
            {t("voiceCamping.campLimit.cancel")}
          </Button>
          {canSwap && (
            <Button onClick={onConfirm} disabled={busy}>
              {t("voiceCamping.campLimit.confirm")}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
