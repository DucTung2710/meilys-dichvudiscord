import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { ExternalLink } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { CF_REJECT_EVENT } from "@/lib/api/client"

const SUPPORT_INVITE_URL = "https://discord.gg/rennii-life"

type RejectDetail = {
  reason: string
  ray: string
  path?: string
  method?: string
  status?: number
  cause?: string
}

export function CfRejectDialog() {
  const { t } = useTranslation()
  const [detail, setDetail] = useState<RejectDetail | null>(null)

  useEffect(() => {
    function onReject(e: Event) {
      const d = (e as CustomEvent<RejectDetail>).detail
      setDetail({
        reason: d?.reason ?? "unknown",
        ray: d?.ray ?? "unknown",
        path: d?.path,
        method: d?.method,
        status: d?.status,
        cause: d?.cause,
      })
    }
    window.addEventListener(CF_REJECT_EVENT, onReject)
    return () => window.removeEventListener(CF_REJECT_EVENT, onReject)
  }, [])

  const open = detail !== null
  const hintsRaw = t("common.requestRejected.hints", { returnObjects: true })
  const hints = Array.isArray(hintsRaw) ? (hintsRaw as string[]) : []

  return (
    <Dialog open={open} onOpenChange={(v) => !v && setDetail(null)}>
      <DialogContent showCloseButton={false} className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{t("common.requestRejected.title")}</DialogTitle>
          <DialogDescription>
            {t("common.requestRejected.body")}
          </DialogDescription>
        </DialogHeader>
        <div className="-mt-2 space-y-0.5 text-sm text-muted-foreground">
          <div>
            <span>- Reason: </span>
            <span className="font-mono text-primary">
              {detail?.reason ?? "UNKNOWN"}
            </span>
          </div>
          <div>
            <span>- Ray ID: </span>
            <span className="font-mono text-primary">
              {detail?.ray ?? "unknown"}
            </span>
          </div>
          {(detail?.method || detail?.path) && (
            <div>
              <span>- {t("common.requestRejected.request")}: </span>
              <span className="font-mono text-primary break-all">
                {detail.method ?? "?"} {detail.path ?? "?"}
              </span>
            </div>
          )}
          {detail?.status !== undefined && (
            <div>
              <span>- {t("common.requestRejected.status")}: </span>
              <span className="font-mono text-primary">{detail.status}</span>
            </div>
          )}
          {detail?.cause && (
            <div>
              <span>- {t("common.requestRejected.cause")}: </span>
              <span className="font-mono text-primary break-all">
                {detail.cause}
              </span>
            </div>
          )}
        </div>
        {hints.length > 0 && (
          <div className="text-sm">
            <p className="mb-2 font-medium">
              {t("common.requestRejected.hintsTitle")}
            </p>
            <ul className="space-y-0.5 text-muted-foreground">
              {hints.map((h, i) => (
                <li key={i}>- {h}</li>
              ))}
            </ul>
          </div>
        )}
        <p className="text-xs text-muted-foreground/60">
          {t("common.requestRejected.supportPrompt")}
        </p>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() =>
              window.open(SUPPORT_INVITE_URL, "_blank", "noopener,noreferrer")
            }
          >
            {t("common.requestRejected.discord")}
            <ExternalLink className="ml-2 size-4" />
          </Button>
          <Button onClick={() => setDetail(null)}>
            {t("common.requestRejected.dismiss")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
