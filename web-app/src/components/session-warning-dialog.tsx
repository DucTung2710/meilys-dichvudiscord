import { useTranslation } from "react-i18next"
import { TriangleAlert } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

type Props = {
  open: boolean
  onAcknowledge: () => void
}

export function SessionWarningDialog({ open, onAcknowledge }: Props) {
  const { t } = useTranslation()

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onAcknowledge()}>
      <DialogContent showCloseButton={false} className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TriangleAlert className="size-5 text-amber-500" />
            {t("dashboard.sessionWarning.title")}
          </DialogTitle>
          <DialogDescription>
            {t("dashboard.sessionWarning.body")}
          </DialogDescription>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          {t("dashboard.sessionWarning.advice")}
        </p>
        <DialogFooter>
          <Button onClick={onAcknowledge}>
            {t("dashboard.sessionWarning.acknowledge")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
