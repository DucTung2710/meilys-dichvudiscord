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
import { groupApi, type GroupMember } from "@/lib/api/group"
import { parseTokenId } from "@/lib/discord-token"
import { useAuth } from "@/lib/auth/context"

/** Replace one member's token. The backend enforces that the new token resolves
 *  to the SAME discord_id as the member being replaced — so this is a token
 *  rotation, not a swap. We hint that client-side (UX only). */
export function ReplaceMemberTokenDialog({
  open,
  onOpenChange,
  groupId,
  member,
  onReplaced,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  groupId: number
  member: GroupMember | null
  onReplaced: () => void
}) {
  const { t } = useTranslation()
  const { accessToken } = useAuth()
  const [token, setToken] = React.useState("")
  const [busy, setBusy] = React.useState(false)

  React.useEffect(() => {
    if (!open) {
      setToken("")
      setBusy(false)
    }
  }, [open])

  const trimmed = token.trim()
  const parsedId = parseTokenId(trimmed)
  const mismatch = parsedId !== null && member !== null && parsedId !== member.discord_id

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const at = accessToken()
    if (!at || !member || busy || trimmed.length < 20) return
    setBusy(true)
    try {
      await groupApi.replaceMemberToken(at, groupId, member.id, trimmed)
      toast.success(t("group.replace.success"))
      onReplaced()
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t("group.replace.failed"))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>{t("group.replace.title")}</DialogTitle>
            <DialogDescription>
              {member
                ? t("group.replace.desc", {
                    name: member.global_name ?? member.username,
                  })
                : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2 py-4">
            <Input
              type="password"
              autoComplete="off"
              spellCheck={false}
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder={t("group.replace.placeholder")}
            />
            {mismatch && (
              <p className="text-xs text-destructive">{t("group.replace.mismatch")}</p>
            )}
          </div>
          <DialogFooter>
            <Button type="submit" disabled={busy || trimmed.length < 20}>
              {busy ? t("group.replace.replacing") : t("group.replace.cta")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default ReplaceMemberTokenDialog
