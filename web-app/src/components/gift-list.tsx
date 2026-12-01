import * as React from "react"
import { toast } from "sonner"
import { Check, Copy, Gift as GiftIcon } from "lucide-react"

import type { Gift } from "@/lib/api/gift"
import { cn } from "@/lib/utils"

const when = (ms: number) => new Date(ms).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" })

function CopyLink({ url }: { url: string }) {
  const [copied, setCopied] = React.useState(false)
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(url).then(
          () => {
            setCopied(true)
            toast.success("Đã sao chép link quà tặng")
            window.setTimeout(() => setCopied(false), 1500)
          },
          () => toast.error("Không sao chép được, hãy chọn link và copy thủ công."),
        )
      }}
      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/12 px-3 text-xs text-zinc-200 hover:bg-white/[0.08]"
    >
      {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      Copy link
    </button>
  )
}

/** Gift links with their state; `onRevoke` adds the admin-only revoke button. */
export function GiftList({ gifts, onRevoke, showBuyer = false }: { gifts: Gift[]; onRevoke?: (gift: Gift) => void; showBuyer?: boolean }) {
  if (!gifts.length) return <p className="text-xs text-zinc-400">Chưa có Link Gift nào.</p>
  return (
    <ul className="divide-y divide-white/[0.06]">
      {gifts.map((gift) => (
        <li key={gift.id} className={cn("flex flex-wrap items-center justify-between gap-3 py-3", gift.status !== "active" && "opacity-60")}>
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-sm font-medium text-white">
              <GiftIcon className="size-3.5 text-zinc-400" />
              Gift {gift.planName} · {gift.durationDays} ngày
            </p>
            <p className="mt-0.5 text-xs text-zinc-400">
              {gift.status === "active"
                ? `Chưa nhận · tạo ${when(gift.createdAt)}`
                : gift.status === "revoked"
                  ? "Đã thu hồi"
                  : `Đã nhận bởi @${gift.claimedUsername ?? "?"}${gift.claimedAt ? " · " + when(gift.claimedAt) : ""}`}
              {showBuyer ? ` · bởi ${gift.buyerUsername}` : ""}
            </p>
          </div>
          {gift.status === "active" && (
            <div className="flex items-center gap-2">
              <CopyLink url={gift.url} />
              {onRevoke && (
                <button
                  type="button"
                  onClick={() => onRevoke(gift)}
                  className="h-8 rounded-lg border border-red-500/30 px-3 text-xs text-red-300 hover:bg-red-500/10"
                >
                  Thu hồi
                </button>
              )}
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}
