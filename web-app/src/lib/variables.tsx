import * as React from "react"
import { Check, Copy, Search, Sparkles } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"

export type VarItem = {
  token: string
  label: string
  example?: string
}

export type VarGroup = {
  id: string
  label: string
  items: VarItem[]
}

export const VARIABLE_GROUPS: VarGroup[] = [
  {
    id: "time",
    label: "Thời gian & Đồng hồ",
    items: [
      { token: "{time}", label: "Giờ 24h (HH:mm)", example: "21:45" },
      { token: "{time:12}", label: "Giờ 12h + AM/PM", example: "09:45 PM" },
      { token: "{time:full}", label: "Giờ:Phút:Giây (24h)", example: "21:45:12" },
      { token: "{hour:1}", label: "Giờ 24h", example: "21" },
      { token: "{hour:2}", label: "Giờ 12h", example: "09" },
      { token: "{min:1}", label: "Phút (00-59)", example: "45" },
      { token: "{sec}", label: "Giây (00-59)", example: "12" },
      { token: "{ampm}", label: "Sáng/Chiều (AM/PM)", example: "PM" },
      { token: "{day_night}", label: "Icon Ngày / Đêm", example: "🌙" },
      { token: "{emoji:clock}", label: "Đồng hồ theo giờ", example: "🕘" },
      { token: "{greeting}", label: "Lời chào tiếng Việt", example: "Chào buổi tối" },
      { token: "{en=greeting}", label: "English Greeting", example: "Good evening" },
    ],
  },
  {
    id: "date",
    label: "Ngày & Tiến trình năm",
    items: [
      { token: "{vn=week}", label: "Thứ tiếng Việt", example: "Thứ Tư" },
      { token: "{vn=date}", label: "Ngày/Tháng/Năm VN", example: "18/11/2026" },
      { token: "{en=week:1}", label: "Thứ viết tắt (EN)", example: "Wed" },
      { token: "{en=week:2}", label: "Thứ đầy đủ (EN)", example: "Wednesday" },
      { token: "{en=date:1}", label: "Ngày (DD)", example: "18" },
      { token: "{en=date}", label: "Ngày hậu tố (18th)", example: "18th" },
      { token: "{en=month:1}", label: "Tháng số (MM)", example: "11" },
      { token: "{en=month:2}", label: "Tháng viết tắt (Nov)", example: "Nov" },
      { token: "{en=month:3}", label: "Tháng đầy đủ (November)", example: "November" },
      { token: "{en=year:1}", label: "Năm 4 số", example: "2026" },
      { token: "{en=year:2}", label: "Năm 2 số", example: "26" },
      { token: "{progress:day}", label: "% ngày đã trôi qua", example: "90%" },
      { token: "{year_progress}", label: "Thanh % năm", example: "█████░ 88%" },
      { token: "{unix}", label: "Unix timestamp (s)", example: "1795013112" },
    ],
  },
  {
    id: "account",
    label: "Tài khoản, Plan & Uptime",
    items: [
      { token: "{user:name}", label: "Tên hiển thị Discord", example: "Naiya" },
      { token: "{user:tag}", label: "Username (@handle)", example: "@naiya.cloud" },
      { token: "{user:id}", label: "Discord User ID", example: "6312866..." },
      { token: "{plan}", label: "Tên gói đang dùng", example: "Terra" },
      { token: "{plan:expires}", label: "Ngày hết hạn gói", example: "26/12/2026" },
      { token: "{servers}", label: "Tổng Server tham gia", example: "48" },
      { token: "{slots}", label: "Slot tài khoản", example: "2/4" },
      { token: "{uptime:full}", label: "Uptime HH:MM:SS", example: "04:12:09" },
      { token: "{uptime:hours}", label: "Số giờ đã chạy", example: "4" },
      { token: "{uptime:minutes}", label: "Số phút đã chạy", example: "252" },
      { token: "{uptime:days}", label: "Số ngày liên tục", example: "12" },
      { token: "{latency}", label: "Ping Gateway (ms)", example: "24ms" },
      { token: "{user:icon}", label: "URL Avatar (chèn Ảnh)", example: "https://cdn..." },
      { token: "{user:banner}", label: "URL Banner (chèn Ảnh)", example: "https://cdn..." },
    ],
  },
  {
    id: "cloud",
    label: "Discord, Voice & Cloud",
    items: [
      { token: "{voice:channel}", label: "Kênh Voice đang treo", example: "#chill-lounge" },
      { token: "{voice:duration}", label: "Thời gian treo Voice", example: "02:45:10" },
      { token: "{quests:done}", label: "Số Quest đã xong", example: "14" },
      { token: "{orbs:total}", label: "Tổng Discord Orbs đã nhận", example: "4,900" },
      { token: "{badge:playtime}", label: "Mốc giờ chơi Badges", example: "6,000h" },
      { token: "{spotify:track}", label: "Tên bài Spotify đang nghe", example: "Midnight Rain" },
      { token: "{spotify:artist}", label: "Nghệ sĩ Spotify", example: "Kudasai" },
      { token: "{guild=members:SERVER_ID}", label: "Thành viên server theo ID", example: "1,240" },
      { token: "{guild=name:SERVER_ID}", label: "Tên server theo ID", example: "Meilys" },
    ],
  },
  {
    id: "weather",
    label: "Thời tiết & Không khí",
    items: [
      { token: "{city}", label: "Thành phố", example: "Hồ Chí Minh" },
      { token: "{country}", label: "Quốc gia", example: "Vietnam" },
      { token: "{temp:c}", label: "Nhiệt độ °C", example: "29°C" },
      { token: "{temp:f}", label: "Nhiệt độ °F", example: "84°F" },
      { token: "{feelslike:c}", label: "Cảm giác thực", example: "32°C" },
      { token: "{humidity}", label: "Độ ẩm", example: "74%" },
      { token: "{wind:kph}", label: "Tốc độ gió (km/h)", example: "14 km/h" },
      { token: "{cloud}", label: "Độ phủ mây", example: "25%" },
      { token: "{uv}", label: "Chỉ số tia UV", example: "6 UV" },
      { token: "{pm2.5}", label: "Bụi mịn PM2.5", example: "18 µg/m³" },
      { token: "{precip:mm}", label: "Lượng mưa (mm)", example: "0.2 mm" },
      { token: "{vis:km}", label: "Tầm nhìn xa (km)", example: "10 km" },
    ],
  },
  {
    id: "vibes",
    label: "Ngẫu nhiên & Biểu cảm",
    items: [
      { token: "{random(chill,afk,coding,sleep)}", label: "Chọn ngẫu nhiên 1 từ", example: "coding" },
      { token: "{emoji:random}", label: "Icon năng lượng ngẫu nhiên", example: "⚡" },
      { token: "{kaomoji}", label: "Kaomoji ngẫu nhiên", example: "(つ✧ω✧)つ" },
      { token: "{quote}", label: "Câu quote ngắn", example: "stay sharp" },
      { token: "{blank}", label: "Ký tự khoảng trắng ẩn", example: "(ẩn)" },
    ],
  },
]

export type ResolveVariablesOptions = {
  now?: Date
  uptimeSec?: number
  username?: string
  userTag?: string
  discordId?: string
  plan?: string
  servers?: number
  serverCount?: number
  slots?: string
  latencyMs?: number
}

function buildProgressBar(ratio: number, width = 8): string {
  const clamped = Math.max(0, Math.min(1, ratio))
  const filled = Math.round(clamped * width)
  return `${"█".repeat(filled)}${"░".repeat(Math.max(0, width - filled))} ${Math.round(clamped * 100)}%`
}

const PLAN_LABELS: Record<string, string> = {
  free: "Free",
  lite: "Firter",
  basic: "Basic",
  plus: "Plus",
  scale: "Max",
  group_basic: "Nhóm Basic",
  group_pro: "Nhóm Pro",
}

export function resolveVariablesText(
  input: string,
  opts?: ResolveVariablesOptions,
): string {
  if (!input || !input.includes("{")) return input
  const d = opts?.now ?? new Date()
  const pad = (n: number) => String(n).padStart(2, "0")
  const hr = d.getHours()
  const min = d.getMinutes()
  const sec = d.getSeconds()
  const hr12 = hr % 12 === 0 ? 12 : hr % 12
  const ampm = hr >= 12 ? "PM" : "AM"

  const up = Math.max(0, Math.floor(opts?.uptimeSec ?? 3672))
  const upH = Math.floor(up / 3600)
  const upM = Math.floor((up % 3600) / 60)
  const upS = up % 60
  const clocks = ["🕛", "🕐", "🕑", "🕒", "🕓", "🕔", "🕕", "🕖", "🕗", "🕘", "🕙", "🕚"]
  const wShort = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
  const wFull = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
  const wVn = ["Chủ Nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"]
  const mShort = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
  const mFull = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
  const kaomojis = ["(づ｡◕‿‿◕｡)づ", "(ﾉ◕ヮ◕)ﾉ*:･ﾟ✧", "(つ✧ω✧)つ", "(⌐■_■)", "( •_•)>⌐■-■"]
  const quotes = ["stay sharp", "build in silence", "own the night", "focus mode", "always online"]
  const randEmojis = ["⚡", "🌙", "🎧", "🔥", "❄️", "✨"]
  const secondIdx = sec

  const vnGreeting =
    hr < 5 ? "Đêm khuya" : hr < 11 ? "Chào buổi sáng" : hr < 14 ? "Chào buổi trưa" : hr < 18 ? "Chào buổi chiều" : "Chào buổi tối"
  const enGreeting =
    hr < 12 ? "Good morning" : hr < 18 ? "Good afternoon" : "Good evening"

  const yearStart = new Date(d.getFullYear(), 0, 1).getTime()
  const yearEnd = new Date(d.getFullYear() + 1, 0, 1).getTime()
  const yearRatio = (d.getTime() - yearStart) / Math.max(1, yearEnd - yearStart)
  const dayRatio = (hr * 3600 + min * 60 + sec) / 86400

  const ord = (n: number) => {
    const s = ["th", "st", "nd", "rd"]
    const v = n % 100
    return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`
  }

  const rawPlan = opts?.plan ? (PLAN_LABELS[opts.plan] ?? opts.plan) : "Plus"

  return input
    .replace(/\{time:full\}/g, `${pad(hr)}:${pad(min)}:${pad(sec)}`)
    .replace(/\{time:12\}/g, `${pad(hr12)}:${pad(min)} ${ampm}`)
    .replace(/\{time\}/g, `${pad(hr)}:${pad(min)}`)
    .replace(/\{hour:1\}/g, pad(hr))
    .replace(/\{hour:2\}/g, pad(hr12))
    .replace(/\{min:1\}/g, pad(min))
    .replace(/\{min:2\}/g, `${pad(min)} ${ampm}`)
    .replace(/\{sec\}/g, pad(sec))
    .replace(/\{ampm\}/g, ampm)
    .replace(/\{day_night\}|\{emoji:time\}/g, hr >= 6 && hr < 18 ? "☀️" : "🌙")
    .replace(/\{emoji:clock\}/g, clocks[hr % 12])
    .replace(/\{greeting\}/g, vnGreeting)
    .replace(/\{en=greeting\}/g, enGreeting)
    .replace(/\{vn=week\}/g, wVn[d.getDay()])
    .replace(/\{vn=date\}/g, `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`)
    .replace(/\{en=date:1\}/g, pad(d.getDate()))
    .replace(/\{en=date\}/g, ord(d.getDate()))
    .replace(/\{en=week:1\}/g, wShort[d.getDay()])
    .replace(/\{en=week:2\}/g, wFull[d.getDay()])
    .replace(/\{en=month:1\}/g, pad(d.getMonth() + 1))
    .replace(/\{en=month:2\}/g, mShort[d.getMonth()])
    .replace(/\{en=month:3\}/g, mFull[d.getMonth()])
    .replace(/\{en=year:1\}/g, String(d.getFullYear()))
    .replace(/\{en=year:2\}/g, String(d.getFullYear()).slice(-2))
    .replace(/\{progress:day\}/g, `${Math.round(dayRatio * 100)}%`)
    .replace(/\{year_progress\}/g, buildProgressBar(yearRatio, 6))
    .replace(/\{unix\}/g, String(Math.floor(d.getTime() / 1000)))
    .replace(/\{uptime:full\}/g, `${pad(upH)}:${pad(upM)}:${pad(upS)}`)
    .replace(/\{uptime:hours\}/g, String(upH))
    .replace(/\{uptime:minutes\}/g, String(Math.floor(up / 60)))
    .replace(/\{uptime:days\}/g, String(Math.floor(up / 86400)))
    .replace(/\{user:name\}/g, opts?.username || "Meilys")
    .replace(/\{user:tag\}/g, opts?.userTag ? `@${opts.userTag.replace(/^@/, "")}` : "@meilys")
    .replace(/\{user:id\}/g, opts?.discordId || "1336998398427136043")
    .replace(/\{plan\}/g, rawPlan)
    .replace(/\{servers\}/g, String(opts?.serverCount ?? opts?.servers ?? 152))
    .replace(/\{slots\}/g, opts?.slots || "1/5")
    .replace(/\{latency\}/g, `${opts?.latencyMs ?? 38}ms`)
    .replace(/\{city\}/g, "Ho Chi Minh City")
    .replace(/\{country\}/g, "Vietnam")
    .replace(/\{temp:c\}/g, "29°C")
    .replace(/\{temp:f\}/g, "84°F")
    .replace(/\{feelslike:c\}/g, "32°C")
    .replace(/\{humidity\}/g, "74%")
    .replace(/\{wind:kph\}/g, "11 km/h")
    .replace(/\{cloud\}/g, "25%")
    .replace(/\{emoji:random\}/g, randEmojis[secondIdx % randEmojis.length])
    .replace(/\{kaomoji\}/g, kaomojis[secondIdx % kaomojis.length])
    .replace(/\{quote\}/g, quotes[secondIdx % quotes.length])
    .replace(/\{invisible\}|\{blank\}|\{hide\}/g, "\u200B")
    .replace(/\{random\(([^)]+)\)\}/g, (_, list: string) => {
      const parts = list.split(",").map((s) => s.trim()).filter(Boolean)
      return parts.length > 0 ? parts[Math.floor(Math.random() * parts.length)] : ""
    })
}

export function VariablePickerButton({
  onInsert,
  compact = true,
  className,
}: {
  onInsert: (token: string) => void
  compact?: boolean
  className?: string
}) {
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")
  const [activeCat, setActiveCat] = React.useState<string>("all")
  const [copiedToken, setCopiedToken] = React.useState<string | null>(null)

  const filteredGroups = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    const base = activeCat === "all" ? VARIABLE_GROUPS : VARIABLE_GROUPS.filter((g) => g.id === activeCat)
    if (!q) return base
    return base
      .map((g) => ({
        ...g,
        items: g.items.filter(
          (it) =>
            it.token.toLowerCase().includes(q) ||
            it.label.toLowerCase().includes(q),
        ),
      }))
      .filter((g) => g.items.length > 0)
  }, [query, activeCat])

  const totalCount = React.useMemo(
    () => VARIABLE_GROUPS.reduce((acc, g) => acc + g.items.length, 0),
    [],
  )

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className={cn(
            "h-9 gap-1.5 rounded-xl border-white/10 bg-[#14151b] px-2.5 text-xs font-medium text-neutral-300 transition-colors hover:border-[#e4d4b7]/45 hover:bg-[#e4d4b7]/10 hover:text-white",
            compact ? "shrink-0" : "",
            className,
          )}
          title="Chèn biến động (thời gian, ngày, plan, thời tiết, cloud...)"
        >
          <Sparkles className="size-3.5 text-[#e4d4b7]" />
          <span>{compact ? "{ }" : "{ } Biến"}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        side="bottom"
        sideOffset={8}
        collisionPadding={16}
        className="su-modal-pop w-[370px] max-w-[calc(100vw-24px)] overflow-hidden rounded-2xl border border-white/12 bg-[#0d0e13]/98 p-0 text-white shadow-[0_28px_70px_rgba(0,0,0,0.85)] backdrop-blur-xl"
      >
        {/* Top Header + Search */}
        <div className="border-b border-white/[0.08] px-3.5 pt-3 pb-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-white">Bảng chọn biến RPC &amp; Plan</p>
              <p className="text-[11px] text-neutral-400">
                Chọn biến để chèn trực tiếp vào trường đang nhập
              </p>
            </div>
            <span className="su-champagne-pill rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums">
              {totalCount} biến
            </span>
          </div>

          <div className="relative mt-2.5">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-neutral-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm nhanh (plan, time, temp, voice, spotify...)"
              className="h-8 w-full rounded-lg border border-white/10 bg-black/50 pr-2.5 pl-8 text-xs text-white placeholder:text-neutral-500 transition-colors focus:border-[#e4d4b7]/50 focus:outline-none"
            />
          </div>

          {/* Category Filter Pills */}
          <div className="mt-2.5 flex flex-wrap gap-1">
            {[
              { id: "all", label: "Tất cả" },
              { id: "time", label: "Giờ" },
              { id: "date", label: "Ngày" },
              { id: "account", label: "Plan & Acc" },
              { id: "cloud", label: "Cloud" },
              { id: "weather", label: "Thời tiết" },
              { id: "vibes", label: "Vibes" },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCat(cat.id)}
                className={cn(
                  "shrink-0 cursor-pointer rounded-full border px-2.5 py-1 text-[10.5px] font-medium transition-all",
                  activeCat === cat.id
                    ? "border-[#e4d4b7]/45 bg-[#e4d4b7]/15 text-[#e4d4b7]"
                    : "border-white/[0.08] bg-white/[0.03] text-neutral-400 hover:bg-white/[0.08] hover:text-white",
                )}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Variables List */}
        <div className="max-h-72 space-y-3 overflow-y-auto p-2.5">
          {filteredGroups.length === 0 ? (
            <p className="py-6 text-center text-xs text-neutral-500">
              Không tìm thấy biến khớp với &ldquo;{query}&rdquo;.
            </p>
          ) : (
            filteredGroups.map((g) => (
              <div key={g.id} className="space-y-1">
                <div className="px-1.5 font-mono text-[10px] font-semibold tracking-wider text-neutral-500 uppercase">
                  {g.label}
                </div>
                <div className="grid gap-1">
                  {g.items.map((it) => {
                    const livePreview = resolveVariablesText(it.token)
                    return (
                      <div
                        key={it.token}
                        className="group flex items-center justify-between gap-2 rounded-xl border border-transparent px-2.5 py-1.5 transition-all hover:border-[#e4d4b7]/25 hover:bg-white/[0.05]"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onInsert(it.token)
                            setOpen(false)
                          }}
                          className="flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 text-left"
                        >
                          <div className="min-w-0">
                            <div className="truncate font-mono text-xs font-medium text-[#e4d4b7]">
                              {it.token}
                            </div>
                            <div className="truncate text-[11px] text-neutral-400">
                              {it.label}
                            </div>
                          </div>
                          <span className="shrink-0 rounded-md border border-white/[0.07] bg-black/50 px-1.5 py-0.5 font-mono text-[10px] text-emerald-400 tabular-nums">
                            {livePreview !== it.token ? livePreview : it.example ?? "live"}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            void navigator.clipboard?.writeText(it.token)
                            setCopiedToken(it.token)
                            setTimeout(() => setCopiedToken(null), 1200)
                          }}
                          className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-neutral-500 transition-colors hover:bg-white/10 hover:text-white"
                          title="Sao chép biến"
                        >
                          {copiedToken === it.token ? (
                            <Check className="size-3 text-emerald-400" />
                          ) : (
                            <Copy className="size-3" />
                          )}
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
