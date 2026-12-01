import * as React from "react"
import { createPortal } from "react-dom"
import { CalendarClock, Check, ChevronDown, Clock, Copy, Minus, Pause, Pencil, Play, Plus, Power, RotateCcw, Search, Send, Sparkles, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { RpcPreview } from "@/components/presence/rpc-preview"
import { CustomStatusBar } from "@/components/discord/custom-status-bar"
import {
  AvatarWithDecoration,
  DiscordStatusIcon,
  DiscordStatusPicker,
  type DiscordOnlineStatus,
} from "@/components/discord/profile-elements"
import { apiFetch } from "@/lib/api/client"
import { accountsApi, type AccountStats } from "@/lib/api/auth"
import { presenceApi, type PresenceConfig } from "@/lib/api/presence"
import { avatarSrcPair } from "@/lib/discord-avatar"
import { resolveVariablesText } from "@/lib/variables"
import { useAuth } from "@/lib/auth/context"
import { useUnsavedGuard } from "@/lib/unsaved-guard"

const LOCAL_EMOJI_UNICODE: Record<string, string> = {
  meilys_logo: "✨",
  night_moon: "🌙",
  dev_leaf: "🍃",
  cyan_star: "💫",
  crown_vip: "👑",
  verified_dev: "✅",
}

type OnlineStatus = DiscordOnlineStatus

type CustomEmojiOption = {
  id: string
  name: string
  animated?: boolean
  src: string
}

const CUSTOM_EMOJIS: CustomEmojiOption[] = [
  { id: "meilys_logo", name: "meilys", src: "/meilys-avatar.jpg" },
  {
    id: "night_moon",
    name: "night_moon",
    src: "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="15" fill="#18181b"/><path d="M20.5 21.5A8 8 0 0 1 11 9.5a8.5 8.5 0 1 0 11.5 11.5 7.9 7.9 0 0 1-2 .5Z" fill="#fde047"/></svg>`),
  },
  {
    id: "dev_leaf",
    name: "code_leaf",
    src: "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="15" fill="#0f172a"/><path d="M9 22c7 0 13-5 14-13-7 1-12 6-14 13Z" fill="#34d399"/><path d="M9 22l7-7" stroke="#064e3b" stroke-width="2" stroke-linecap="round"/></svg>`),
  },
  {
    id: "cyan_star",
    name: "meilys_star",
    src: "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="15" fill="#09090b"/><path d="M16 5l2.8 7.6L26 16l-7.2 3.4L16 27l-2.8-7.6L6 16l7.2-3.4Z" fill="#38bdf8"/></svg>`),
  },
  {
    id: "crown_vip",
    name: "crown_vip",
    src: "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="15" fill="#1c1917"/><path d="M7 22l2-10 7 5 7-5 2 10H7Z" fill="#f59e0b"/></svg>`),
  },
  {
    id: "verified_dev",
    name: "verified",
    src: "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="13" fill="#6366f1"/><path d="M11 16.5l3.2 3.2L21.5 12" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`),
  },
]

type ProfileStep = {
  id: string
  minutes: number
  hasRich: boolean
  richConfigId: number | null
  hasCustomStatus: boolean
  emojiId: string
  emojiName: string
  emojiSrc: string
  emojiAnimated: boolean
  text: string
  hasStatus: boolean
  status: OnlineStatus
}

type ScenePreset = {
  id: string
  name: string
  mode: "loop" | "schedule"
  scheduleTime: string
  steps: ProfileStep[]
}

function RichPresetDropdown({
  value,
  configs,
  fallbackConfig,
  onChange,
}: {
  value: number | null
  configs: PresenceConfig[]
  fallbackConfig?: PresenceConfig | null
  onChange: (nextId: number | null) => void
}) {
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")
  const rootRef = React.useRef<HTMLDivElement | null>(null)

  React.useEffect(() => {
    if (!open) return
    const handleDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false)
    }
    document.addEventListener("mousedown", handleDown)
    document.addEventListener("keydown", handleKey)
    return () => {
      document.removeEventListener("mousedown", handleDown)
      document.removeEventListener("keydown", handleKey)
    }
  }, [open])

  const selected = value ? configs.find((c) => c.id === value) ?? fallbackConfig : fallbackConfig
  const options = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    return configs.filter((rc) => {
      if (!q) return true
      const data = rc.data as Record<string, unknown> | undefined
      const hay = `${rc.name} ${String(data?.name ?? "")} ${String(data?.details ?? "")}`.toLowerCase()
      return hay.includes(q)
    })
  }, [configs, query])

  const selectedData = (selected?.data as Record<string, unknown> | undefined) ?? {}
  const selectedSub = String(selectedData.details || selectedData.name || "Mặc định Live RPC")

  return (
    <div ref={rootRef} className="relative min-w-[200px] flex-1">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className={`group flex h-10 w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl border px-3 text-left transition-all duration-200 ease-out outline-none ${
          open
            ? "border-white/30 bg-[#181920] shadow-[0_0_0_3px_rgba(255,255,255,0.06)]"
            : "border-white/10 bg-[#121216] hover:border-white/20 hover:bg-[#16171d]"
        }`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex size-5 shrink-0 items-center justify-center rounded-md bg-white/[0.07] text-neutral-300">
            <Sparkles className="size-3" />
          </span>
          <div className="min-w-0">
            <div className="truncate text-xs font-medium text-white">
              {selected?.name ?? "Default Live RPC"}
            </div>
          </div>
          {value === null && (
            <span className="shrink-0 rounded-md border border-white/10 bg-white/[0.05] px-1.5 py-0.5 text-[10px] font-medium text-neutral-400">
              Mặc định
            </span>
          )}
        </div>
        <ChevronDown
          className={`size-4 shrink-0 text-neutral-400 transition-transform duration-200 ease-out group-hover:text-white ${
            open ? "rotate-180 text-white" : ""
          }`}
        />
      </button>

      <div
        role="listbox"
        className={`absolute left-0 top-[calc(100%+6px)] z-50 w-full min-w-[260px] origin-top overflow-hidden rounded-xl border border-white/12 bg-[#111217]/95 p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.7)] backdrop-blur-xl transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          open
            ? "pointer-events-auto translate-y-0 scale-100 opacity-100"
            : "pointer-events-none -translate-y-1.5 scale-[0.97] opacity-0"
        }`}
      >
        {configs.length > 3 && (
          <div className="relative mb-1.5 px-0.5">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-neutral-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm Rich Presence..."
              className="h-8 w-full rounded-lg border border-white/10 bg-black/40 pr-2.5 pl-8 text-xs text-white placeholder:text-neutral-500 focus:border-white/25 focus:outline-none"
            />
          </div>
        )}

        <div className="max-h-60 space-y-0.5 overflow-y-auto pr-0.5">
          <button
            type="button"
            role="option"
            aria-selected={value === null}
            onClick={() => {
              onChange(null)
              setOpen(false)
            }}
            className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors ${
              value === null
                ? "bg-white/12 text-white"
                : "text-neutral-300 hover:bg-white/[0.06] hover:text-white"
            }`}
          >
            <div className="min-w-0">
              <div className="truncate text-xs font-medium">
                {fallbackConfig?.name ?? "Default Live RPC"}
              </div>
              <div className="truncate text-[10px] text-neutral-400">
                Mặc định · {selectedSub}
              </div>
            </div>
            {value === null && <Check className="size-3.5 shrink-0 text-emerald-400" />}
          </button>

          {options.length > 0 && <div className="my-1 h-px bg-white/[0.06]" />}

          {options.map((rc) => {
            const isSelected = value === rc.id
            const d = (rc.data as Record<string, unknown> | undefined) ?? {}
            const subtitle = [d.name, d.details].filter(Boolean).join(" · ") || "Rich Presence Preset"
            return (
              <button
                key={rc.id}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(rc.id)
                  setOpen(false)
                }}
                className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors ${
                  isSelected
                    ? "bg-white/12 text-white"
                    : "text-neutral-300 hover:bg-white/[0.06] hover:text-white"
                }`}
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-medium">{rc.name}</div>
                  <div className="truncate text-[10px] text-neutral-400">{subtitle}</div>
                </div>
                {isSelected && <Check className="size-3.5 shrink-0 text-emerald-400" />}
              </button>
            )
          })}

          {options.length === 0 && (
            <div className="px-3 py-4 text-center text-[11px] text-neutral-500">
              Không có preset RPC nào phù hợp.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

const INITIAL_SCENES: ScenePreset[] = [
  {
    id: "night",
    name: "Night Shift",
    mode: "loop",
    scheduleTime: "22:00 - 06:00",
    steps: [
      {
        id: "step-1",
        minutes: 10,
        hasRich: true,
        richConfigId: null,
        hasCustomStatus: true,
        emojiId: CUSTOM_EMOJIS[1].id,
        emojiName: CUSTOM_EMOJIS[1].name,
        emojiSrc: CUSTOM_EMOJIS[1].src,
        emojiAnimated: false,
        text: "hôm nay buồn",
        hasStatus: true,
        status: "idle",
      },
      {
        id: "step-2",
        minutes: 10,
        hasRich: true,
        richConfigId: null,
        hasCustomStatus: true,
        emojiId: CUSTOM_EMOJIS[0].id,
        emojiName: CUSTOM_EMOJIS[0].name,
        emojiSrc: CUSTOM_EMOJIS[0].src,
        emojiAnimated: false,
        text: "code 12 tiếng 1 ngày",
        hasStatus: true,
        status: "dnd",
      },
    ],
  },
]

export function StatusRotatorPanel({
  accountId,
  previewConfig,
  richConfigs = [],
  onEditRich,
}: {
  accountId: number
  previewConfig: PresenceConfig | null
  richConfigs?: PresenceConfig[]
  onEditRich?: (configId: number | null) => void
}) {
  const { accessToken, accounts, discordProfile, user } = useAuth()
  const { setDirty, shakeTick } = useUnsavedGuard()
  const activeAcc = accounts.find((a) => a.id === accountId)

  const [scenes, setScenes] = React.useState<ScenePreset[]>(INITIAL_SCENES)
  const [savedScenes, setSavedScenes] = React.useState<ScenePreset[]>(INITIAL_SCENES)
  const [activeSceneId, setActiveSceneId] = React.useState<string>("night")
  const [activeStepIdx, setActiveStepIdx] = React.useState(0)
  const [enabled, setEnabled] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const [autoPreview, setAutoPreview] = React.useState(false)
  const [profileStats, setProfileStats] = React.useState<AccountStats | null>(null)
  const [liveNow, setLiveNow] = React.useState(() => Date.now())
  const mountTimeRef = React.useRef(Date.now())

  React.useEffect(() => {
    const id = window.setInterval(() => setLiveNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])

  React.useEffect(() => {
    const token = accessToken()
    if (!token) return
    let dead = false
    accountsApi
      .stats(token, accountId)
      .then((st) => {
        if (!dead) setProfileStats(st)
      })
      .catch(() => {})
    Promise.all([
      presenceApi.list(token, accountId, "status").catch(() => [] as PresenceConfig[]),
      presenceApi.getSettings(token, accountId).catch(() => null),
    ]).then(([statusList, settings]) => {
      if (dead) return
      const chosen =
        (settings?.status_static_id
          ? statusList.find((c) => c.id === settings.status_static_id)
          : undefined) ?? statusList[0]
      if (!chosen) return
      const d = chosen.data ?? {}
      const rawText = typeof d.text === "string" ? d.text : ""
      const rawEmojiId = typeof d.emoji_id === "string" ? d.emoji_id : ""
      const rawEmojiName = typeof d.emoji_name === "string" ? d.emoji_name.replace(/^:|:$/g, "") : ""
      const rawAnimated = Boolean(d.emoji_animated)
      const rawStatus = typeof d.status === "string" ? (d.status as OnlineStatus) : "online"
      const isSnowflake = /^\d{17,20}$/.test(rawEmojiId)
      const emojiSrc = isSnowflake
        ? `https://cdn.discordapp.com/emojis/${rawEmojiId}.${rawAnimated ? "gif" : "webp"}?size=64`
        : ""
      const hydrated = (prev: ScenePreset[]): ScenePreset[] =>
        prev.map((sc) =>
          sc.id === "night" && sc.steps[0]
            ? {
                ...sc,
                steps: sc.steps.map((st, idx) =>
                  idx === 0
                    ? {
                        ...st,
                        hasCustomStatus: Boolean(rawText || rawEmojiId || rawEmojiName) || st.hasCustomStatus,
                        text: rawText,
                        emojiId: rawEmojiId || st.emojiId,
                        emojiName: rawEmojiName || st.emojiName,
                        emojiAnimated: rawAnimated,
                        emojiSrc: emojiSrc || st.emojiSrc,
                        hasStatus: true,
                        status: settings?.online_as_vr && rawStatus === "online" ? "online_vr" : rawStatus,
                      }
                    : st,
                ),
              }
            : sc,
        )
      setScenes(hydrated)
      setSavedScenes(hydrated)
      if (settings?.status_mode && settings.status_mode !== "off") {
        setEnabled(true)
      }
    })
    return () => {
      dead = true
    }
  }, [accessToken, accountId])

  const activeScene = scenes.find((s) => s.id === activeSceneId) ?? scenes[0]
  const steps = activeScene.steps
  const safeIdx = Math.min(activeStepIdx, Math.max(0, steps.length - 1))
  const current = steps[safeIdx] ?? steps[0]
  const totalMinutes = React.useMemo(
    () => steps.reduce((acc, s) => acc + Math.max(1, s.minutes || 1), 0),
    [steps],
  )

  React.useEffect(() => {
    if (!autoPreview || steps.length <= 1) return
    const id = window.setInterval(() => {
      setActiveStepIdx((i) => (i + 1) % steps.length)
    }, 2600)
    return () => window.clearInterval(id)
  }, [autoPreview, steps.length])

  const discordId = activeAcc?.discord_id ?? discordProfile?.id ?? user?.discord_id ?? ""
  const avatarHash = activeAcc?.avatar ?? discordProfile?.avatar ?? user?.avatar ?? null
  const displayName =
    activeAcc?.global_name ??
    activeAcc?.username ??
    discordProfile?.global_name ??
    user?.username ??
    "Hairnzx_"
  const handle = activeAcc?.username ?? discordProfile?.username ?? "v2ke"
  const avatarPair = avatarSrcPair(discordId, avatarHash, undefined, 256)
  const bannerHash = profileStats?.banner ?? discordProfile?.banner ?? null
  const bannerUrl =
    bannerHash && discordId
      ? `https://cdn.discordapp.com/banners/${discordId}/${bannerHash}.${bannerHash.startsWith("a_") ? "gif" : "png"}?size=600`
      : null
  const accentHex =
    typeof profileStats?.accent_color === "number"
      ? `#${profileStats.accent_color.toString(16).padStart(6, "0")}`
      : typeof discordProfile?.accent_color === "number"
        ? `#${discordProfile.accent_color.toString(16).padStart(6, "0")}`
        : "#1e293b"
  const decorationAsset = profileStats?.avatar_decoration_asset ?? null
  const profileBio = profileStats?.bio?.trim() ?? null

  const updateScene = (updater: (scene: ScenePreset) => ScenePreset) => {
    setScenes((prev) =>
      prev.map((s) => (s.id === activeScene.id ? updater(s) : s)),
    )
  }

  const updateCurrentStep = (patch: Partial<ProfileStep>) => {
    updateScene((scene) => ({
      ...scene,
      steps: scene.steps.map((st, i) => (i === safeIdx ? { ...st, ...patch } : st)),
    }))
  }

  const addScene = () => {
    if (scenes.length >= 5) {
      toast.error("Tối đa 5 scenes.")
      return
    }
    const nextIdx = scenes.length + 1
    const newId = `scene-${Date.now()}`
    setScenes((prev) => [
      ...prev,
      {
        id: newId,
        name: `Scene ${nextIdx}`,
        mode: "loop",
        scheduleTime: "08:00 - 22:00",
        steps: [
          {
            id: `step-${Date.now()}`,
            minutes: 10,
            hasRich: true,
            richConfigId: richConfigs[0]?.id ?? null,
            hasCustomStatus: true,
            emojiId: CUSTOM_EMOJIS[0].id,
            emojiName: CUSTOM_EMOJIS[0].name,
            emojiSrc: CUSTOM_EMOJIS[0].src,
            emojiAnimated: false,
            text: "meilys 24/7",
            hasStatus: true,
            status: "online",
          },
        ],
      },
    ])
    setActiveSceneId(newId)
    setActiveStepIdx(0)
  }

  const addStep = () => {
    const newIdx = steps.length
    updateScene((s) => ({
      ...s,
      steps: [
        ...s.steps,
        {
          id: `step-${Date.now()}`,
          minutes: 10,
          hasRich: true,
          richConfigId: richConfigs[0]?.id ?? null,
          hasCustomStatus: true,
          emojiId: CUSTOM_EMOJIS[0].id,
          emojiName: CUSTOM_EMOJIS[0].name,
          emojiSrc: CUSTOM_EMOJIS[0].src,
          emojiAnimated: false,
          text: "meilys 24/7",
          hasStatus: true,
          status: "online",
        },
      ],
    }))
    setActiveStepIdx(newIdx)
  }

  const duplicateCurrentStep = () => {
    if (!current) return
    const newIdx = steps.length
    updateScene((s) => ({
      ...s,
      steps: [
        ...s.steps,
        {
          ...current,
          id: `step-${Date.now()}`,
        },
      ],
    }))
    setActiveStepIdx(newIdx)
    toast.success(`Đã nhân bản Step ${String(safeIdx + 1).padStart(2, "0")}`)
  }

  const removeCurrentStep = () => {
    if (steps.length <= 1) return
    updateScene((s) => ({
      ...s,
      steps: s.steps.filter((_, i) => i !== safeIdx),
    }))
    setActiveStepIdx(Math.max(0, safeIdx - 1))
  }

  const statusFingerprint = (list: ScenePreset[]) =>
    JSON.stringify(
      list.map((sc) => ({
        id: sc.id,
        steps: sc.steps.map((st) => ({
          id: st.id,
          hasCustomStatus: st.hasCustomStatus,
          emojiId: st.emojiId,
          emojiName: st.emojiName,
          emojiAnimated: st.emojiAnimated,
          text: st.text,
          hasStatus: st.hasStatus,
          status: st.status,
        })),
      })),
    )

  const isStatusDirty = React.useMemo(
    () => statusFingerprint(scenes) !== statusFingerprint(savedScenes),
    [scenes, savedScenes],
  )

  React.useEffect(() => {
    setDirty(isStatusDirty)
  }, [isStatusDirty, setDirty])

  React.useEffect(() => {
    return () => setDirty(false)
  }, [setDirty])

  const buildOutboundItems = (stepList: ProfileStep[]) =>
    stepList.map((k) => {
      const isSnowflake = Boolean(k.emojiId && /^\d{17,20}$/.test(k.emojiId))
      const fallbackUni = k.emojiId ? LOCAL_EMOJI_UNICODE[k.emojiId] : undefined
      const cleanName = isSnowflake
        ? k.emojiName
        : fallbackUni ?? k.emojiName
      return {
        text: k.hasCustomStatus ? k.text : "",
        emoji: k.hasCustomStatus ? cleanName : "",
        emoji_id: k.hasCustomStatus && isSnowflake ? k.emojiId : null,
        emoji_name: k.hasCustomStatus ? cleanName : null,
        emoji_animated: k.hasCustomStatus && isSnowflake ? k.emojiAnimated : false,
        status: k.hasStatus ? k.status : "online",
        minutes: k.minutes,
        richConfigId: k.hasRich ? k.richConfigId : null,
      }
    })

  const saveStatusChanges = async () => {
    const token = accessToken()
    if (!token) return
    setSaving(true)
    try {
      await apiFetch(`/account/${accountId}/presence/rotate-status`, {
        method: "POST",
        accessToken: token,
        body: {
          rotate: enabled,
          forceSync: true,
          items: buildOutboundItems(steps),
        },
      })
      setSavedScenes(scenes)
      toast.success("Đã lưu Status & Custom Status lên Discord!")
    } catch {
      toast.error("Không thể lưu Status & Custom Status.")
    } finally {
      setSaving(false)
    }
  }

  const discardStatusChanges = () => {
    setScenes((prev) =>
      prev.map((sc) => {
        const savedSc = savedScenes.find((s) => s.id === sc.id)
        if (!savedSc) return sc
        return {
          ...sc,
          steps: savedSc.steps.map((savedStep) => {
            const curMatch = sc.steps.find((st) => st.id === savedStep.id)
            return curMatch
              ? {
                  ...curMatch,
                  hasCustomStatus: savedStep.hasCustomStatus,
                  emojiId: savedStep.emojiId,
                  emojiName: savedStep.emojiName,
                  emojiSrc: savedStep.emojiSrc,
                  emojiAnimated: savedStep.emojiAnimated,
                  text: savedStep.text,
                  hasStatus: savedStep.hasStatus,
                  status: savedStep.status,
                }
              : savedStep
          }),
        }
      }),
    )
    toast.info("Đã hoàn tác thay đổi Status & Custom Status.")
  }

  const applyRotation = async (nextEnabled: boolean) => {
    const token = accessToken()
    if (!token) return
    setEnabled(nextEnabled)
    setSaving(true)
    try {
      await apiFetch(`/account/${accountId}/presence/rotate-status`, {
        method: "POST",
        accessToken: token,
        body: {
          rotate: nextEnabled,
          forceSync: nextEnabled,
          items: buildOutboundItems(steps),
        },
      })
      setSavedScenes(scenes)
      if (nextEnabled) {
        toast.success("Đã bật Service Profile & đồng bộ Custom Status lên Discord!")
      } else {
        toast.info("Đã tạm dừng xoay Service Profile.")
      }
    } catch {
      toast.error("Không thể cập nhật Service Profile.")
      setEnabled(!nextEnabled)
    } finally {
      setSaving(false)
    }
  }

  const activeRpcConfig = React.useMemo(() => {
    if (!current?.hasRich) return null
    if (current.richConfigId != null) {
      const found = richConfigs.find((c) => c.id === current.richConfigId)
      if (found) return found
    }
    return previewConfig ?? richConfigs[0] ?? null
  }, [current, richConfigs, previewConfig])

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[360px_1fr] xl:items-start">
      {/* LEFT COLUMN: Live Discord Preview + Scene Switcher + Master Power */}
      <div className="flex flex-col gap-4 xl:sticky xl:top-20">
        <Card className="overflow-hidden rounded-2xl border-white/[0.1] bg-[#111214] p-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_20px_60px_rgba(0,0,0,0.55)]">
          <div className="flex items-center justify-between border-b border-white/[0.06] bg-black/40 px-4 py-2.5">
            <div className="flex items-center gap-2">
              <span
                className={`size-2 rounded-full ${enabled ? "bg-emerald-400 animate-pulse" : "bg-neutral-500"}`}
              />
              <span className="font-mono text-[10px] font-semibold tracking-widest text-neutral-300 uppercase">
                LIVE PREVIEW · STEP {String(safeIdx + 1).padStart(2, "0")}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {steps.length > 1 && (
                <button
                  type="button"
                  onClick={() => setAutoPreview((v) => !v)}
                  title={autoPreview ? "Tạm dừng chạy thử các Step" : "Xem thử chuyển đổi giữa các Step"}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] transition-colors ${
                    autoPreview
                      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                      : "border-white/10 bg-white/5 text-neutral-300 hover:bg-white/10"
                  }`}
                >
                  {autoPreview ? <Pause className="size-2.5" /> : <Play className="size-2.5" />}
                  {autoPreview ? "Auto" : "Demo"}
                </button>
              )}
              <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-neutral-300 tabular-nums">
                {current?.minutes ?? 10}m
              </span>
            </div>
          </div>

          <div
            className="relative h-24 w-full overflow-hidden sm:h-28"
            style={{
              backgroundColor: accentHex,
              backgroundImage: bannerUrl
                ? undefined
                : `linear-gradient(135deg, ${accentHex} 0%, #0b0c10 100%)`,
            }}
          >
            {bannerUrl && (
              <img
                src={bannerUrl}
                alt="Discord banner"
                className="h-full w-full select-none object-cover"
              />
            )}
          </div>

          <div className="relative px-4 pb-5">
            <div className="-mt-10 flex items-end gap-3">
              <AvatarWithDecoration
                src={avatarPair.src}
                fallbackSrc={avatarPair.fallbackSrc}
                alt={displayName}
                initials={displayName.slice(0, 2).toUpperCase()}
                decorationAsset={decorationAsset}
                status={current?.hasStatus ? current.status : "online"}
                sizePx={76}
                ringBg="#111214"
              />
              {current?.hasCustomStatus && (current.emojiSrc || current.text) && (
                <div className="mb-1 inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#1e1f22] px-3 py-1.5 text-xs text-white shadow-sm">
                  {current.emojiSrc && (
                    <img
                      src={current.emojiSrc}
                      alt={current.emojiName}
                      className="size-4 shrink-0 rounded-sm object-cover"
                    />
                  )}
                  <span className="max-w-[175px] truncate">
                    {resolveVariablesText(current.text, {
                      now: new Date(liveNow),
                      uptimeSec: Math.floor(Math.max(0, liveNow - mountTimeRef.current) / 1000),
                      username: displayName,
                      servers: profileStats?.server_count ?? 0,
                    })}
                  </span>
                </div>
              )}
            </div>

            <div className="mt-3">
              <div className="text-lg font-bold leading-tight text-white">{displayName}</div>
              <div className="text-xs text-neutral-400">@{handle}</div>
              {profileBio && (
                <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-neutral-300">
                  {profileBio}
                </p>
              )}
            </div>

            {current?.hasRich && (
              <div className="mt-3.5">
                <RpcPreview config={activeRpcConfig} />
              </div>
            )}
          </div>
        </Card>

        {/* Scene Switcher & Master Switch */}
        <Card className="flex flex-col gap-3 rounded-2xl border-white/10 bg-[#0d0d10] p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Power className={`size-4 ${enabled ? "text-emerald-400" : "text-neutral-400"}`} />
              <div>
                <div className="text-xs font-semibold text-white">Xoay tự động</div>
                <div className="text-[11px] text-neutral-400">
                  {saving ? "Đang đồng bộ..." : enabled ? "Đang chạy theo chu kỳ" : "Đang tạm dừng"}
                </div>
              </div>
            </div>
            <Switch
              checked={enabled}
              disabled={saving}
              onCheckedChange={(v) => void applyRotation(v)}
              aria-label="Bật xoay Service Profile"
            />
          </div>

          <div className="border-t border-white/[0.06] pt-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-medium text-neutral-400">
                Scenes ({scenes.length}/5)
              </span>
              <button
                type="button"
                onClick={addScene}
                disabled={scenes.length >= 5}
                className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-neutral-300 hover:text-white disabled:opacity-40"
              >
                <Plus className="size-3" /> Tạo Scene
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {scenes.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setActiveSceneId(s.id)
                    setActiveStepIdx(0)
                  }}
                  className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                    s.id === activeScene.id
                      ? "border-white/25 bg-white/12 text-white"
                      : "border-white/5 bg-black/30 text-neutral-400 hover:text-white"
                  }`}
                >
                  {s.name}
                </button>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* RIGHT COLUMN: Horizontal Step Rail + Focused Single-Step Studio Editor */}
      <Card className="flex flex-col gap-5 rounded-2xl border-white/[0.09] bg-[#0d0e13]/95 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.07)]">
        {/* Top Scene Header & Schedule Mode */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-semibold text-white">{activeScene.name}</h3>
              <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 font-mono text-[10px] text-neutral-300 tabular-nums">
                {steps.length} steps · {totalMinutes}m / chu kỳ
              </span>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Chọn từng Step trên thanh ngang để phối Rich Presence, Custom Note &amp; Status theo thời gian.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              disabled={saving}
              onClick={() => void applyRotation(true)}
              className="h-8 gap-1.5 rounded-lg bg-white px-3 text-xs font-semibold text-black hover:bg-neutral-200 active:scale-[0.97]"
            >
              <Send className="size-3.5" />
              {enabled ? "Cập nhật Discord" : "Áp dụng ngay"}
            </Button>
            <button
              type="button"
              onClick={() => updateScene((s) => ({ ...s, mode: "loop" }))}
              className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                activeScene.mode === "loop"
                  ? "border-white/25 bg-white/12 text-white"
                  : "border-white/10 bg-black/30 text-neutral-400 hover:text-white"
              }`}
            >
              Xoay vòng 24/7
            </button>
            <button
              type="button"
              onClick={() => updateScene((s) => ({ ...s, mode: "schedule" }))}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                activeScene.mode === "schedule"
                  ? "border-white/25 bg-white/12 text-white"
                  : "border-white/10 bg-black/30 text-neutral-400 hover:text-white"
              }`}
            >
              <CalendarClock className="size-3.5" />
              Khung giờ
            </button>
            {activeScene.mode === "schedule" && (
              <Input
                value={activeScene.scheduleTime}
                onChange={(e) =>
                  updateScene((s) => ({ ...s, scheduleTime: e.target.value }))
                }
                placeholder="22:00 - 06:00"
                className="h-8 w-32 rounded-lg border-white/15 bg-black/40 px-2.5 text-xs"
              />
            )}
          </div>
        </div>

        {/* Horizontal Step Rail (Different from Neya's vertical Keyframe stack!) */}
        <div className="flex flex-wrap items-center gap-2">
          {steps.map((st, idx) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setActiveStepIdx(idx)}
              className={`group flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-left transition-all active:scale-[0.98] ${
                idx === safeIdx
                  ? "border-white/30 bg-white/12 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                  : "border-white/10 bg-black/35 text-neutral-400 hover:border-white/20 hover:bg-white/[0.04] hover:text-white"
              }`}
            >
              <DiscordStatusIcon status={st.status} size={14} />
              <div className="flex flex-col leading-tight">
                <span className="font-mono text-[11px] font-semibold">
                  Step {String(idx + 1).padStart(2, "0")}
                </span>
                {st.hasCustomStatus && st.text && (
                  <span className="max-w-[90px] truncate text-[10px] text-neutral-400">
                    {st.text}
                  </span>
                )}
              </div>
              <span className="rounded bg-black/50 px-1.5 py-0.5 font-mono text-[10px] text-neutral-300 tabular-nums">
                {st.minutes}m
              </span>
            </button>
          ))}
          <button
            type="button"
            onClick={addStep}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-white/20 px-3.5 py-2 text-xs font-medium text-neutral-300 transition-colors hover:border-white/35 hover:bg-white/[0.04] hover:text-white"
          >
            <Plus className="size-3.5" /> Thêm Step
          </button>
        </div>

        {/* Active Step Focused Editor */}
        {current && (
          <div className="flex flex-col gap-4 rounded-xl border border-white/10 bg-black/45 p-4">
            {/* Step Toolbar: Duration + Module Quick Toggles + Delete */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-3">
              <div className="flex items-center gap-2">
                <Clock className="size-3.5 text-neutral-400" />
                <span className="text-xs font-medium text-neutral-300">Thời lượng:</span>
                <div className="inline-flex items-center rounded-lg border border-white/10 bg-[#121216]">
                  <button
                    type="button"
                    onClick={() =>
                      updateCurrentStep({ minutes: Math.max(1, current.minutes - 5) })
                    }
                    className="cursor-pointer px-2 py-1 text-neutral-400 hover:text-white"
                  >
                    <Minus className="size-3" />
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={1440}
                    value={current.minutes}
                    onChange={(e) =>
                      updateCurrentStep({
                        minutes: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                    className="w-11 bg-transparent text-center font-mono text-xs text-white outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateCurrentStep({ minutes: Math.min(1440, current.minutes + 5) })
                    }
                    className="cursor-pointer px-2 py-1 text-neutral-400 hover:text-white"
                  >
                    <Plus className="size-3" />
                  </button>
                </div>
                <span className="text-[11px] text-neutral-400">phút</span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => updateCurrentStep({ hasRich: !current.hasRich })}
                  className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    current.hasRich
                      ? "border-white/25 bg-white/12 text-white"
                      : "border-white/10 bg-transparent text-neutral-500 hover:text-neutral-300"
                  }`}
                >
                  RPC
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateCurrentStep({ hasCustomStatus: !current.hasCustomStatus })
                  }
                  className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    current.hasCustomStatus
                      ? "border-white/25 bg-white/12 text-white"
                      : "border-white/10 bg-transparent text-neutral-500 hover:text-neutral-300"
                  }`}
                >
                  Custom Note
                </button>
                <button
                  type="button"
                  onClick={() => updateCurrentStep({ hasStatus: !current.hasStatus })}
                  className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    current.hasStatus
                      ? "border-white/25 bg-white/12 text-white"
                      : "border-white/10 bg-transparent text-neutral-500 hover:text-neutral-300"
                  }`}
                >
                  Status
                </button>
                <button
                  type="button"
                  onClick={duplicateCurrentStep}
                  className="ml-1 cursor-pointer rounded-lg p-1.5 text-neutral-400 transition-colors hover:bg-white/10 hover:text-white"
                  title="Nhân bản Step này"
                >
                  <Copy className="size-3.5" />
                </button>
                {steps.length > 1 && (
                  <button
                    type="button"
                    onClick={removeCurrentStep}
                    className="cursor-pointer rounded-lg p-1.5 text-neutral-500 transition-colors hover:bg-white/10 hover:text-rose-400"
                    title="Xóa Step này"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* 1. Rich Presence Selector */}
            {current.hasRich && (
              <div className="flex flex-col gap-2">
                <label className="text-[11px] font-semibold tracking-wider text-neutral-400 uppercase">
                  Rich Presence Activity
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <RichPresetDropdown
                    value={current.richConfigId}
                    configs={richConfigs}
                    fallbackConfig={previewConfig}
                    onChange={(nextId) => updateCurrentStep({ richConfigId: nextId })}
                  />
                  {onEditRich && (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => onEditRich(current.richConfigId)}
                        className="h-10 gap-1.5 rounded-xl border-white/10 bg-[#121216] px-3 text-xs hover:bg-white/10"
                      >
                        <Pencil className="size-3.5" /> Chỉnh RPC
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => onEditRich(null)}
                        className="h-10 gap-1.5 rounded-xl border-white/10 bg-[#121216] px-3 text-xs hover:bg-white/10"
                      >
                        <Plus className="size-3.5" /> Tạo mới
                      </Button>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* 2. Custom Status + Discord Server Emoji Picker + { } Biến */}
            {current.hasCustomStatus && (
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-semibold tracking-wider text-neutral-400 uppercase">
                  Custom Status
                </label>
                <CustomStatusBar
                  accountId={accountId}
                  emojiId={current.emojiId}
                  emojiName={current.emojiName}
                  emojiSrc={current.emojiSrc}
                  text={current.text}
                  onSelectEmoji={(em) =>
                    updateCurrentStep({
                      emojiId: em.id,
                      emojiName: em.name,
                      emojiSrc: em.url,
                      emojiAnimated: em.animated,
                    })
                  }
                  onChangeText={(next) => updateCurrentStep({ text: next })}
                />
              </div>
            )}

            {/* 3. Discord Status Icon Selector (Neya-style Pill Bar) */}
            {current.hasStatus && (
              <div className="flex flex-col gap-2">
                <label className="text-[11px] font-semibold tracking-wider text-neutral-400 uppercase">
                  Status
                </label>
                <div className="rounded-xl border border-white/10 bg-[#121216] p-3">
                  <DiscordStatusPicker
                    status={current.status}
                    onChange={(next) => updateCurrentStep({ status: next })}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </Card>

      {isStatusDirty &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[9999] flex justify-center px-4">
            <div
              key={shakeTick}
              role="region"
              aria-label="Thay đổi chưa lưu"
              className={`pointer-events-auto relative flex w-full max-w-[580px] items-center justify-between gap-3 overflow-hidden rounded-full border px-4 py-2.5 backdrop-blur-2xl transition-colors duration-200 ${
                shakeTick > 0
                  ? "animate-dock-shake border-amber-400/55 bg-[#161113]/95 shadow-[0_24px_80px_rgba(0,0,0,0.92),0_0_32px_rgba(251,191,36,0.22)]"
                  : "su-dynamic-island border-[#e4d4b7]/30 bg-[#0b0c10]/94 shadow-[0_24px_80px_rgba(0,0,0,0.92),0_0_28px_rgba(228,212,183,0.12),inset_0_1px_0_rgba(228,212,183,0.22)]"
              }`}
            >
              {/* Subtle Traveling Champagne Shimmer Line */}
              <span
                aria-hidden="true"
                className="su-shimmer-line pointer-events-none absolute top-0 left-0 h-[1.5px] w-1/2 bg-gradient-to-r from-transparent via-[#e4d4b7]/80 to-transparent"
              />

              <div className="flex min-w-0 items-center gap-3 pl-1">
                <span className="relative flex size-2.5 shrink-0 items-center justify-center">
                  <span
                    className={`su-beacon-ring absolute inline-flex size-full rounded-full ${
                      shakeTick > 0 ? "bg-amber-400" : "bg-[#e4d4b7]"
                    }`}
                  />
                  <span
                    className={`relative inline-flex size-2 rounded-full ${
                      shakeTick > 0
                        ? "bg-amber-400 shadow-[0_0_10px_#fbbf24]"
                        : "bg-[#e4d4b7] shadow-[0_0_10px_#e4d4b7]"
                    }`}
                  />
                </span>
                <div className="min-w-0 leading-tight">
                  <p className="truncate text-[13px] font-semibold tracking-tight text-white">
                    {shakeTick > 0
                      ? "Hãy Lưu hoặc Hoàn tác trước khi rời trang"
                      : "Có thay đổi chưa lưu"}
                  </p>
                  <p className="hidden truncate text-[11px] text-neutral-400 sm:block">
                    Áp dụng ngay Custom Status &amp; Trạng thái lên Discord
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={saving}
                  onClick={discardStatusChanges}
                  className="h-8 gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 text-xs font-medium text-neutral-300 transition-all hover:bg-white/[0.1] hover:text-white active:scale-[0.97]"
                >
                  <RotateCcw className="size-3" />
                  Hoàn tác
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={saving}
                  onClick={() => void saveStatusChanges()}
                  className="h-8 gap-1.5 rounded-full bg-white px-4 text-xs font-semibold text-black shadow-[0_6px_22px_rgba(255,255,255,0.22)] transition-all hover:bg-[#e4d4b7] active:scale-[0.97]"
                >
                  <Check className="size-3.5" />
                  {saving ? "Đang lưu..." : "Lưu thay đổi"}
                </Button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  )
}
