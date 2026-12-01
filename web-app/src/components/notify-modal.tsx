import * as React from "react"
import { createPortal } from "react-dom"
import { ArrowUpRight, Sparkles, Tag, TriangleAlert, Info, XIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { NotifyMarkdown } from "@/components/notify-markdown"
import { cn } from "@/lib/utils"

type NoticeTag = "PROMO" | "WARN" | "UPDATE" | "INFO"

const DISCORD_COMMUNITY_URL = "https://discord.gg/rennii"

const TAG_STYLE: Record<
  NoticeTag,
  { label: string; badgeCls: string; borderCls: string; Icon: typeof Sparkles }
> = {
  UPDATE: {
    label: "CẬP NHẬT",
    badgeCls: "border-sky-400/35 bg-sky-500/15 text-sky-300",
    borderCls: "border-sky-500/20 bg-sky-500/[0.04]",
    Icon: Sparkles,
  },
  PROMO: {
    label: "ƯU ĐÃI",
    badgeCls: "border-amber-400/35 bg-amber-500/15 text-amber-300",
    borderCls: "border-amber-500/20 bg-amber-500/[0.04]",
    Icon: Tag,
  },
  WARN: {
    label: "CẢNH BÁO",
    badgeCls: "border-rose-400/35 bg-rose-500/15 text-rose-300",
    borderCls: "border-rose-500/20 bg-rose-500/[0.04]",
    Icon: TriangleAlert,
  },
  INFO: {
    label: "THÔNG BÁO",
    badgeCls: "border-emerald-400/35 bg-emerald-500/15 text-emerald-300",
    borderCls: "border-emerald-500/20 bg-emerald-500/[0.04]",
    Icon: Info,
  },
}

export function hashNoticeSignature(message: string): string {
  let h = 5381
  for (let i = 0; i < message.length; i++) {
    h = (h * 33) ^ message.charCodeAt(i)
  }
  return (h >>> 0).toString(36)
}

function parseNoticeLine(raw: string): { tag: NoticeTag | null; body: string } {
  const m = raw.match(/^\s*\[(PROMO|WARN|UPDATE|INFO)\]\s*(.*)$/i)
  if (!m) return { tag: null, body: raw.trim() }
  return { tag: m[1].toUpperCase() as NoticeTag, body: m[2].trim() }
}

/** Custom animated monochrome Megaphone (Loa Trắng Đen) badge used as Meilys emblem. */
function CustomMegaphoneEmoji() {
  return (
    <div
      className="relative flex size-12 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-gradient-to-br from-white/15 via-white/[0.06] to-black shadow-[0_0_24px_rgba(255,255,255,0.16)]"
      aria-hidden="true"
    >
      <span className="absolute -top-1 -right-1 flex size-3">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-white opacity-75" />
        <span className="relative inline-flex size-3 rounded-full border border-[#0a0a0f] bg-white" />
      </span>
      <svg
        viewBox="0 0 36 36"
        className="size-7 drop-shadow-[0_2px_10px_rgba(255,255,255,0.35)]"
        fill="none"
      >
        <defs>
          <linearGradient id="meilysLoaBody" x1="5" y1="7" x2="26" y2="27" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="55%" stopColor="#D4D4D8" />
            <stop offset="100%" stopColor="#71717A" />
          </linearGradient>
          <linearGradient id="meilysLoaHorn" x1="22" y1="6" x2="27" y2="27" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#A1A1AA" />
          </linearGradient>
        </defs>
        {/* Handle */}
        <path
          d="M10.5 21.5L13.2 29.2C13.6 30.3 14.8 30.8 15.8 30.4C16.8 30 17.3 28.9 16.9 27.9L14.5 21"
          fill="#A1A1AA"
        />
        {/* Megaphone Cone */}
        <path
          d="M6.5 14.2C6.5 13.1 7.4 12.2 8.5 12.2H12.8L23.4 6.6C24.5 6 25.8 6.8 25.8 8.1V24.9C25.8 26.2 24.5 27 23.4 26.4L12.8 20.8H8.5C7.4 20.8 6.5 19.9 6.5 18.8V14.2Z"
          fill="url(#meilysLoaBody)"
        />
        {/* Rim Highlight */}
        <rect
          x="23.5"
          y="6.2"
          width="3.2"
          height="20.6"
          rx="1.6"
          fill="url(#meilysLoaHorn)"
        />
        {/* Animated Monochrome Sound Waves */}
        <path
          d="M29.2 12.5C30.8 14.4 30.8 18.6 29.2 20.5"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinecap="round"
          className="animate-pulse"
        />
        <path
          d="M32 9.8C34.5 13.2 34.5 19.8 32 23.2"
          stroke="#E4E4E7"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeOpacity="0.8"
        />
      </svg>
    </div>
  )
}

type NotifyModalProps = {
  open: boolean
  messages: string[]
  onDismiss: () => void
  onSecondaryAction?: () => void
  secondaryLabel?: string
}

export function NotifyModal({
  open,
  messages,
  onDismiss,
}: NotifyModalProps) {
  React.useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onDismiss()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [open, onDismiss])

  if (!open || messages.length === 0) return null

  const parsedItems = messages
    .map((m) => parseNoticeLine(m))
    .filter((item) => item.body.length > 0)

  if (parsedItems.length === 0) return null

  const modalNode = (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md animate-in fade-in-0 duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="meilys-notify-modal-title"
      onClick={onDismiss}
    >
      <div
        className="relative w-full max-w-[490px] overflow-hidden rounded-3xl border border-white/15 bg-[#0a0a0f] shadow-[0_24px_90px_rgba(0,0,0,0.9)] animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Subtle top accent line */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/60 to-transparent"
          aria-hidden="true"
        />

        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-white/[0.08] bg-white/[0.02] px-6 py-5">
          <div className="flex items-center gap-3.5 min-w-0">
            <CustomMegaphoneEmoji />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] font-semibold tracking-[0.2em] text-neutral-300 uppercase">
                  Meilys BROADCAST
                </span>
              </div>
              <h2
                id="meilys-notify-modal-title"
                className="mt-0.5 text-lg font-bold tracking-tight text-white"
              >
                Thông báo mới
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Đóng thông báo"
            className="flex size-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-neutral-400 transition-colors hover:border-white/25 hover:bg-white/10 hover:text-white"
          >
            <XIcon className="size-4" />
          </button>
        </div>

        {/* Body */}
        <div className="max-h-[55vh] space-y-3 overflow-y-auto px-6 py-5">
          {parsedItems.map((item, idx) => {
            const meta = item.tag ? TAG_STYLE[item.tag] : TAG_STYLE.INFO
            const TagIcon = meta.Icon
            return (
              <div
                key={`${idx}-${item.body.slice(0, 24)}`}
                className={cn(
                  "rounded-2xl border p-4 transition-colors",
                  meta.borderCls,
                )}
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider uppercase",
                      meta.badgeCls,
                    )}
                  >
                    <TagIcon className="size-3" />
                    {meta.label}
                  </span>
                  {parsedItems.length > 1 && (
                    <span className="font-mono text-[10px] text-neutral-500 tabular-nums">
                      #{idx + 1} / {parsedItems.length}
                    </span>
                  )}
                </div>
                <div className="text-sm leading-relaxed text-neutral-100">
                  <NotifyMarkdown>{item.body}</NotifyMarkdown>
                </div>
              </div>
            )
          })}
        </div>

        {/* Footer — 2 Buttons */}
        <div className="flex flex-col-reverse gap-2.5 border-t border-white/[0.08] bg-white/[0.015] px-6 py-4 sm:flex-row sm:items-center sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={onDismiss}
            className="h-10 rounded-full border-white/15 bg-white/[0.04] px-6 text-sm font-medium text-neutral-200 hover:border-white/30 hover:bg-white/[0.09] hover:text-white sm:flex-1"
          >
            Đóng
          </Button>
          <Button
            asChild
            className="h-10 gap-2 rounded-full bg-white px-6 text-sm font-semibold text-black shadow-[0_8px_24px_rgba(255,255,255,0.16)] hover:bg-neutral-200 sm:flex-1"
          >
            <a
              href={DISCORD_COMMUNITY_URL}
              target="_blank"
              rel="noreferrer noopener"
            >
              <img
                src="/assets/discordlogo.svg"
                alt=""
                aria-hidden="true"
                className="size-4 brightness-0"
              />
              <span>Tham gia Discord</span>
              <ArrowUpRight className="size-4 opacity-75" />
            </a>
          </Button>
        </div>
      </div>
    </div>
  )

  return typeof document !== "undefined" ? createPortal(modalNode, document.body) : null
}
