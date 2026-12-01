import * as React from "react"
import { toast } from "sonner"
import { CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { accountsApi, type Account } from "@/lib/api/auth"
import { ApiError } from "@/lib/api/client"
import { useAuth } from "@/lib/auth/context"
import { avatarSrcPair } from "@/lib/discord-avatar"

// Meilys only takes a pasted token. The original console/bookmarklet flow that pulled the
// token out of a discord.com tab was removed on purpose: it trains users to run scripts in
// DevTools, which is how Discord accounts get stolen.

function accountAvatar(a: Account | null): { src?: string; fallbackSrc?: string } {
  if (!a) return {}
  return avatarSrcPair(a.discord_id, a.avatar, undefined, 128)
}

type AddAccountDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode?: "add" | "edit"
  accountId?: number
}

export function AddAccountDialog({
  open,
  onOpenChange,
  mode = "add",
  accountId,
}: AddAccountDialogProps) {
  const { accessToken, refreshAccounts } = useAuth()
  const isEdit = mode === "edit"

  const [addedAccount, setAddedAccount] = React.useState<Account | null>(null)
  const [manualToken, setManualToken] = React.useState("")
  const [showManualToken, setShowManualToken] = React.useState(false)
  const [tokenBusy, setTokenBusy] = React.useState(false)
  const [tokenError, setTokenError] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (!open) return
    setManualToken("")
    setTokenError(null)
    setAddedAccount(null)
  }, [open])

  const handleSubmitManual = async (e: React.FormEvent) => {
    e.preventDefault()
    const clean = manualToken.trim()
    if (!clean) return
    const tok = accessToken()
    if (!tok) return
    setTokenBusy(true)
    setTokenError(null)
    try {
      const acc =
        isEdit && accountId != null
          ? await accountsApi.editToken(tok, accountId, clean)
          : await accountsApi.add(tok, clean)
      setAddedAccount(acc)
      await refreshAccounts().catch(() => {})
      toast.success("Gắn token thành công!")
    } catch (err) {
      setTokenError(
        err instanceof ApiError || err instanceof Error
          ? err.message
          : "Discord từ chối token này hoặc token đã hết hạn.",
      )
    } finally {
      setTokenBusy(false)
    }
  }

  if (addedAccount) {
    const ava = accountAvatar(addedAccount)
    const displayName = addedAccount.global_name || addedAccount.username || "Discord Account"
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="border-white/12 bg-[#0d0e13] text-white sm:max-w-md">
          <div className="flex flex-col items-center py-4 text-center">
            <div className="flex size-14 items-center justify-center rounded-full border border-emerald-500/35 bg-emerald-500/12 text-emerald-400">
              <CheckCircle2 className="size-7" />
            </div>
            <h3 className="mt-4 text-lg font-semibold tracking-tight text-white">Gắn token thành công!</h3>
            <p className="mt-1 text-xs text-neutral-400">Tài khoản Discord đã được lưu vào Meilys Cloud.</p>

            <div className="mt-5 flex w-full items-center gap-3 rounded-xl border border-white/10 bg-[#14151c] p-3 text-left">
              <Avatar className="size-11 ring-1 ring-white/15">
                <AvatarImage src={ava.src} />
                <AvatarFallback className="bg-white/10 text-xs font-semibold text-white">
                  {displayName.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-white">{displayName}</div>
                <div className="truncate font-mono text-xs text-neutral-400">
                  @{addedAccount.username} · {addedAccount.discord_id}
                </div>
              </div>
              <span className="shrink-0 rounded-full border border-emerald-500/30 bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                Sẵn sàng
              </span>
            </div>

            <Button
              type="button"
              onClick={() => onOpenChange(false)}
              className="mt-5 h-10 w-full rounded-xl bg-white text-xs font-semibold text-black hover:bg-neutral-200"
            >
              Tiếp tục vào Bảng điều khiển
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-hidden border-white/12 bg-[#0c0d12]/95 p-0 text-white shadow-[0_32px_90px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-2xl sm:max-w-2xl">
        <div className="border-b border-white/[0.08] bg-[#090a0e] px-6 py-5">
          <DialogHeader className="gap-1.5 text-left">
            <DialogTitle className="text-lg font-semibold tracking-tight text-white">
              {isEdit ? "Thay Discord Token" : "Kết nối tài khoản Discord"}
            </DialogTitle>
            <DialogDescription className="text-xs text-neutral-400">
              Token được kiểm tra với Discord rồi lưu mã hóa trên máy chủ Meilys.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="p-6">
          <form onSubmit={handleSubmitManual} className="space-y-4">
            <div className="rounded-2xl border border-white/10 bg-[#12141c]/90 p-5">
              <label htmlFor="meilys-token-input" className="text-sm font-semibold text-white">
                {isEdit ? "Dán Discord Token mới" : "Dán Discord User Token"}
              </label>
              <p className="mt-1 text-xs leading-relaxed text-neutral-400">
                Token chỉ dùng để duy trì Presence, Voice và các tính năng bạn bật cho slot này.
              </p>

              <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Input
                    id="meilys-token-input"
                    type={showManualToken ? "text" : "password"}
                    value={manualToken}
                    onChange={(e) => setManualToken(e.target.value)}
                    placeholder="Dán user token Discord vào đây..."
                    autoComplete="off"
                    className="h-10 rounded-xl border-white/12 bg-black/45 pr-10 font-mono text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowManualToken((v) => !v)}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-neutral-400 hover:text-white"
                    aria-label={showManualToken ? "Ẩn token" : "Hiện token"}
                  >
                    {showManualToken ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                <Button
                  type="submit"
                  disabled={tokenBusy || !manualToken.trim()}
                  className="h-10 rounded-xl bg-white px-5 text-xs font-semibold text-black hover:bg-neutral-200"
                >
                  {tokenBusy ? (
                    <>
                      <Loader2 className="mr-1.5 size-3.5 animate-spin" /> Đang xác thực...
                    </>
                  ) : isEdit ? (
                    "Cập nhật Token"
                  ) : (
                    "Lưu Token"
                  )}
                </Button>
              </div>

              {tokenError && (
                <p role="alert" className="mt-3 rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                  {tokenError}
                </p>
              )}
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default AddAccountDialog
