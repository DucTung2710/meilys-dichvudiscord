import * as React from "react"
import { RefreshCw, Search, Smile, X } from "lucide-react"
import { toast } from "sonner"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { apiFetch } from "@/lib/api/client"
import { VariablePickerButton } from "@/lib/variables"
import { useAuth } from "@/lib/auth/context"

export type GuildEmojiGroup = {
  id: string
  name: string
  iconUrl: string | null
  emojis: Array<{ id: string; name: string; animated: boolean; url: string }>
}

const DEFAULT_SVG_EMOJIS: Array<{ id: string; name: string; animated: boolean; url: string }> = [
  {
    id: "night_moon",
    name: "night_moon",
    animated: false,
    url: "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="15" fill="#18181b"/><path d="M20.5 21.5A8 8 0 0 1 11 9.5a8.5 8.5 0 1 0 11.5 11.5 7.9 7.9 0 0 1-2 .5Z" fill="#fde047"/></svg>`),
  },
  {
    id: "code_leaf",
    name: "code_leaf",
    animated: false,
    url: "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="15" fill="#0f172a"/><path d="M9 22c7 0 13-5 14-13-7 1-12 6-14 13Z" fill="#34d399"/><path d="M9 22l7-7" stroke="#064e3b" stroke-width="2" stroke-linecap="round"/></svg>`),
  },
  {
    id: "meilys_star",
    name: "meilys_star",
    animated: false,
    url: "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="15" fill="#09090b"/><path d="M16 5l2.8 7.6L26 16l-7.2 3.4L16 27l-2.8-7.6L6 16l7.2-3.4Z" fill="#38bdf8"/></svg>`),
  },
  {
    id: "crown_vip",
    name: "crown_vip",
    animated: false,
    url: "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="15" fill="#1c1917"/><path d="M7 22l2-10 7 5 7-5 2 10H7Z" fill="#f59e0b"/></svg>`),
  },
  {
    id: "verified",
    name: "verified",
    animated: false,
    url: "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="13" fill="#6366f1"/><path d="M11 16.5l3.2 3.2L21.5 12" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
  },
]

function parseEmojiSearch(raw: string) {
  const t = raw.trim()
  const m = t.match(/^<(a?):([a-zA-Z0-9_]+):(\d{15,22})>$/)
  if (m) {
    const animated = m[1] === "a"
    return {
      id: m[3],
      name: m[2],
      animated,
      url: `https://cdn.discordapp.com/emojis/${m[3]}.${animated ? "gif" : "webp"}?size=64`,
    }
  }
  const idM = t.match(/^(\d{15,22})$/)
  if (idM) {
    return {
      id: idM[1],
      name: `emoji_${idM[1].slice(-4)}`,
      animated: false,
      url: `https://cdn.discordapp.com/emojis/${idM[1]}.webp?size=64`,
    }
  }
  return null
}

export function CustomStatusBar({
  accountId,
  emojiId,
  emojiName,
  emojiSrc,
  text,
  onSelectEmoji,
  onChangeText,
}: {
  accountId: number
  emojiId: string
  emojiName: string
  emojiSrc: string
  text: string
  onSelectEmoji: (em: { id: string; name: string; url: string; animated: boolean }) => void
  onChangeText: (next: string) => void
}) {
  const { accessToken } = useAuth()
  const [open, setOpen] = React.useState(false)
  const [search, setSearch] = React.useState("")
  const [groups, setGroups] = React.useState<GuildEmojiGroup[]>([])
  const [loadingEmojis, setLoadingEmojis] = React.useState(false)
  const [selectedGuildId, setSelectedGuildId] = React.useState<string>("all")

  const loadEmojis = React.useCallback(
    async (force = false) => {
      const token = accessToken()
      if (!token) return
      setLoadingEmojis(true)
      try {
        const list = await apiFetch<GuildEmojiGroup[]>(
          `/account/${accountId}/emojis${force ? "?force=1" : ""}`,
          { accessToken: token },
        )
        if (Array.isArray(list)) {
          setGroups(list)
        }
      } catch {
        // ignore
      } finally {
        setLoadingEmojis(false)
      }
    },
    [accessToken, accountId],
  )

  React.useEffect(() => {
    void loadEmojis(false)
  }, [loadEmojis])

  const allGroups = React.useMemo<GuildEmojiGroup[]>(() => {
    const hasMeilys = groups.some((g) => g.id === "meilys_pack")
    if (hasMeilys) {
      return groups.map((g) =>
        g.id === "meilys_pack"
          ? { ...g, emojis: [...g.emojis, ...DEFAULT_SVG_EMOJIS] }
          : g,
      )
    }
    return [
      ...groups,
      {
        id: "meilys_pack",
        name: "Meilys Custom",
        iconUrl: "/meilys-avatar.jpg",
        emojis: DEFAULT_SVG_EMOJIS,
      },
    ]
  }, [groups])

  const directParsed = React.useMemo(() => parseEmojiSearch(search), [search])

  const filteredGroups = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    return allGroups
      .filter((g) => selectedGuildId === "all" || g.id === selectedGuildId)
      .map((g) => ({
        ...g,
        emojis: q
          ? g.emojis.filter((em) => em.name.toLowerCase().includes(q) || em.id.includes(q))
          : g.emojis,
      }))
      .filter((g) => g.emojis.length > 0)
  }, [allGroups, selectedGuildId, search])

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <div className="flex flex-1 items-center gap-2 rounded-xl border border-white/10 bg-[#121216] px-2 py-1.5 focus-within:border-white/25">
          {/* Custom Emoji Popover Trigger (Discord Server Emoji Picker Style - Image 3) */}
          <DropdownMenu open={open} onOpenChange={setOpen}>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                title={emojiName ? `:${emojiName}:` : "Chọn Custom Emoji"}
                className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/10 bg-black/45 transition-colors hover:border-white/25 hover:bg-white/10"
              >
                {emojiSrc ? (
                  <img
                    src={emojiSrc}
                    alt={emojiName}
                    className="size-5 rounded-sm object-cover"
                  />
                ) : (
                  <Smile className="size-4 text-neutral-400" />
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="start"
              sideOffset={8}
              className="flex h-[340px] w-[355px] overflow-hidden rounded-2xl border border-white/15 bg-[#111214] p-0 shadow-2xl"
            >
              {/* Left Vertical Server Rail */}
              <div className="flex w-12 shrink-0 flex-col items-center gap-2 overflow-y-auto border-r border-white/[0.08] bg-[#0b0c0e] py-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedGuildId("all")}
                  title="Tất cả server"
                  className={`flex size-8 cursor-pointer items-center justify-center rounded-xl text-[10px] font-bold transition-all ${
                    selectedGuildId === "all"
                      ? "bg-white text-black"
                      : "bg-white/10 text-neutral-300 hover:rounded-lg hover:bg-white/20"
                  }`}
                >
                  ALL
                </button>
                {allGroups.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    title={g.name}
                    onClick={() => setSelectedGuildId(g.id)}
                    className={`flex size-8 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border transition-all ${
                      selectedGuildId === g.id
                        ? "rounded-xl border-white/60 ring-2 ring-white/25"
                        : "border-white/10 opacity-75 hover:rounded-xl hover:opacity-100"
                    }`}
                  >
                    {g.iconUrl ? (
                      <img src={g.iconUrl} alt={g.name} className="size-full object-cover" />
                    ) : (
                      <span className="text-[10px] font-semibold text-white">
                        {g.name.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {/* Right Search + Emoji Grid */}
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-center gap-2 border-b border-white/[0.08] px-3 py-2.5">
                  <div className="flex flex-1 items-center gap-2 rounded-lg border border-white/10 bg-black/50 px-2.5 py-1.5">
                    <Search className="size-3.5 shrink-0 text-neutral-400" />
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Tìm kiếm emoji hoặc <:name:id>..."
                      className="w-full bg-transparent text-xs text-white outline-none placeholder:text-neutral-500"
                    />
                    {search && (
                      <button
                        type="button"
                        onClick={() => setSearch("")}
                        className="cursor-pointer text-neutral-400 hover:text-white"
                      >
                        <X className="size-3" />
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => void loadEmojis(true)}
                    disabled={loadingEmojis}
                    title="Tải lại emoji từ tất cả máy chủ"
                    className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/10 bg-black/50 text-neutral-400 transition-colors hover:border-white/25 hover:text-white disabled:opacity-50"
                  >
                    <RefreshCw className={`size-3.5 ${loadingEmojis ? "animate-spin" : ""}`} />
                  </button>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto p-3">
                  {directParsed && (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectEmoji(directParsed)
                        setSearch("")
                        setOpen(false)
                      }}
                      className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl border border-sky-400/30 bg-sky-400/10 p-2 text-left hover:bg-sky-400/20"
                    >
                      <img
                        src={directParsed.url}
                        alt={directParsed.name}
                        className="size-7 rounded object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-semibold text-white">
                          :{directParsed.name}:
                        </div>
                        <div className="text-[10px] text-sky-300">Dùng Discord Emoji ID này</div>
                      </div>
                    </button>
                  )}

                  {filteredGroups.length === 0 ? (
                    <div className="py-10 text-center text-xs text-neutral-500">
                      Không tìm thấy emoji phù hợp. Bạn có thể dán ID hoặc &lt;:name:id&gt; vào ô tìm kiếm.
                    </div>
                  ) : (
                    filteredGroups.map((g) => (
                      <div key={g.id}>
                        <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold text-neutral-300">
                          <span className="truncate">{g.name}</span>
                          <span className="font-mono text-[10px] text-neutral-500">
                            {g.emojis.length}
                          </span>
                        </div>
                        <div className="grid grid-cols-7 gap-1">
                          {g.emojis.map((em) => (
                            <button
                              key={`${g.id}-${em.id}`}
                              type="button"
                              title={`:${em.name}:`}
                              onClick={() => {
                                onSelectEmoji(em)
                                setOpen(false)
                              }}
                              className={`flex size-8 cursor-pointer items-center justify-center rounded-lg border transition-all hover:scale-110 hover:bg-white/10 ${
                                emojiId === em.id
                                  ? "border-white/40 bg-white/15"
                                  : "border-transparent"
                              }`}
                            >
                              <img
                                src={em.url}
                                alt={em.name}
                                className="size-6 rounded-sm object-cover"
                                loading="lazy"
                              />
                            </button>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </DropdownMenuContent>
          </DropdownMenu>

          <input
            value={text}
            maxLength={128}
            onChange={(e) => onChangeText(e.target.value)}
            placeholder="Nhập Custom Status..."
            className="min-w-0 flex-1 bg-transparent px-1 text-xs text-white outline-none placeholder:text-neutral-500"
          />
        </div>

        {/* { } Biến Dynamic Variable Trigger */}
        <VariablePickerButton
          compact={false}
          onInsert={(token) => {
            const next = `${text}${text && !text.endsWith(" ") ? " " : ""}${token}`.slice(0, 128)
            onChangeText(next)
            toast.success(`Đã chèn biến ${token}`)
          }}
        />
      </div>

      <div className="flex justify-end pr-1 font-mono text-[10px] text-neutral-500">
        {text.length}/128
      </div>
    </div>
  )
}
