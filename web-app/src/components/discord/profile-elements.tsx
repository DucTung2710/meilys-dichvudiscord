import * as React from "react"

export type DiscordOnlineStatus = "online" | "online_vr" | "dnd" | "idle" | "invisible"

export const DISCORD_STATUS_META: Record<
  DiscordOnlineStatus,
  { label: string; short: string; src: string }
> = {
  online: {
    label: "Trực tuyến (Online)",
    short: "Online",
    src: "/assets/statuses/online.png",
  },
  online_vr: {
    label: "Trực tuyến trên VR",
    short: "VR",
    src: "/assets/statuses/vr.png",
  },
  dnd: {
    label: "Không làm phiền (DND)",
    short: "DND",
    src: "/assets/statuses/dnd.png",
  },
  idle: {
    label: "Chờ (Idle)",
    short: "Idle",
    src: "/assets/statuses/idle.png",
  },
  invisible: {
    label: "Ẩn (Invisible)",
    short: "Invisible",
    src: "/assets/statuses/offline.png",
  },
}

export function DiscordStatusIcon({
  status,
  size = 16,
  className = "",
}: {
  status: DiscordOnlineStatus
  size?: number
  className?: string
}) {
  const meta = DISCORD_STATUS_META[status] ?? DISCORD_STATUS_META.online
  return (
    <img
      src={meta.src}
      alt={meta.short}
      style={{ width: size, height: size }}
      className={`object-contain select-none pointer-events-none ${className}`}
      draggable={false}
    />
  )
}

export function DiscordStatusPicker({
  status,
  onChange,
}: {
  status: DiscordOnlineStatus
  onChange: (next: DiscordOnlineStatus) => void
}) {
  const [vrExpanded, setVrExpanded] = React.useState(false)
  const [lastOnline, setLastOnline] = React.useState<"online" | "online_vr">(
    status === "online_vr" ? "online_vr" : "online",
  )

  React.useEffect(() => {
    if (status === "online" || status === "online_vr") {
      setLastOnline(status)
    }
  }, [status])

  const shownOnline: "online" | "online_vr" =
    status === "online" || status === "online_vr" ? status : lastOnline
  const meta = DISCORD_STATUS_META[status] ?? DISCORD_STATUS_META.online

  const activeIdx =
    status === "dnd" ? 1 : status === "idle" ? 2 : status === "invisible" ? 3 : 0

  return (
    <div className="flex flex-wrap items-center gap-3.5">
      <div className="relative flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-[#111214] px-2.5 py-1.5 shadow-inner">
        {/* Sliding Luminous Circle Halo */}
        <span
          aria-hidden="true"
          style={{
            transform: `translate3d(${activeIdx * 34}px, -50%, 0)`,
            transition: "transform 340ms cubic-bezier(0.34, 1.45, 0.64, 1), opacity 200ms ease",
          }}
          className="pointer-events-none absolute top-1/2 left-[10px] z-0 size-7 rounded-full border-[1.75px] border-[#e4d4b7]/80 bg-white/[0.08] shadow-[0_0_16px_rgba(228,212,183,0.35),inset_0_1px_0_rgba(255,255,255,0.2)]"
        />
        {/* Online + Hover VR pill drawer */}
        <div
          className="relative z-10 flex size-7 shrink-0 items-center justify-center"
          onMouseEnter={() => setVrExpanded(true)}
          onMouseLeave={() => setVrExpanded(false)}
        >
          <div
            style={{ height: vrExpanded ? 66 : 32, width: 32 }}
            className={`absolute -top-0.5 left-1/2 z-40 -translate-x-1/2 overflow-hidden rounded-full border backdrop-blur-md transition-all duration-200 ${
              vrExpanded
                ? "border-white/20 bg-[#18191c] shadow-[0_10px_26px_rgba(0,0,0,0.85)]"
                : "border-transparent bg-transparent"
            }`}
          >
            {(["online", "online_vr"] as const).map((opt) => {
              const isPrimary = shownOnline === opt
              const isSelected = status === opt
              const visible = isPrimary || vrExpanded
              return (
                <button
                  key={opt}
                  type="button"
                  title={DISCORD_STATUS_META[opt].label}
                  onClick={() => onChange(opt)}
                  style={{
                    transform: `translateY(${isPrimary ? 0 : 32}px) scale(${isSelected ? 1.08 : 1})`,
                    opacity: visible ? (isSelected ? 1 : 0.72) : 0,
                    pointerEvents: visible ? "auto" : "none",
                  }}
                  className="absolute top-0.5 left-0.5 flex size-7 cursor-pointer items-center justify-center rounded-full transition-all duration-200 hover:bg-white/10"
                >
                  <DiscordStatusIcon status={opt} size={18} />
                </button>
              )
            })}
          </div>
        </div>

        {/* DND, Idle, Invisible */}
        {(["dnd", "idle", "invisible"] as const).map((opt) => {
          const isSelected = status === opt
          return (
            <button
              key={opt}
              type="button"
              title={DISCORD_STATUS_META[opt].label}
              onClick={() => onChange(opt)}
              className={`relative z-10 flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full transition-all duration-200 ${
                isSelected
                  ? "scale-108 opacity-100"
                  : "opacity-55 hover:bg-white/5 hover:opacity-90"
              }`}
            >
              <DiscordStatusIcon status={opt} size={18} />
            </button>
          )
        })}
      </div>

      <div className="flex flex-col leading-tight">
        <span className="text-[11px] text-neutral-400">Trạng thái đã chọn</span>
        <span className="text-xs font-semibold text-white">{meta.label}</span>
      </div>
    </div>
  )
}

export function DiscordBadges({
  publicFlags = 0,
  premiumType: _premiumType = 0,
}: {
  publicFlags?: number | null
  premiumType?: number | null
}) {
  void _premiumType
  const flags = publicFlags ?? 0
  const items: Array<{ key: string; title: string; svg: React.ReactNode }> = []

  if (flags & (1 << 6)) {
    items.push({
      key: "bravery",
      title: "HypeSquad Bravery",
      svg: (
        <svg viewBox="0 0 24 24" className="size-4">
          <path fill="#9c84ef" d="M4 3h16l-2 13-6 5-6-5L4 3Zm5.2 4.5 2.8 7 2.8-7h-5.6Z" />
        </svg>
      ),
    })
  }
  if (flags & (1 << 7)) {
    items.push({
      key: "brilliance",
      title: "HypeSquad Brilliance",
      svg: (
        <svg viewBox="0 0 24 24" className="size-4">
          <circle cx="12" cy="12" r="9" fill="#f47b67" />
          <path fill="#fff" d="M8.5 14.5 12 6.5l3.5 8h-7Z" />
        </svg>
      ),
    })
  }
  if (flags & (1 << 8)) {
    items.push({
      key: "balance",
      title: "HypeSquad Balance",
      svg: (
        <svg viewBox="0 0 24 24" className="size-4">
          <path fill="#45ddc0" d="M12 3 21 8v8l-9 5-9-5V8l9-5Z" />
        </svg>
      ),
    })
  }
  if (flags & (1 << 22)) {
    items.push({
      key: "active-dev",
      title: "Active Developer",
      svg: (
        <svg viewBox="0 0 24 24" className="size-4">
          <path fill="#3ba55c" d="M12 2 20 6.5v11L12 22l-8-4.5v-11L12 2Zm-3 7-3 3 3 3 1.4-1.4L8.8 12l1.6-1.6L9 9Zm6 0-1.4 1.4 1.6 1.6-1.6 1.6L15 15l3-3-3-3Z" />
        </svg>
      ),
    })
  }
  if (flags & (1 << 9)) {
    items.push({
      key: "early",
      title: "Early Supporter",
      svg: (
        <svg viewBox="0 0 24 24" className="size-4">
          <circle cx="12" cy="12" r="9" fill="#7289da" />
          <path fill="#fff" d="M12 7a5 5 0 1 0 5 5 5 5 0 0 0-5-5Z" />
        </svg>
      ),
    })
  }
  if (flags & ((1 << 3) | (1 << 14))) {
    items.push({
      key: "bughunter",
      title: "Bug Hunter",
      svg: (
        <svg viewBox="0 0 24 24" className="size-4">
          <circle cx="12" cy="12" r="9" fill="#3ba55c" />
          <circle cx="12" cy="12" r="4" fill="#fff" />
        </svg>
      ),
    })
  }

  if (items.length === 0) return null

  return (
    <div className="inline-flex items-center gap-1.5">
      {items.map((b) => (
        <span key={b.key} title={b.title} className="inline-flex items-center">
          {b.svg}
        </span>
      ))}
    </div>
  )
}

export function AvatarWithDecoration({
  src,
  fallbackSrc,
  alt,
  initials,
  decorationAsset,
  status = "online",
  sizePx = 72,
  ringBg = "#0d0d10",
}: {
  src?: string
  fallbackSrc?: string
  alt: string
  initials: string
  decorationAsset?: string | null
  status?: DiscordOnlineStatus
  sizePx?: number
  ringBg?: string
}) {
  const [imgSrc, setImgSrc] = React.useState(src || fallbackSrc || "")
  React.useEffect(() => {
    setImgSrc(src || fallbackSrc || "")
  }, [src, fallbackSrc])

  return (
    <div
      className="relative shrink-0"
      style={{ width: sizePx, height: sizePx }}
    >
      {/* Ambient orbital glow halo if user has no decoration preset */}
      {!decorationAsset && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-1 rounded-full bg-gradient-to-tr from-sky-400/25 via-white/15 to-fuchsia-400/25 blur-[2px]"
        />
      )}
      <div
        className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-zinc-900 shadow-xl"
        style={{ boxShadow: `0 0 0 4px ${ringBg}` }}
      >
        {imgSrc ? (
          <img
            src={imgSrc}
            alt={alt}
            onError={() => {
              if (fallbackSrc && imgSrc !== fallbackSrc) setImgSrc(fallbackSrc)
              else setImgSrc("")
            }}
            className="h-full w-full select-none object-cover"
          />
        ) : (
          <span className="text-lg font-bold text-white uppercase">
            {initials}
          </span>
        )}
      </div>

      {decorationAsset && (
        <img
          src={`https://cdn.discordapp.com/avatar-decoration-presets/${decorationAsset}.png?size=160&passthrough=true`}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 h-full w-full scale-[1.2] select-none object-contain"
        />
      )}

      <span
        className="absolute -right-0.5 -bottom-0.5 z-20 flex items-center justify-center rounded-full p-[3px] shadow-md"
        style={{ backgroundColor: ringBg }}
      >
        <DiscordStatusIcon status={status} size={Math.round(sizePx * 0.24)} />
      </span>
    </div>
  )
}
