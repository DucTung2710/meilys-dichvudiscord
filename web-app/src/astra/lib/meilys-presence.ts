// Maps the astra studio workspace <-> the Meilys slot files the RPC runner actually reads.
// scene.json: one scene per enabled RPC slot (all of them in loop/random mode, only the
// selected one in static mode). status.json: the custom status line(s).
// The full astra workspace is also kept under `scene.json#astra`, so fields Meilys has no
// runtime use for (fonts, templates, schedule...) survive a reload.
import type {
  ActivityKind,
  DashboardWorkspaceData,
  PlatformBadge,
  PresenceConfig,
  RpcSlotItem,
} from "@/astra/lib/dashboard-store";
import type { SlotFiles } from "@/astra/lib/meilys";

type Json = Record<string, unknown>
type Scene = { setup: Json; config: Json }

const KIND_TO_TYPE: Record<ActivityKind, string> = {
  playing: "PLAYING",
  streaming: "STREAMING",
  listening: "LISTENING",
  watching: "WATCHING",
  competing: "COMPETING",
}
const TYPE_TO_KIND: Record<string, ActivityKind> = Object.fromEntries(
  Object.entries(KIND_TO_TYPE).map(([kind, type]) => [type, kind as ActivityKind]),
)
const BADGE_TO_MODE: Partial<Record<PlatformBadge, string>> = {
  ps5: "PLAYSTATION",
  xbox: "XBOX",
  meta_quest: "META_QUEST",
  youtube: "YOUTUBE",
}
const MODE_TO_BADGE: Record<string, PlatformBadge> = {
  PLAYSTATION: "ps5",
  XBOX: "xbox",
  META_QUEST: "meta_quest",
  YOUTUBE: "youtube",
}
// Discord only renders images it can fetch, so site-relative paths become absolute.
const absolute = (url: string) => (url.startsWith("/") ? `${location.origin}${url}` : url.trim())
const one = (value: string) => (value.trim() ? [value.trim()] : [])
const firstText = (value: unknown) => {
  const v = Array.isArray(value) ? value[0] : value
  return typeof v === "string" ? v : ""
}
const validUrl = (url: string) => /^https?:\/\//i.test(url.trim())

export function scenesOf(file: Json | null): Scene[] {
  if (!file) return []
  if (Array.isArray(file.configs)) return file.configs as Scene[]
  return file.setup && file.config ? [{ setup: file.setup as Json, config: file.config as Json }] : []
}

function slotToScene(slot: RpcSlotItem, presence: PresenceConfig, old: Scene | undefined): Scene {
  const setup = old?.setup ?? {}
  const config = old?.config ?? {}
  // Twitch/Spotify badges are not Discord platforms: Twitch is a streaming URL, Spotify a name.
  const twitch = slot.platformBadge === "twitch"
  const kind: ActivityKind = twitch ? "streaming" : slot.activityKind
  const button = (label: string, url: string) => (label.trim() && validUrl(url) ? [{ name: label.trim(), url: url.trim() }] : [])
  const streamUrl = twitch ? "https://www.twitch.tv/discord" : validUrl(slot.detailsUrl) ? slot.detailsUrl.trim() : undefined
  return {
    setup: {
      ...setup,
      astraId: slot.id,
      label: slot.label,
      mode: BADGE_TO_MODE[slot.platformBadge] ?? "RICH_PRESENCE",
      type: KIND_TO_TYPE[kind],
      name: one(slot.platformBadge === "spotify" ? "Spotify" : slot.title),
      streamURL: kind === "streaming" ? streamUrl : undefined,
      youtubeMode: slot.platformBadge === "youtube" ? "buttons" : undefined,
      timestamp: slot.timestampMode === "elapsed" ? "{start}" : undefined,
      startTimeStamp: null,
      // Countdown: one hour from the first save in countdown mode; kept stable across later saves.
      endTimeStamp:
        slot.timestampMode !== "countdown"
          ? null
          : Number(setup.endTimeStamp) > Date.now()
            ? Number(setup.endTimeStamp)
            : Date.now() + 3_600_000,
      party:
        slot.partySize && slot.partyMax && slot.partyMax >= slot.partySize
          ? { size: [slot.partySize, slot.partyMax] }
          : undefined,
      delay: Math.max(5, presence.rotatingRpcIntervalSec || 60),
    },
    config: {
      ...config,
      "text-1": one(slot.details),
      "text-2": one(slot.state),
      "text-3": one(slot.largeImageText),
      "small-text": one(slot.smallImageText),
      bigimg: slot.largeImageUrl.trim() ? [absolute(slot.largeImageUrl)] : [],
      smallimg: slot.smallImageUrl.trim() ? [absolute(slot.smallImageUrl)] : [],
      "button-1": button(slot.button1Label, slot.button1Url),
      "button-2": button(slot.button2Label, slot.button2Url),
    },
  }
}

function sceneToSlot(scene: Scene, index: number): RpcSlotItem {
  const { setup, config } = scene
  const mode = String(setup.mode ?? "")
  const party = (setup.party as Json | undefined)?.size
  const btn = (value: unknown) => {
    const b = (Array.isArray(value) ? value[0] : value) as Json | undefined
    return { label: typeof b?.name === "string" ? b.name : "", url: typeof b?.url === "string" ? b.url : "" }
  }
  const b1 = btn(config["button-1"])
  const b2 = btn(config["button-2"])
  return {
    id: typeof setup.astraId === "string" ? setup.astraId : `rpc_meilys_${index + 1}`,
    label: typeof setup.label === "string" ? setup.label : `RPC #${index + 1}`,
    enabled: true,
    activityKind: TYPE_TO_KIND[String(setup.type)] ?? "playing",
    title: firstText(setup.name),
    details: firstText(config["text-1"]),
    detailsUrl: typeof setup.streamURL === "string" ? setup.streamURL : "",
    state: firstText(config["text-2"]),
    stateUrl: "",
    font: "Default",
    fontButton: "Default",
    platformBadge: MODE_TO_BADGE[mode] ?? (mode === "SPOTIFY" ? "spotify" : "none"),
    partySize: Array.isArray(party) ? Number(party[0]) || null : null,
    partyMax: Array.isArray(party) ? Number(party[1]) || null : null,
    largeImageUrl: firstText(config.bigimg),
    largeImageText: firstText(config["text-3"]),
    smallImageUrl: firstText(config.smallimg),
    smallImageText: firstText(config["small-text"]),
    timestampMode: setup.endTimeStamp ? "countdown" : setup.timestamp === "{start}" || setup.startTimeStamp ? "elapsed" : "none",
    button1Label: b1.label,
    button1Url: b1.url,
    button2Label: b2.label,
    button2Url: b2.url,
  }
}

/** Same rule as the server's isUnicodeEmoji: exactly one grapheme that is an emoji. */
export function isUnicodeEmoji(value: string): boolean {
  const input = value.trim()
  if (!input) return false
  const segments = [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(input)]
  return segments.length === 1 && /(?:\p{Extended_Pictographic}|\p{Regional_Indicator}|[0-9#*]\uFE0F?\u20E3)/u.test(input)
}

/** Custom emoji `<a:name:id>`, a bare unicode emoji, or nothing. */
function emojiOf(raw: string) {
  const custom = /^<(a?):([\w~]{1,40}):(\d{17,20})>$/.exec(raw.trim())
  if (custom) return { emojiName: custom[2], emojiId: custom[3], emojiAnimated: custom[1] === "a" }
  // Discord (and the server) only take one real emoji; a decorative glyph like ✦ would
  // make the whole save fail, so it is dropped instead.
  return isUnicodeEmoji(raw) ? { emojiName: raw.trim() } : {}
}

export type MeilysWrite = { config: Json | null; status: Json | null; rpcOn: boolean; statusOn: boolean }

/** What to write for a workspace. `config` is null when there is no RPC slot to save. */
export function workspaceToFiles(data: DashboardWorkspaceData, current: SlotFiles, configLimit: number): MeilysWrite {
  const { presence } = data
  const oldScenes = scenesOf(current.files.config)
  const live = data.rpcSlots.filter((slot) =>
    presence.presenceMode === "static" ? slot.id === data.activeRpcId : slot.enabled,
  )
  // A plan allows `configLimit` scenes; extra slots stay saved under #astra but don't run.
  const running = live.slice(0, Math.max(1, configLimit))
  const configs = running.map((slot) => slotToScene(slot, presence, oldScenes.find((s) => s.setup.astraId === slot.id)))
  const { setup: _s, config: _c, configs: _cs, ...rest } = current.files.config ?? {}
  const config = configs.length
    ? {
        ...rest,
        configs,
        onlineAsVr: presence.onlineAsVr,
        discordStatus: presence.discordStatus,
        astra: { rpcSlots: data.rpcSlots, activeRpcId: data.activeRpcId, presence },
      }
    : null

  const lines = (presence.statusRotatorEnabled ? presence.statusRotatorLines : [presence.customStatusText])
    .map((line) => line.trim())
    .filter(Boolean)
  const status = lines.length
    ? {
        mode: "ordered",
        delayMode: "global",
        emojiMode: "global",
        delaySeconds: Math.max(3, presence.statusRotatorIntervalSec || 15),
        ...emojiOf(presence.customStatusEmoji),
        statuses: lines.map((text) => ({ text })),
      }
    : null

  return { config, status, rpcOn: presence.enabled && Boolean(config), statusOn: presence.enabled && Boolean(status) }
}

/** The workspace the server holds; `null` when the slot has never been configured. */
export function filesToWorkspace(files: SlotFiles): Partial<DashboardWorkspaceData> | null {
  const config = files.files.config
  const scenes = scenesOf(config)
  const saved = (config?.astra ?? null) as Partial<DashboardWorkspaceData> | null
  const statusFile = files.files.status
  const statuses = Array.isArray(statusFile?.statuses) ? (statusFile.statuses as Json[]) : []
  const statusTexts = statuses.map((s) => String(s.text ?? "")).filter(Boolean)
  if (!scenes.length && !statusTexts.length) return null

  const rpcSlots = saved?.rpcSlots?.length ? saved.rpcSlots : scenes.map(sceneToSlot)
  const emoji =
    typeof statusFile?.emojiId === "string" && statusFile.emojiId
      ? `<${statusFile.emojiAnimated ? "a" : ""}:${statusFile.emojiName ?? "emoji"}:${statusFile.emojiId}>`
      : typeof statusFile?.emojiName === "string"
        ? statusFile.emojiName
        : ""
  return {
    rpcSlots: rpcSlots.length ? rpcSlots : undefined,
    activeRpcId: saved?.activeRpcId,
    presence: {
      ...(saved?.presence ?? {}),
      enabled: !files.disabled.config && scenes.length > 0,
      ...(statusTexts.length
        ? {
            customStatusText: statusTexts[0],
            customStatusEmoji: emoji,
            statusRotatorEnabled: !files.disabled.status && statusTexts.length > 1,
            statusRotatorLines: statusTexts,
            statusRotatorIntervalSec: Number(statusFile?.delaySeconds) || 15,
          }
        : {}),
    } as PresenceConfig,
  }
}
