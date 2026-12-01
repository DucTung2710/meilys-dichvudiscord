import * as React from "react"
import { toast } from "sonner"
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
import { Input } from "@/components/ui/input"
import { ApiError } from "@/lib/api/client"
import { groupApi, type Group } from "@/lib/api/group"
import { useAuth } from "@/lib/auth/context"

export function CreateGroupDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated: (group: Group) => void
}) {
  const { t } = useTranslation()
  const { accessToken } = useAuth()
  const [name, setName] = React.useState("")
  const [busy, setBusy] = React.useState(false)

  React.useEffect(() => {
    if (!open) {
      setName("")
      setBusy(false)
    }
  }, [open])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const at = accessToken()
    const trimmed = name.trim()
    if (!at || busy || trimmed.length === 0) return
    setBusy(true)
    try {
      const group = await groupApi.create(at, trimmed)
      onCreated(group)
      onOpenChange(false)
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t("group.create.failed"))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>{t("group.create.title")}</DialogTitle>
            <DialogDescription>{t("group.create.desc")}</DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("group.create.namePlaceholder")}
              maxLength={64}
              autoFocus
            />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={busy || name.trim().length === 0}>
              {busy ? t("group.create.creating") : t("group.create.cta")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default CreateGroupDialog
