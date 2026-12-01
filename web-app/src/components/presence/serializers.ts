import {
  GAME_PLATFORM_VALUES,
  PLATFORM_URLS,
  RICH_DEFAULT,
  WATCH_PLATFORM_VALUES,
  type ActivityType,
  type GamePlatform,
  type ListenPlatform,
  type Platform,
  type RichFormValue,
  type WatchPlatform,
} from "./rich-form"
import { STATUS_DEFAULT, type StatusFormValue } from "./status-form"

type Dict = Record<string, unknown>

// A genuine Spotify presence (the green "Listening to Spotify" card that opens
// the track on click) is spoofed with a fixed activity shape Discord special-
// cases: `id == "spotify:1"`, `name == "Spotify"`, `type == 2`, the track id in
// `sync_id`, and SYNC|PLAY flags. No `application_id` (real Spotify has none —
// the worker skips it for this shape).
const SPOTIFY_ACTIVITY_ID = "spotify:1"
const SPOTIFY_FLAGS = 48 // SYNC (16) | PLAY (32)

// Pull the base62 track id out of a Spotify link or URI. Accepts
// `open.spotify.com/track/<id>`, `spotify:track:<id>`, and bare ids.
export function spotifyTrackId(input: string): string {
  const v = input.trim()
  if (!v) return ""
  const uri = v.match(/spotify:(?:track|episode):([A-Za-z0-9]+)/)
  if (uri) return uri[1]
  const url = v.match(/open\.spotify\.com\/(?:intl-[a-z]+\/)?(?:track|episode)\/([A-Za-z0-9]+)/)
  if (url) return url[1]
  if (/^[A-Za-z0-9]+$/.test(v)) return v
  return ""
}

function s(v: unknown): string {
  return typeof v === "string" ? v : ""
}

function n(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null
}

function platformFromName(name: string, hasUrl: boolean): Platform {
  if (!hasUrl) return "none"
  return name.toLowerCase() === "youtube" ? "youtube" : "twitch"
}

function activityTypeFrom(v: unknown): ActivityType {
  return v === 0 || v === 2 || v === 3 || v === 5 ? v : 1
}

function gamePlatformFrom(v: unknown): GamePlatform {
  return typeof v === "string" &&
    (GAME_PLATFORM_VALUES as string[]).includes(v)
    ? (v as GamePlatform)
    : "none"
}

// A Watching activity is YouTube when its name is "YouTube"; otherwise Meta
// Quest when it carries the `platform` badge. The `platform` field is never set
// to "youtube" (YouTube lives in the name), so only meta_quest reads from it.
function watchPlatformFrom(name: string, platform: unknown): WatchPlatform {
  if (name.trim().toLowerCase() === "youtube") return "youtube"
  return platform === "meta_quest" ? "meta_quest" : "none"
}

function streamingName(platform: Platform, fallback: string): string {
  if (platform === "youtube") return "YouTube"
  if (platform === "twitch") return "Twitch"
  return fallback.trim() || "Streaming"
}

// A "Listening" activity is Spotify when it carries the spoofed shape (the
// fixed `spotify:1` id, or a `sync_id` track ref with the "Spotify" name).
function listenPlatformFrom(
  type: ActivityType,
  name: string,
  data: Dict
): ListenPlatform {
  if (type !== 2) return "none"
  const isSpotifyId = s(data.id) === SPOTIFY_ACTIVITY_ID
  const named =
    name.trim().toLowerCase() === "spotify" && s(data.sync_id).length > 0
  return isSpotifyId || named ? "spotify" : "none"
}

export function richFromDict(data: Dict, name: string): RichFormValue {
  const assets = (data.assets ?? {}) as Dict
  const buttons = Array.isArray(data.buttons) ? (data.buttons as unknown[]) : []
  const metadata = (data.metadata ?? {}) as Dict
  const buttonUrls = Array.isArray(metadata.button_urls)
    ? (metadata.button_urls as unknown[])
    : []
  const ts = (data.timestamps ?? {}) as Dict
  const type = activityTypeFrom(data.type)
  const rawName = s(data.name)
  const hasUrl = typeof data.url === "string" && data.url.length > 0
  const platform = type === 1 ? platformFromName(rawName, hasUrl) : "twitch"
  const activityName =
    type === 1
      ? platform === "none"
        ? rawName
        : ""
      : rawName
  const party = (data.party ?? {}) as Dict
  const partySizeArray = Array.isArray(party.size) ? (party.size as unknown[]) : []
  const party_size = typeof partySizeArray[0] === "number" ? partySizeArray[0] : null
  const party_max = typeof partySizeArray[1] === "number" ? partySizeArray[1] : null

  // Streaming without a URL: Discord's popup uses `details` as the primary
  // body line and hides `name` when both are set. `richToDict` mirrors the
  // activity name into `details` so it stays visible, and shifts the form's
  // details input into `state`. Unwind that here so the form round-trips.
  const rawDetails = s(data.details)
  const rawState = s(data.state)
  const mirrored =
    type === 1 &&
    platform === "none" &&
    rawDetails !== "" &&
    rawDetails === rawName
  const details = mirrored ? rawState : rawDetails
  const state = mirrored ? "" : rawState

  // Spotify listen: `richToDict` writes the spoofed shape (id "spotify:1",
  // track id in `sync_id`). On load, reconstruct a shareable link so the form's
  // URL input round-trips. Buttons are not used by the Spotify shape.
  const listenPlatform = listenPlatformFrom(type, rawName, data)
  const syncId = listenPlatform === "spotify" ? s(data.sync_id) : ""
  const spotifyUrl = syncId ? `https://open.spotify.com/track/${syncId}` : ""

  return {
    name,
    font: typeof data.font === "string" && data.font ? data.font : "Default",
    font_button:
      typeof data.font_button === "string" && data.font_button
        ? data.font_button
        : "Default",
    type,
    activity_name: activityName,
    platform,
    game_platform: type === 0 ? gamePlatformFrom(data.platform) : "none",
    watch_platform: type === 3 ? watchPlatformFrom(rawName, data.platform) : "none",
    listen_platform: listenPlatform,
    spotify_url: spotifyUrl,
    details,
    details_url: s(data.details_url),
    state,
    state_url: s(data.state_url),
    large_image: s(assets.large_image),
    large_text: s(assets.large_text),
    large_url: s(assets.large_url),
    small_image: s(assets.small_image),
    small_text: s(assets.small_text),
    small_url: s(assets.small_url),
    button1_label: s(buttons[0]),
    button1_url: s(buttonUrls[0]),
    button2_label: s(buttons[1]),
    button2_url: s(buttonUrls[1]),
    start_ms: n(ts.start),
    end_ms: n(ts.end),
    repeat: ts.repeat === true,
    party_size,
    party_max,
  }
}

export function richToDict(form: RichFormValue): Dict {
  const isStreaming = form.type === 1
  const streamingNoUrl = isStreaming && form.platform === "none"
  const trackId = form.type === 2 ? spotifyTrackId(form.spotify_url) : ""
  const isSpotify =
    form.type === 2 && form.listen_platform === "spotify" && trackId !== ""
  // Watching → YouTube forces the activity name (header "Watching YouTube"); it
  // is NOT a `platform` badge (only Meta Quest is, below).
  const isWatchYoutube = form.type === 3 && form.watch_platform === "youtube"
  const out: Dict = {
    name: isStreaming
      ? streamingName(form.platform, form.activity_name)
      : isSpotify
        ? "Spotify"
        : isWatchYoutube
          ? "YouTube"
          : form.activity_name.trim() || " ",
    type: form.type,
  }
  if (isStreaming && form.platform !== "none") {
    out.url = PLATFORM_URLS[form.platform]
  }
  // Spotify spoof: the fixed `spotify:1` id + track id in `sync_id` + SYNC|PLAY
  // flags are what make Discord render the green, clickable "Listening to
  // Spotify" card (opens open.spotify.com/track/<sync_id>). No application_id.
  if (isSpotify) {
    out.id = SPOTIFY_ACTIVITY_ID
    out.sync_id = trackId
    out.flags = SPOTIFY_FLAGS
    out.party = { id: `spotify:${trackId}` }
  }
  // Console badge (Meta Quest / PS5 / Xbox) on "Playing" activities — Discord's
  // activity `platform` field. Omitted when "none" or not a Playing activity.
  if (form.type === 0 && form.game_platform !== "none") {
    out.platform = form.game_platform
  }
  // Meta Quest badge on "Watching" activities — Discord's `platform` field.
  // (YouTube is handled via the name above, not as a badge.)
  if (form.type === 3 && form.watch_platform === "meta_quest") {
    out.platform = form.watch_platform
  }
  // Discord's Streaming popup uses `details` as the primary body line and
  // hides `name` when both are set — falling back to `name` only when
  // details is empty. For streaming with no URL, mirror the activity name
  // into `details` so it stays visible, and shift the form's details input
  // into `state` (the second body line). The form hides its state input in
  // this mode; `richFromDict` reverses the mirror on load.
  if (streamingNoUrl) {
    const activity = form.activity_name.trim()
    if (activity) out.details = activity
    else if (form.details) out.details = form.details
    if (activity && form.details) out.state = form.details
    else if (form.state) out.state = form.state
  } else {
    if (form.details) out.details = form.details
    if (form.state) out.state = form.state
  }
  if (form.details_url) out.details_url = form.details_url
  if (form.state_url) out.state_url = form.state_url

  const assets: Dict = {}
  if (form.large_image) assets.large_image = form.large_image
  if (form.large_text) assets.large_text = form.large_text
  if (form.large_url) assets.large_url = form.large_url
  if (form.small_image) assets.small_image = form.small_image
  if (form.small_text) assets.small_text = form.small_text
  if (form.small_url) assets.small_url = form.small_url

  if (Object.keys(assets).length) {
    out.assets = assets
  }

  const buttonLabels: string[] = []
  const buttonUrls: string[] = []

  // Discord caps button labels at 32 chars and rejects change_presence
  // (error 50035) otherwise. The input's maxLength guards typing, but slice
  // here too so the saved payload can never exceed it.
  if (form.button1_label) {
    buttonLabels.push(form.button1_label.slice(0, 32))
    buttonUrls.push(form.button1_url || "")
  }

  if (form.button2_label) {
    buttonLabels.push(form.button2_label.slice(0, 32))
    buttonUrls.push(form.button2_url || "")
  }

  if (buttonLabels.length) {
    out.buttons = buttonLabels
    out.metadata = {
      button_urls: buttonUrls,
    }
  }

  if (form.start_ms !== null || form.end_ms !== null) {
    const timestamps: Dict = {}
    if (form.start_ms !== null) timestamps.start = form.start_ms
    if (form.end_ms !== null) timestamps.end = form.end_ms
    // Repeat only makes sense with a full start+end window (Watching/Listening).
    // The worker re-anchors the window to "now" on each apply so the timer loops.
    if (
      form.repeat &&
      form.start_ms !== null &&
      form.end_ms !== null &&
      (form.type === 2 || form.type === 3)
    ) {
      timestamps.repeat = true
    }
    out.timestamps = timestamps
  }
  // Spotify already set `out.party` to its own id; don't clobber it.
  if (!isSpotify && form.party_size !== null && form.party_max !== null) {
    out.party = {
      id: "meilys-party",
      size: [form.party_size, form.party_max],
    }
  }
  if (form.font && form.font !== "Default") out.font = form.font
  if (form.font_button && form.font_button !== "Default")
    out.font_button = form.font_button
  return out
}

export function statusFromDict(data: Dict, name: string): StatusFormValue {
  return {
    name,
    font: typeof data.font === "string" && data.font ? (data.font as string) : "Default",
    state: s(data.state) || s(data.name),
    emoji: s(data.emoji),
    status: ((["online", "idle", "dnd", "invisible"] as const).includes(
      data.status as never,
    )
      ? (data.status as StatusFormValue["status"])
      : "online"),
  }
}

export function statusToDict(form: StatusFormValue): Dict {
  const out: Dict = {
    name: form.state || " ",
    state: form.state,
    status: form.status,
  }
  if (form.emoji.trim()) out.emoji = form.emoji.trim()
  if (form.font && form.font !== "Default") out.font = form.font
  return out
}

export function sanitizeConfig(
  kind: "rich" | "status",
  rawName: unknown,
  rawData: unknown,
): { name: string; data: Record<string, any> } | null {
  if (typeof rawName !== "string" || !rawData || typeof rawData !== "object") {
    return null
  }

  const name = rawName.slice(0, 64)
  const cleanData: Record<string, any> = {}
  const rawObj = rawData as Record<string, any>

  if (typeof rawObj.font === "string" && rawObj.font) {
    cleanData.font = rawObj.font.slice(0, 48)
  }

  if (kind === "rich") {
    if (typeof rawObj.font_button === "string" && rawObj.font_button) {
      cleanData.font_button = rawObj.font_button.slice(0, 48)
    }
    if (typeof rawObj.name === "string") cleanData.name = rawObj.name.slice(0, 128)
    if (typeof rawObj.type === "number") cleanData.type = rawObj.type
    if (typeof rawObj.details === "string") cleanData.details = rawObj.details.slice(0, 128)
    if (typeof rawObj.state === "string") cleanData.state = rawObj.state.slice(0, 64)
    // Spotify spoof fields: fixed id + track id (base62) + SYNC|PLAY flags.
    if (rawObj.id === SPOTIFY_ACTIVITY_ID) cleanData.id = SPOTIFY_ACTIVITY_ID
    if (typeof rawObj.sync_id === "string") cleanData.sync_id = rawObj.sync_id.slice(0, 128)
    if (rawObj.flags === SPOTIFY_FLAGS) cleanData.flags = SPOTIFY_FLAGS
    
    const sanitizeUrl = (url: any, max: number) => {
      if (typeof url !== "string") return undefined
      const trimmed = url.trim()
      if (!trimmed) return undefined
      // A placeholder/`{random:…}` template (e.g. `{random:https://a|https://b}`)
      // is a valid URL field — the backend validates every expanded branch. Only
      // require the http(s) prefix for plain, template-free URLs.
      const lower = trimmed.toLowerCase()
      const isTemplate = trimmed.includes("{")
      if (!isTemplate && !lower.startsWith("http://") && !lower.startsWith("https://")) {
        return undefined
      }
      return trimmed.slice(0, max)
    }

    const details_url = sanitizeUrl(rawObj.details_url, 512)
    if (details_url) cleanData.details_url = details_url

    const state_url = sanitizeUrl(rawObj.state_url, 512)
    if (state_url) cleanData.state_url = state_url

    const url = sanitizeUrl(rawObj.url, 512)
    if (url) cleanData.url = url

    if (
      (GAME_PLATFORM_VALUES as string[]).includes(rawObj.platform) ||
      (WATCH_PLATFORM_VALUES as string[]).includes(rawObj.platform)
    ) {
      cleanData.platform = rawObj.platform
    }

    if (rawObj.assets && typeof rawObj.assets === "object") {
      const cleanAssets: Record<string, any> = {}
      const ra = rawObj.assets as Record<string, any>
      if (typeof ra.large_image === "string") cleanAssets.large_image = ra.large_image.slice(0, 256)
      if (typeof ra.large_text === "string") cleanAssets.large_text = ra.large_text.slice(0, 64)

      const large_url = sanitizeUrl(ra.large_url, 512)
      if (large_url) cleanAssets.large_url = large_url

      if (typeof ra.small_image === "string") cleanAssets.small_image = ra.small_image.slice(0, 256)
      if (typeof ra.small_text === "string") cleanAssets.small_text = ra.small_text.slice(0, 128)
      
      const small_url = sanitizeUrl(ra.small_url, 512)
      if (small_url) cleanAssets.small_url = small_url

      if (Object.keys(cleanAssets).length > 0) cleanData.assets = cleanAssets
    }

    if (Array.isArray(rawObj.buttons)) {
      const cleanButtons = rawObj.buttons
        .filter((b: any) => typeof b === "string" && b.trim().length > 0)
        .map((b: string) => b.slice(0, 32))
        .slice(0, 2)
      if (cleanButtons.length > 0) cleanData.buttons = cleanButtons
    }

    if (rawObj.metadata && typeof rawObj.metadata === "object") {
      const rm = rawObj.metadata as Record<string, any>
      if (Array.isArray(rm.button_urls)) {
        const cleanUrls = rm.button_urls
          .map((u: any) => sanitizeUrl(u, 512))
          .filter(Boolean) as string[]
        if (cleanUrls.length > 0) {
          cleanData.metadata = { button_urls: cleanUrls.slice(0, 2) }
        }
      }
    }

    if (rawObj.timestamps && typeof rawObj.timestamps === "object") {
      const cleanTs: Record<string, any> = {}
      const rt = rawObj.timestamps as Record<string, any>
      if (typeof rt.start === "number" && Number.isInteger(rt.start)) cleanTs.start = rt.start
      if (typeof rt.end === "number" && Number.isInteger(rt.end)) cleanTs.end = rt.end
      // Repeat is only meaningful with a full start+end window.
      if (rt.repeat === true && cleanTs.start !== undefined && cleanTs.end !== undefined) {
        cleanTs.repeat = true
      }
      if (Object.keys(cleanTs).length > 0) cleanData.timestamps = cleanTs
    }

    if (rawObj.party && typeof rawObj.party === "object") {
      const cleanParty: Record<string, any> = {}
      const rp = rawObj.party as Record<string, any>
      if (typeof rp.id === "string") cleanParty.id = rp.id.slice(0, 128)
      if (Array.isArray(rp.size) && rp.size.length === 2) {
        const curr = Number(rp.size[0])
        const max = Number(rp.size[1])
        if (Number.isInteger(curr) && curr >= 0 && Number.isInteger(max) && max >= 0 && curr <= max) {
          cleanParty.size = [curr, max]
        }
      }
      // Spotify party carries only an id (no size); other parties need both.
      if (cleanParty.id && (cleanParty.size || cleanData.id === SPOTIFY_ACTIVITY_ID)) {
        cleanData.party = cleanParty
      }
    }
  } else {
    if (typeof rawObj.name === "string") cleanData.name = rawObj.name.slice(0, 128)
    if (typeof rawObj.state === "string") cleanData.state = rawObj.state.slice(0, 128)
    if (typeof rawObj.emoji === "string") cleanData.emoji = rawObj.emoji.slice(0, 60)
    
    const status = rawObj.status
    if (status === "online" || status === "idle" || status === "dnd" || status === "invisible") {
      cleanData.status = status
    }
  }

  return { name, data: cleanData }
}

export { RICH_DEFAULT, STATUS_DEFAULT }