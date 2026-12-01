import * as React from "react"
import { useNavigate } from "react-router-dom"
import { toast } from "sonner"
import {
  Award,
  Code2,
  CreditCard,
  FormInput,
  ImagePlus,
  LayoutDashboard,
  MessageSquare,
  Search,
  Sparkles,
  Target,
  Tv,
  Users,
  Volume2,
  X,
} from "lucide-react"

import { useAuth } from "@/lib/auth/context"
import { scopeBase, useScopeOptional } from "@/lib/scope/scope-context"

export const OPEN_COMMAND_PALETTE_EVENT = "su:open-command-palette"

export function openCommandPalette() {
  window.dispatchEvent(new CustomEvent(OPEN_COMMAND_PALETTE_EVENT))
}

type CommandEntry = {
  id: string
  group: string
  label: string
  hint?: string
  icon: React.ReactNode
  run: () => void
}

const QUICK_PLACEHOLDERS = [
  { token: "{city}", hint: "Hồ Chí Minh" },
  { token: "{temp:c}", hint: "29°C" },
  { token: "{hour:2}:{min:1}", hint: "Giờ hiện tại" },
  { token: "{wind:kph}", hint: "14.2 km/h" },
]

export function CommandPalette() {
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")
  const [selected, setSelected] = React.useState(0)
  const navigate = useNavigate()
  const { accounts } = useAuth()
  const scope = useScopeOptional()
  const base = scope ? scopeBase(scope) : `/account/${accounts[0]?.id ?? 1}`

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setOpen((v) => !v)
      } else if (e.key === "Escape") {
        setOpen(false)
      }
    }
    const onEvent = () => setOpen(true)
    window.addEventListener("keydown", onKey)
    window.addEventListener(OPEN_COMMAND_PALETTE_EVENT, onEvent)
    return () => {
      window.removeEventListener("keydown", onKey)
      window.removeEventListener(OPEN_COMMAND_PALETTE_EVENT, onEvent)
    }
  }, [])

  const commands = React.useMemo<CommandEntry[]>(() => {
    const navs: CommandEntry[] = [
      { id: "overview", group: "Điều hướng", label: "Trang chủ (Overview)", icon: <LayoutDashboard className="size-4" />, run: () => navigate(`${base}/overview`) },
      { id: "rpc", group: "Điều hướng", label: "Rich Presence Studio", icon: <Sparkles className="size-4" />, run: () => navigate(`${base}/presence/rich-presence`) },
      { id: "templates", group: "Điều hướng", label: "Thư viện Mẫu (Templates)", icon: <FormInput className="size-4" />, run: () => navigate(`${base}/presence/templates`) },
      { id: "assets", group: "Điều hướng", label: "Kho ảnh (Assets)", icon: <ImagePlus className="size-4" />, run: () => navigate(`${base}/assets`) },
      { id: "voice", group: "Điều hướng", label: "Voice Camping", icon: <Volume2 className="size-4" />, run: () => navigate(`${base}/voice/voice-camping`) },
      { id: "quest", group: "Điều hướng", label: "Auto Quest 24h", icon: <Target className="size-4" />, run: () => navigate(`${base}/miscellaneous/auto-quest`) },
      { id: "badges", group: "Meilys", label: "Badges (Playtime & Variety)", icon: <Award className="size-4" />, run: () => navigate(`${base}/superutils/badges`) },
      { id: "stream", group: "Meilys", label: "Video Stream", icon: <Tv className="size-4" />, run: () => navigate(`${base}/superutils/stream`) },
      { id: "chat", group: "Meilys", label: "Auto Chat & Auto Reply", icon: <MessageSquare className="size-4" />, run: () => navigate(`${base}/superutils/chat`) },
      { id: "api", group: "Meilys", label: "Placeholder API", icon: <Code2 className="size-4" />, run: () => navigate(`${base}/superutils/api`) },
      { id: "pricing", group: "Gói dịch vụ", label: "Bảng giá & Nạp tiền", icon: <CreditCard className="size-4" />, run: () => navigate("/pricing") },
    ]

    const slotSwitchers: CommandEntry[] = accounts.map((acc) => ({
      id: `slot-${acc.id}`,
      group: "Chuyển Token Slot",
      label: `Chuyển sang ${acc.global_name ?? acc.username}`,
      hint: `@${acc.username}`,
      icon: <Users className="size-4" />,
      run: () => {
        navigate(`/account/${acc.id}/overview`)
        toast.success(`Đã chuyển sang @${acc.username}`)
      },
    }))

    const placeholders: CommandEntry[] = QUICK_PLACEHOLDERS.map((ph) => ({
      id: `ph-${ph.token}`,
      group: "Sao chép Placeholder",
      label: ph.token,
      hint: ph.hint,
      icon: <Code2 className="size-4 text-[#e4d4b7]" />,
      run: () => {
        navigator.clipboard?.writeText(ph.token).catch(() => {})
        toast.success(`Đã sao chép ${ph.token}`)
      },
    }))

    return [...navs, ...slotSwitchers, ...placeholders]
  }, [accounts, base, navigate])

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return commands
    return commands.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.group.toLowerCase().includes(q) ||
        (c.hint?.toLowerCase().includes(q) ?? false),
    )
  }, [commands, query])

  React.useEffect(() => {
    setSelected(0)
  }, [query, open])

  if (!open) return null

  const execute = (item?: CommandEntry) => {
    if (!item) return
    setOpen(false)
    setQuery("")
    item.run()
  }

  return (
    <div
      className="su-backdrop-fade fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-[14vh] backdrop-blur-sm"
      onClick={() => setOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
    >
      <div
        className="su-modal-pop w-full max-w-lg overflow-hidden rounded-2xl border border-white/15 bg-[#0e0f14] shadow-[0_28px_80px_rgba(0,0,0,0.85)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-white/[0.08] px-4 py-3">
          <Search className="size-4 text-zinc-400" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault()
                setSelected((s) => (s + 1) % Math.max(1, filtered.length))
              } else if (e.key === "ArrowUp") {
                e.preventDefault()
                setSelected((s) => (s - 1 + Math.max(1, filtered.length)) % Math.max(1, filtered.length))
              } else if (e.key === "Enter") {
                e.preventDefault()
                execute(filtered[selected])
              }
            }}
            placeholder="Tìm module, chuyển Token Slot hoặc sao chép biến {temp:c}..."
            className="w-full bg-transparent text-sm text-white outline-none placeholder:text-zinc-500"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-md p-1 text-zinc-500 hover:bg-white/10 hover:text-white"
            aria-label="Đóng"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {filtered.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onMouseEnter={() => setSelected(idx)}
              onClick={() => execute(item)}
              className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors ${
                idx === selected
                  ? "bg-[#e4d4b7]/12 text-white"
                  : "text-zinc-300 hover:bg-white/[0.05]"
              }`}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <span className={idx === selected ? "text-[#e4d4b7]" : "text-zinc-400"}>
                  {item.icon}
                </span>
                <span className="truncate font-medium">{item.label}</span>
              </span>
              <span className="shrink-0 font-mono text-[11px] text-zinc-500">
                {item.hint ?? item.group}
              </span>
            </button>
          ))}
          {filtered.length === 0 && (
            <div className="py-8 text-center text-xs text-zinc-500">
              Không tìm thấy lệnh phù hợp.
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-white/[0.07] bg-black/30 px-4 py-2 font-mono text-[10px] text-zinc-500">
          <span>↑↓ Di chuyển · Enter Chọn · ESC Đóng</span>
          <span className="text-[#e4d4b7]/80">Meilys Atelier</span>
        </div>
      </div>
    </div>
  )
}
