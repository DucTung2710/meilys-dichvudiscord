import { useEffect, useState } from "react"

import { NotifyMarkdown } from "@/components/notify-markdown"

type NoticeTag = "PROMO" | "WARN" | "UPDATE" | "INFO"

const TAG_META: Record<NoticeTag, { label: string; cls: string }> = {
  PROMO: {
    label: "ƯU ĐÃI",
    cls: "border-emerald-400/35 bg-emerald-400/15 text-emerald-300",
  },
  WARN: {
    label: "CẢNH BÁO",
    cls: "border-amber-400/35 bg-amber-400/15 text-amber-300",
  },
  UPDATE: {
    label: "CẬP NHẬT",
    cls: "border-sky-400/35 bg-sky-400/15 text-sky-300",
  },
  INFO: {
    label: "THÔNG BÁO",
    cls: "border-white/20 bg-white/10 text-neutral-200",
  },
}

function parseNotice(raw: string): { tag: NoticeTag | null; body: string } {
  const m = raw.match(/^\s*\[(PROMO|WARN|UPDATE|INFO)\]\s*(.*)$/i)
  if (!m) return { tag: null, body: raw }
  return { tag: m[1].toUpperCase() as NoticeTag, body: m[2] }
}

export function RotatingNotice({ messages }: { messages: string[] }) {
  const [index, setIndex] = useState(0)
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    if (messages.length <= 1) return
    let swapTimer: ReturnType<typeof setTimeout> | null = null
    const tick = setInterval(() => {
      setVisible(false)
      swapTimer = setTimeout(() => {
        setIndex((i) => (i + 1) % messages.length)
        setVisible(true)
      }, 320)
    }, 5200)
    return () => {
      clearInterval(tick)
      if (swapTimer) clearTimeout(swapTimer)
    }
  }, [messages.length])

  if (messages.length === 0) return null

  const safeIndex = index % messages.length
  const parsed = parseNotice(messages[safeIndex] ?? "")
  const meta = parsed.tag ? TAG_META[parsed.tag] : null

  return (
    <div className="inline-flex max-w-full flex-wrap items-center justify-center gap-2">
      <span
        className="inline-flex max-w-full flex-wrap items-center justify-center gap-2 transition-all duration-300"
        style={{ opacity: visible ? 1 : 0, transform: visible ? "translateY(0)" : "translateY(-3px)" }}
      >
        {meta && (
          <span
            className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider uppercase ${meta.cls}`}
          >
            {meta.label}
          </span>
        )}
        <span className="text-[13px] font-medium text-neutral-100">
          <NotifyMarkdown>{parsed.body}</NotifyMarkdown>
        </span>
      </span>

      {messages.length > 1 && (
        <span className="inline-flex items-center gap-1 pl-1">
          {messages.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                setIndex(i)
                setVisible(true)
              }}
              aria-label={`Thông báo ${i + 1}`}
              className={`h-1.5 rounded-full transition-all ${
                i === safeIndex ? "w-4 bg-white" : "w-1.5 bg-white/25 hover:bg-white/50"
              }`}
            />
          ))}
        </span>
      )}
    </div>
  )
}
