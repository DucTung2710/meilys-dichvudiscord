import * as React from "react"
import { toast } from "sonner"
import { Loader2 } from "lucide-react"

import { GiftList } from "@/components/gift-list"
import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { Input } from "@/components/ui/input"
import { giftApi, type Gift } from "@/lib/api/gift"

const PLANS = [
  { id: "pluna", name: "Luna" },
  { id: "pterra", name: "Terra" },
  { id: "psol", name: "Sol" },
]

/** Free event gift links: admins create them for any plan and duration, and can revoke unclaimed ones. */
export function AdminGiftPanel() {
  const [gifts, setGifts] = React.useState<Gift[] | null>(null)
  const [plan, setPlan] = React.useState(PLANS[0].id)
  const [days, setDays] = React.useState(30)
  const [busy, setBusy] = React.useState(false)
  const [revoking, setRevoking] = React.useState<Gift | null>(null)

  React.useEffect(() => {
    giftApi.adminList().then(setGifts, (e) => {
      setGifts([])
      toast.error(e instanceof Error ? e.message : "Không tải được Gift.")
    })
  }, [])

  const create = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      const next = await giftApi.adminCreate(plan, days)
      setGifts(next)
      if (next[0]) {
        await navigator.clipboard?.writeText(next[0].url).catch(() => {})
        toast.success("Đã tạo Link Gift, link đã được sao chép.")
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Không tạo được Gift.")
    } finally {
      setBusy(false)
    }
  }

  const revoke = async () => {
    if (!revoking) return
    try {
      setGifts(await giftApi.adminRevoke(revoking.id))
      toast.info(`Đã thu hồi Gift ${revoking.planName}.`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Không thu hồi được.")
    } finally {
      setRevoking(null)
    }
  }

  return (
    <section className="rounded-2xl border border-white/[0.08] bg-[#0b0c10]/85 p-6">
      <h3 className="text-sm font-semibold text-white">Link Gift (event)</h3>
      <p className="mt-1 text-xs text-zinc-400">Miễn phí, mỗi link chỉ nhận được một lần.</p>
      <form onSubmit={create} className="mt-4 flex flex-wrap items-end gap-3">
        <label className="block text-xs text-zinc-400">
          Gói
          <select value={plan} onChange={(e) => setPlan(e.target.value)} className="mt-1.5 block h-10 rounded-xl border border-white/12 bg-black/45 px-3 text-sm text-white">
            {PLANS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
        <label className="block text-xs text-zinc-400">
          Số ngày
          <Input
            type="number"
            min={1}
            max={365}
            value={days}
            onChange={(e) => setDays(Math.floor(Number(e.target.value) || 0))}
            className="mt-1.5 h-10 w-24 rounded-xl border-white/12 bg-black/45 text-sm text-white"
          />
        </label>
        <Button type="submit" disabled={busy || days < 1 || days > 365} className="h-10 rounded-xl bg-white px-5 text-xs font-semibold text-black hover:bg-zinc-200">
          {busy ? <Loader2 className="size-4 animate-spin" /> : "Tạo link"}
        </Button>
      </form>
      <div className="mt-4">
        {gifts === null ? <p className="text-xs text-zinc-400">Đang tải…</p> : <GiftList gifts={gifts} showBuyer onRevoke={setRevoking} />}
      </div>
      <ConfirmDialog
        open={revoking !== null}
        onOpenChange={(open) => { if (!open) setRevoking(null) }}
        title={revoking ? `Thu hồi Gift ${revoking.planName}?` : ""}
        description="Link sẽ không nhận được nữa."
        confirmLabel="Thu hồi"
        destructive
        onConfirm={() => void revoke()}
      />
    </section>
  )
}
