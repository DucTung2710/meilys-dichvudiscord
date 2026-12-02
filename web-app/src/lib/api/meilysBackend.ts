// Adapter: the React UI speaks its own REST shape (/account, /auth/me, ...); Meilys serves
// /api/me, /api/billing, /api/config/toggle ... on the same origin with a cookie session.
// Each handler below translates one UI call into the real Meilys call. Anything not wired
// yet throws "not_supported" so the UI shows an error instead of fake data.
import { ApiError } from "@/lib/api/client"
import { planAccountSlots, type PlanId } from "@/lib/pricing/data"

type Opts = { method?: string; body?: unknown; rawBody?: BodyInit }
type Json = Record<string, unknown>

type MeilysSlot = {
  id: string
  tokenUserId: string | null
  tokenUsername: string | null
  tokenState: "active" | "invalid" | "none"
  active: boolean
  startsAt?: number
  expiresAt: number
  folder: string | null
}
type MeilysBilling = {
  ownerId: string
  plan: { id: string; expiresAt: number } | null
  planVersion: number
  balance: number
  payments: { sepay: boolean; card2k: boolean }
  slots: MeilysSlot[]
  topups: MeilysPayment[]
}
type MeilysPayment = {
  id: string
  type: string
  provider?: string
  providerMessage?: string
  invoice: string
  amount: number
  status: "pending" | "paid" | "expired" | "failed" | "debit"
  createdAt: number
  expiresAt: number
  qrImage: string
  planId?: string
}
type MeilysMe = {
  loggedIn: boolean
  admin: boolean
  user?: { id: string; username: string; avatar: string | null }
}

const ADMIN_FLAG = 1 << 11
// Meilys plan ids -> the UI's plan tiers (names and prices on the UI side are display only).
const PLAN_MAP: Record<string, PlanId> = { free: "free", pluna: "basic", pterra: "plus", psol: "scale", pgalaxy: "scale" }

async function call<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const response = await fetch(path, {
    method: init.method ?? "GET",
    credentials: "same-origin",
    cache: "no-store",
    headers: init.body === undefined ? undefined : { "content-type": "application/json" },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  })
  const data = (await response.json().catch(() => ({}))) as Json
  if (!response.ok) {
    const message = typeof data.error === "string" ? data.error : `HTTP ${response.status}`
    throw new ApiError(response.status === 401 ? "unauthorized" : "meilys_error", message, response.status)
  }
  return data as T
}

const notSupported = (path: string) =>
  new ApiError("not_supported", `Chức năng này chưa được nối với Meilys (${path}).`, 501)

const iso = (ms: number | null | undefined) => (ms ? new Date(ms).toISOString() : null)

// UI account ids are numbers; Meilys slots have string ids. Position + 1 is stable for one owner.
let slotCache: MeilysSlot[] = []
let ownerIdCache = ""
async function loadSlots() {
  const billing = await call<MeilysBilling>("/api/billing")
  slotCache = billing.slots
  ownerIdCache = billing.ownerId
  return billing
}
async function currentOwnerId() {
  return ownerIdCache || (await loadSlots()).ownerId
}
async function slotFor(id: number) {
  if (!slotCache[id - 1]) await loadSlots()
  const slot = slotCache[id - 1]
  if (!slot) throw new ApiError("not_found", "Không tìm thấy tài khoản.", 404)
  return slot
}

function toAccount(slot: MeilysSlot, index: number) {
  return {
    id: index + 1,
    discord_id: slot.tokenUserId ?? "",
    username: slot.tokenUsername ?? "",
    global_name: slot.tokenUsername,
    avatar: null,
    premium_type: null,
    platform: "desktop",
    created_at: iso(slot.startsAt) ?? new Date(0).toISOString(),
  }
}

async function me() {
  const value = await call<MeilysMe>("/api/me")
  if (!value.loggedIn || !value.user) throw new ApiError("unauthorized", "Chưa đăng nhập.", 401)
  const billing = await loadSlots().catch(() => null)
  const plan = PLAN_MAP[billing?.plan?.id ?? "free"] ?? "free"
  return {
    // The UI never sends this id back to the server; the Discord id is the real key.
    id: 1,
    discord_id: value.user.id,
    email: "",
    username: value.user.username,
    avatar: value.user.avatar,
    premium: plan !== "free",
    plan,
    plan_expires_at: iso(billing?.plan?.expiresAt),
    // The UI derives its slot count from its own plan table; top it up to the real Meilys slot count.
    extra_slots: Math.max(0, (billing?.slots.filter((slot) => slot.active).length ?? 0) - planAccountSlots(plan)),
    created_at: new Date(0).toISOString(),
    last_login_at: null,
    flags: value.admin ? ADMIN_FLAG : 0,
  }
}

async function accountState(id: number) {
  const slot = await slotFor(id)
  // "Running" in the UI is the RPC switch that the power button drives (see the power route).
  // No saved scene means the runner has nothing to start, so don't report it as on.
  const files = await slotFiles(slot).catch(() => null)
  const rpcOn = slot.tokenState === "active" && Boolean(files && !files.disabled.config && scenesOf(files.files.config).length)
  const running = slot.active && rpcOn
  return {
    ...toAccount(slot, id - 1),
    running,
    auto_start_enabled: true,
    started_at: running ? iso(slot.startsAt) : null,
    invalid_token: slot.tokenState === "invalid",
    last_error: slot.tokenState === "invalid" ? "Token Discord sai hoặc hết hạn." : slot.active ? null : "Slot đã hết hạn.",
  }
}

// ---- Payments: a UI "order" is a Meilys SePay plan payment. Its numeric id is createdAt.
const PLAN_NAMES: Record<string, string> = { pluna: "Luna", pterra: "Terra", psol: "Sol" }
const BUYABLE: Record<string, string> = { pluna: "pluna", pterra: "pterra", psol: "psol", basic: "pluna", plus: "pterra", scale: "psol" }

function toOrder(payment: MeilysPayment) {
  // The QR image is https://img.vietqr.io/image/<bin>-<account>-compact2.png?amount=&addInfo=&accountName=
  const qr = new URL(payment.qrImage, location.origin)
  const [bin = "", account = ""] = (qr.pathname.split("/").pop() ?? "").split("-")
  const status = payment.status === "paid" ? "paid" : payment.status === "pending" && payment.expiresAt > Date.now() ? "pending" : payment.status === "failed" ? "aborted" : "expired"
  return {
    id: payment.createdAt,
    code: payment.invoice,
    plan: PLAN_NAMES[payment.planId ?? ""] ?? payment.planId ?? "",
    months: 1,
    amount_vnd: payment.amount,
    status,
    created_at: new Date(payment.createdAt).toISOString(),
    expires_at: new Date(payment.expiresAt).toISOString(),
    qr_content: payment.qrImage,
    bank_bin: bin,
    account_number: account,
    account_name: qr.searchParams.get("accountName") ?? "",
  }
}

async function planPayments() {
  const billing = await call<MeilysBilling>("/api/billing")
  return { billing, payments: billing.topups.filter((item) => item.type === "plan") }
}

async function currentOrder() {
  const { payments } = await planPayments()
  const pending = payments.find((item) => item.status === "pending" && item.expiresAt > Date.now())
  return pending ? toOrder(pending) : null
}

async function createOrder(body: Json) {
  const planId = BUYABLE[String(body.plan)]
  if (!planId) throw new ApiError("invalid_plan", "Gói này không bán trên Meilys.", 400)
  if (Number(body.months) !== 1) throw new ApiError("invalid_cycle", "Meilys bán gói theo từng 30 ngày.", 400)
  const existing = await currentOrder()
  if (existing) throw new ApiError("payment_pending", "Bạn đang có một giao dịch chờ thanh toán.", 409)
  const { billing } = await planPayments()
  try {
    const created = await call<{ payment: MeilysPayment }>("/api/billing/plan-payment", {
      method: "POST",
      body: { ownerId: billing.ownerId, planId, requestId: crypto.randomUUID(), version: billing.planVersion },
    })
    return toOrder({ ...created.payment, type: "plan" })
  } catch (error) {
    // A second create racing the first (the dialog can fire twice) hits Meilys' one-pending-payment rule.
    if (error instanceof ApiError && error.status === 409 && (await currentOrder())) {
      throw new ApiError("payment_pending", "Bạn đang có một giao dịch chờ thanh toán.", 409)
    }
    throw error
  }
}

// ---- Wallet: balance, SePay deposits, Card2k cards and plan purchases paid from the balance.
async function wallet() {
  const billing = await call<MeilysBilling>("/api/billing")
  return {
    balance: billing.balance,
    sepay: billing.payments.sepay,
    card2k: billing.payments.card2k,
    history: billing.topups.map((item) => ({
      id: item.id,
      kind: item.type === "plan" ? "plan" : item.type === "debit" ? "debit" : "topup",
      provider: item.provider ?? "",
      invoice: item.invoice,
      amount: item.amount,
      // A pending QR past its expiry is dead even before Meilys' sweeper marks it.
      status: item.status === "pending" && item.expiresAt <= Date.now() ? "expired" : item.status,
      message: item.providerMessage ?? null,
      created_at: new Date(item.createdAt).toISOString(),
    })),
  }
}

function toDeposit(payment: MeilysPayment) {
  const order = toOrder(payment)
  return {
    id: payment.id,
    invoice: payment.invoice,
    amount: payment.amount,
    status: payment.status,
    qr_image: payment.qrImage,
    bank_bin: order.bank_bin,
    account_number: order.account_number,
    account_name: order.account_name,
    expires_at: order.expires_at,
  }
}

async function buyWithBalance(body: Json) {
  const planId = BUYABLE[String(body.plan)]
  if (!planId) throw new ApiError("invalid_plan", "Gói này không bán trên Meilys.", 400)
  const billing = await call<MeilysBilling>("/api/billing")
  const updated = await call<MeilysBilling>("/api/billing/buy", {
    method: "POST",
    body: { ownerId: billing.ownerId, planId, requestId: crypto.randomUUID(), version: billing.planVersion },
  })
  slotCache = updated.slots
  return { balance: updated.balance }
}

// ---- Presence: UI "rich" configs are the scenes of the slot's scene.json, UI "status" configs
// are the lines of its status.json. Ids are positions (1-based). Only the first line of each
// rotating field is shown in the UI; saving keeps the other lines so nothing is lost.
type Scene = { setup: Json; config: Json }
type SlotFiles = { files: { config: Json | null; status: Json | null }; disabled: { config: boolean; status: boolean } }

const RPC_TYPES: Record<number, string> = { 0: "PLAYING", 1: "STREAMING", 2: "LISTENING", 3: "WATCHING", 5: "COMPETING" }
const RPC_TYPE_IDS: Record<string, number> = { PLAYING: 0, STREAMING: 1, LISTENING: 2, WATCHING: 3, COMPETING: 5 }
const MODE_TO_PLATFORM: Record<string, string> = { META_QUEST: "meta_quest", PLAYSTATION: "ps5", XBOX: "xbox", SAMSUNG: "samsung" }
const PLATFORM_TO_MODE: Record<string, string> = { meta_quest: "META_QUEST", quest: "META_QUEST", ps5: "PLAYSTATION", xbox: "XBOX", samsung: "SAMSUNG" }
const RELOAD_STEPS = [5, 10, 20, 60, 120, 180, 300, 600, 3600]
const snapReload = (seconds: unknown) => {
  const target = Number(seconds) || 20
  return RELOAD_STEPS.reduce((best, step) => (Math.abs(step - target) < Math.abs(best - target) ? step : best), 20)
}
const first = (value: unknown) => (Array.isArray(value) ? value[0] : value)
const text = (value: unknown) => (typeof value === "string" && value.trim() ? value : undefined)
const keepRest = (old: unknown, value: unknown) =>
  value === undefined || value === "" || value === null ? [] : [value, ...(Array.isArray(old) ? old.slice(1) : [])]

function scenesOf(file: Json | null): Scene[] {
  if (!file) return []
  if (Array.isArray(file.configs)) return file.configs as Scene[]
  return file.setup && file.config ? [{ setup: file.setup as Json, config: file.config as Json }] : []
}

// Meilys stores start/end as a millisecond number or "dd/mm/yyyy".
function msOf(value: unknown) {
  if (typeof value === "number") return value
  if (typeof value !== "string" || !value) return undefined
  if (/^\d+$/.test(value)) return Number(value)
  const m = value.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/)
  return m ? new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1])).getTime() : undefined
}

function sceneToRich(scene: Scene) {
  const { setup, config } = scene
  // The editors speak Discord's activity shape: button labels in `buttons`, their urls in `metadata.button_urls`.
  const buttons = [first(config["button-1"]), first(config["button-2"])]
    .filter((b): b is { name: string; url: string } => Boolean(b && typeof b === "object" && (b as Json).name && (b as Json).url))
  const start = msOf(setup.startTimeStamp)
  const end = msOf(setup.endTimeStamp)
  const platform = MODE_TO_PLATFORM[String(setup.mode)]
  const party = (setup.party as Json | undefined)?.size
  return {
    name: text(first(setup.name)) ?? "Meilys",
    type: RPC_TYPE_IDS[String(setup.type)] ?? 2,
    ...(platform ? { platform } : {}),
    ...(text(setup.streamURL) ? { url: setup.streamURL } : {}),
    details: text(first(config["text-1"])),
    state: text(first(config["text-2"])),
    assets: {
      large_image: text(first(config.bigimg)),
      large_text: text(first(config["text-3"])),
      small_image: text(first(config.smallimg)),
      small_text: text(first(config["small-text"])),
    },
    ...(Array.isArray(party) ? { party: { size: party } } : {}),
    ...(buttons.length ? { buttons: buttons.map((b) => b.name), metadata: { button_urls: buttons.map((b) => b.url) } } : {}),
    ...(start || end ? { timestamps: { ...(start ? { start } : {}), ...(end ? { end } : {}) } } : {}),
  }
}

function richToScene(data: Json, old: Scene | undefined, label: string | undefined): Scene {
  const setup = old?.setup ?? { city: "", delay: 20, mode: "RICH_PRESENCE", timestamp: "{start}" }
  const config = old?.config ?? {}
  const assets = (data.assets ?? {}) as Json
  // Accept Discord's shape (labels + metadata.button_urls) and the older {label,url} objects.
  const urls = Array.isArray((data.metadata as Json | undefined)?.button_urls) ? ((data.metadata as Json).button_urls as unknown[]) : []
  const buttons = (Array.isArray(data.buttons) ? (data.buttons as unknown[]) : [])
    .map((b, i) => (typeof b === "string" ? { label: b, url: String(urls[i] ?? "") } : (b as { label: string; url: string })))
    .filter((b) => text(b?.label) && /^https?:\/\//.test(String(b?.url ?? "")))
  const ts = (data.timestamps ?? {}) as Json
  const type = RPC_TYPES[Number(data.type)] ?? "LISTENING"
  // Only platform modes are driven by the editor; keep modes it cannot express (SPOTIFY, YOUTUBE).
  const oldMode = String(setup.mode ?? "RICH_PRESENCE")
  const mode = PLATFORM_TO_MODE[String(data.platform ?? "")] ?? (oldMode in MODE_TO_PLATFORM ? "RICH_PRESENCE" : oldMode)
  const size = ((data.party ?? {}) as Json).size
  const party = Array.isArray(size) && Number(size[0]) > 0 && Number(size[1]) >= Number(size[0]) ? { size: [Number(size[0]), Number(size[1])] } : undefined
  return {
    setup: {
      ...setup,
      ...(label ? { label } : {}),
      mode,
      type,
      name: keepRest(setup.name, text(data.name)),
      streamURL: type === "STREAMING" ? text(data.url) : undefined,
      startTimeStamp: typeof ts.start === "number" ? ts.start : null,
      endTimeStamp: typeof ts.end === "number" ? ts.end : null,
      party,
    },
    config: {
      ...config,
      "text-1": keepRest(config["text-1"], text(data.details)),
      "text-2": keepRest(config["text-2"], text(data.state)),
      "text-3": keepRest(config["text-3"], text(assets.large_text)),
      "small-text": keepRest(config["small-text"], text(assets.small_text)),
      bigimg: keepRest(config.bigimg, text(assets.large_image)),
      smallimg: keepRest(config.smallimg, text(assets.small_image)),
      "button-1": keepRest(config["button-1"], buttons[0] && { name: buttons[0].label, url: buttons[0].url }),
      "button-2": keepRest(config["button-2"], buttons[1] && { name: buttons[1].label, url: buttons[1].url }),
    },
  }
}

type StatusLine = { text: string; emojiName?: string; emojiId?: string; emojiAnimated?: boolean; delaySeconds?: number }
const statusLines = (file: Json | null): StatusLine[] =>
  Array.isArray(file?.statuses)
    ? (file.statuses as StatusLine[])
    : Array.isArray(file?.texts)
      ? (file.texts as string[]).map((t) => ({ text: t }))
      : []
const lineToStatus = (line: StatusLine) => ({
  text: line.text,
  emoji_name: line.emojiName ?? null,
  emoji_id: line.emojiId ?? null,
  emoji_animated: Boolean(line.emojiAnimated),
  status: "online",
})
function statusToLine(data: Json, old?: StatusLine): StatusLine {
  const emojiId = typeof data.emoji_id === "string" && /^\d{17,20}$/.test(data.emoji_id) ? data.emoji_id : undefined
  const emojiName = text(data.emoji_name) ?? text(data.emoji)
  const { emojiName: _n, emojiId: _i, emojiAnimated: _a, ...rest } = old ?? { text: "" }
  return {
    ...rest,
    text: String(data.text ?? data.state ?? old?.text ?? "").trim(),
    ...(emojiName ? { emojiName } : {}),
    ...(emojiId ? { emojiId, emojiAnimated: Boolean(data.emoji_animated) } : {}),
  }
}

async function slotFiles(slot: MeilysSlot) {
  return call<SlotFiles>(`/api/config?slotId=${encodeURIComponent(slot.id)}`)
}
async function saveFile(slot: MeilysSlot, file: "config" | "status" | "voice", data: Json) {
  await call("/api/config", { method: "POST", body: { slotId: slot.id, file, data } })
}
async function toggle(slot: MeilysSlot, file: "config" | "status" | "voice", enabled: boolean) {
  await call("/api/config/toggle", { method: "POST", body: { slotId: slot.id, file, enabled } })
}

async function presence(slot: MeilysSlot, sub: string, configId: number | null, method: string, body: Json, query: URLSearchParams): Promise<unknown> {
  const { files, disabled } = await slotFiles(slot)
  const scenes = scenesOf(files.config)
  const lines = statusLines(files.status)
  const stamp = new Date().toISOString()
  const writeScenes = (next: Scene[]) => {
    if (!next.length) throw new ApiError("last_scene", "Rich Presence cần ít nhất 1 cấu hình. Hãy tắt RPC thay vì xoá cấu hình cuối.", 409)
    const { setup: _s, config: _c, ...rest } = files.config ?? {}
    return saveFile(slot, "config", { ...rest, configs: next })
  }
  const writeStatus = (next: StatusLine[], patch: Json = {}) => {
    if (!next.length) throw new ApiError("last_status", "Status cần ít nhất 1 dòng. Hãy tắt Status thay vì xoá dòng cuối.", 409)
    const { texts: _t, Texts: _T, DelaySeconds: _d, ...rest } = files.status ?? {}
    return saveFile(slot, "status", { mode: "ordered", delayMode: "global", emojiMode: "per-status", delaySeconds: 30, ...rest, ...patch, statuses: next })
  }
  const richItem = (scene: Scene, i: number) => ({
    id: i + 1,
    kind: "rich",
    name: text(scene.setup.label) ?? text(first(scene.setup.name)) ?? `Scene ${i + 1}`,
    data: sceneToRich(scene),
    created_at: stamp,
    updated_at: stamp,
  })
  const statusItem = (line: StatusLine, i: number) => ({ id: i + 1, kind: "status", name: line.text, data: lineToStatus(line), created_at: stamp, updated_at: stamp })

  if (sub === "config" && configId === null && method === "GET") {
    const kind = query.get("kind")
    return [...(kind !== "status" ? scenes.map(richItem) : []), ...(kind !== "rich" ? lines.map(statusItem) : [])]
  }
  if (sub === "config" && configId === null && method === "POST") {
    const data = (body.data ?? {}) as Json
    if (body.kind === "status") {
      const line = statusToLine(data)
      await writeStatus([...lines, line])
      return statusItem(line, lines.length)
    }
    const scene = richToScene(data, undefined, text(body.name))
    await writeScenes([...scenes, scene])
    return richItem(scene, scenes.length)
  }
  if (sub === "config" && configId !== null) {
    // Rich and status ids overlap; tell them apart by the payload shape, else by which list has the id.
    const data = (body.data ?? {}) as Json
    const isStatus = body.kind === "status" || "text" in data || "emoji_name" in data || (!scenes[configId - 1] && Boolean(lines[configId - 1]))
    const index = configId - 1
    if (isStatus) {
      if (!lines[index]) throw new ApiError("not_found", "Không tìm thấy dòng Status.", 404)
      if (method === "DELETE") {
        await writeStatus(lines.filter((_, i) => i !== index))
        return { ok: true }
      }
      const next = [...lines]
      next[index] = statusToLine({ ...lineToStatus(lines[index]), ...data }, lines[index])
      await writeStatus(next)
      return statusItem(next[index], index)
    }
    if (!scenes[index]) throw new ApiError("not_found", "Không tìm thấy cấu hình RPC.", 404)
    if (method === "DELETE") {
      await writeScenes(scenes.filter((_, i) => i !== index))
      return { ok: true }
    }
    const next = [...scenes]
    next[index] = richToScene(body.data ? data : sceneToRich(scenes[index]), scenes[index], text(body.name))
    await writeScenes(next)
    return richItem(next[index], index)
  }
  if (sub === "setting") {
    if (method === "PATCH") {
      if (typeof body.presence_reload_seconds === "number" && scenes.length) {
        await writeScenes(scenes.map((scene) => ({ ...scene, setup: { ...scene.setup, delay: body.presence_reload_seconds } })))
      }
      const statusPatch: Json = {}
      if (typeof body.status_reload_seconds === "number") Object.assign(statusPatch, { delaySeconds: body.status_reload_seconds, delayMode: "global" })
      if (typeof body.status_mode === "string" && body.status_mode !== "off") statusPatch.mode = body.status_mode === "random" ? "random" : "ordered"
      if (Object.keys(statusPatch).length && lines.length) await writeStatus(lines, statusPatch)
      if (typeof body.presence_mode === "string") await toggle(slot, "config", body.presence_mode !== "off")
      if (typeof body.status_mode === "string") await toggle(slot, "status", body.status_mode !== "off")
      return presence(slot, "setting", null, "GET", {}, query)
    }
    return {
      presence_mode: disabled.config || !scenes.length ? "off" : "loop",
      presence_reload_seconds: snapReload(scenes[0]?.setup.delay),
      presence_static_id: null,
      presence_schedule: [],
      status_mode: disabled.status || !lines.length ? "off" : files.status?.mode === "random" ? "random" : "loop",
      status_reload_seconds: snapReload(files.status?.delaySeconds),
      status_static_id: null,
      status_schedule: [],
      online_as_vr: false,
    }
  }
  if (sub === "rotate-status") {
    const items = Array.isArray(body.items) ? (body.items as Json[]) : []
    const next = items
      .map((item) => ({ ...statusToLine(item), delaySeconds: Math.max(60, Math.round(Number(item.minutes) || 1) * 60) }))
      .filter((line) => line.text)
    if (body.rotate && !next.length) throw new ApiError("empty_status", "Thêm ít nhất 1 dòng Custom Status trước khi bật.", 400)
    if (next.length) await writeStatus(next, { delayMode: "per-status" })
    await toggle(slot, "status", Boolean(body.rotate))
    return { ok: true }
  }
  throw notSupported(`${method} presence/${sub}`)
}

// ---- Voice: the slot's voice.json { Guild, Channel, RefreshMs, SelfMute, SelfDeaf, Camera, Stream }
// plus its on/off switch. Meilys has no live member list, so snapshots report the saved target.
const VOICE_CONNECT = 1 << 2, VOICE_MUTE = 1 << 5, VOICE_DEAFEN = 1 << 6, VOICE_CAMERA = 1 << 7, VOICE_LIVE = 1 << 8
type Directory = { guilds: { id: string; name: string; icon: string | null; channels: { id: string; name: string; type: number }[] }[] }

const directory = (slot: MeilysSlot, guildId = "") =>
  call<Directory>(`/api/discord/channels?mode=voice&slotId=${encodeURIComponent(slot.id)}${guildId ? `&guildId=${encodeURIComponent(guildId)}` : ""}`)

async function voice(slot: MeilysSlot, sub: string, method: string, body: Json, query: URLSearchParams): Promise<unknown> {
  const all = await call<SlotFiles & { files: { voice: Json | null }; disabled: { voice: boolean } }>(`/api/config?slotId=${encodeURIComponent(slot.id)}`)
  const cfg = all.files.voice
  const connected = Boolean(cfg && !all.disabled.voice && cfg.Guild && cfg.Channel)
  const snapshot = (guildId: string | null) => {
    const here = connected && (!guildId || cfg!.Guild === guildId)
    const flags = (here ? VOICE_CONNECT : 0) | (cfg?.SelfMute !== false ? VOICE_MUTE : 0) | (cfg?.SelfDeaf ? VOICE_DEAFEN : 0) | (cfg?.Camera ? VOICE_CAMERA : 0) | (cfg?.Stream ? VOICE_LIVE : 0)
    return { guild_id: here ? String(cfg!.Guild) : guildId, channel_id: here ? String(cfg!.Channel) : null, channel_name: null, connected_at: null, flags, members: [] }
  }
  if (sub === "guilds") {
    const { guilds } = await directory(slot)
    return guilds.map((g) => ({ id: g.id, name: g.name, icon_url: g.icon, in_voice: connected && cfg!.Guild === g.id }))
  }
  if (sub === "channels") {
    const guildId = query.get("guild_id") ?? ""
    const { guilds } = await directory(slot, guildId)
    return (guilds.find((g) => g.id === guildId)?.channels ?? []).map((c) => ({ id: c.id, name: c.name }))
  }
  if (sub === "snapshot") return snapshot(query.get("guild_id"))
  if (sub === "state" && method === "POST") {
    const flags = Number(body.flags) || 0
    if (!body.channel_id) {
      await toggle(slot, "voice", false)
      return { ...snapshot(null), guild_id: String(body.guild_id ?? ""), channel_id: null, flags: flags & ~VOICE_CONNECT }
    }
    await saveFile(slot, "voice", {
      RefreshMs: 60000,
      ...cfg,
      Guild: String(body.guild_id),
      Channel: String(body.channel_id),
      SelfMute: (flags & VOICE_MUTE) !== 0,
      SelfDeaf: (flags & VOICE_DEAFEN) !== 0,
      Camera: (flags & VOICE_CAMERA) !== 0,
      Stream: (flags & VOICE_LIVE) !== 0,
    })
    await toggle(slot, "voice", true)
    return { guild_id: String(body.guild_id), channel_id: String(body.channel_id), channel_name: null, connected_at: new Date().toISOString(), flags: flags | VOICE_CONNECT, members: [] }
  }
  throw notSupported(`${method} voice/${sub}`)
}

// ---- Quest: Meilys runs every available quest of the chosen type in one pass, on demand or
// once a day on a schedule. It cannot start or stop a single quest.
type QuestState = {
  enabled: boolean
  running: boolean
  configured: boolean
  type: string
  days: number
  free: boolean
  summary: { quests: { name: string; task: string; image: string; orbs: number; expiresAt: string; percent: number; state: string }[] } | null
}

async function quest(slot: MeilysSlot, sub: string, method: string, body: Json): Promise<unknown> {
  const q = (path: string, payload?: Json) =>
    payload
      ? call<QuestState>(path, { method: "POST", body: { slotId: slot.id, ...payload } })
      : call<QuestState>(`${path}?slotId=${encodeURIComponent(slot.id)}`)
  const settingsOf = (state: QuestState) => ({ autocheck_enabled: state.enabled, concurrency: 1, max_concurrency: 1, paid: !state.free })
  if (sub === "list") {
    const state = await q("/api/quest")
    const quests = (state.summary?.quests ?? []).map((item) => ({
      id: item.name,
      name: item.name,
      task_type: item.task,
      hero_url: item.image || null,
      tile_url: item.image || null,
      expires_at: item.expiresAt || null,
      orb_quantity: item.orbs || null,
      seconds_needed: 100,
      seconds_done: Math.round(item.percent || 0),
      enrolled: true,
      completed: item.state === "completed",
      claimed: false,
      expired: false,
      supported: item.state !== "error",
      active: state.running && item.state === "working",
    }))
    return { quests, active: quests.filter((item) => item.active).map((item) => item.id) }
  }
  if (sub === "start") {
    await q("/api/quest/run", { type: "BOTH" })
    return { id: String(body.quest_id ?? ""), name: String(body.quest_id ?? ""), seconds_needed: 100, seconds_done: 0, enrolled: true, completed: false, claimed: false, expired: false, supported: true, active: true }
  }
  if (sub === "stop") throw new ApiError("not_supported", "Meilys chạy tất cả quest trong một lượt, không dừng riêng từng quest được.", 501)
  if (sub === "setting") {
    if (method === "PATCH" && typeof body.autocheck_enabled === "boolean") {
      const current = await q("/api/quest")
      const next = body.autocheck_enabled
        ? await q("/api/quest/enable", { days: current.configured ? current.days : 0, type: current.type || "BOTH" })
        : await q("/api/quest/disable", {})
      return settingsOf({ ...current, ...next })
    }
    return settingsOf(await q("/api/quest"))
  }
  throw notSupported(`${method} quest/${sub}`)
}

// ---- Gift links (wallet purchases, and free event links made by admins).
async function gifts(path: string, method: string, body: Json): Promise<unknown> {
  if (path === "/gifts") return (await call<{ gifts: unknown[] }>("/api/gifts")).gifts
  if (path === "/gifts/buy") {
    const planId = BUYABLE[String(body.plan)]
    if (!planId) throw new ApiError("invalid_plan", "Gói này không bán dưới dạng Gift.", 400)
    return call("/api/gifts/buy", { method: "POST", body: { planId, requestId: String(body.request_id ?? crypto.randomUUID()) } })
  }
  if (path === "/admin/gifts" && method === "GET") return (await call<{ gifts: unknown[] }>("/api/admin/gifts")).gifts
  if (path === "/admin/gifts" && method === "POST") {
    const planId = BUYABLE[String(body.plan)]
    if (!planId) throw new ApiError("invalid_plan", "Chọn Luna, Terra hoặc Sol.", 400)
    return (await call<{ gifts: unknown[] }>("/api/admin/gifts", { method: "POST", body: { planId, durationDays: Number(body.days) } })).gifts
  }
  if (path === "/admin/gifts/revoke") return (await call<{ gifts: unknown[] }>("/api/admin/gifts/revoke", { method: "POST", body: { id: body.id } })).gifts
  throw notSupported(`${method} ${path}`)
}

// ---- Admin: Meilys keeps users in /api/admin/billing keyed by Discord id. The UI's numeric user
// id is the row position in that list; plan changes go through the same admin endpoint.
type AdminUser = {
  id: string
  username: string
  balance: number
  slotLimit: number
  disabled: boolean
  isAdmin: boolean
  plan: { id: string; expiresAt: number; startsAt?: number } | null
  slots: (MeilysSlot & { index: number; bound: boolean; tokenUserId: string | null; tokenUsername: string | null })[]
}
type AdminBilling = {
  users: AdminUser[]
  payments: { id: string; userId: string; provider: string; orderCode: number; invoice: string; amount: number; status: string; createdAt: number | null; expiresAt: number }[]
}
const ADMIN_PLAN_IDS: Record<string, string> = { free: "free", basic: "pluna", plus: "pterra", scale: "psol", galaxy: "pgalaxy" }
const PAGE_SIZE = 20

const adminBilling = () => call<AdminBilling>("/api/admin/billing")
async function adminUserAt(id: number) {
  const { users } = await adminBilling()
  const user = users[id - 1]
  if (!user) throw new ApiError("not_found", "Không tìm thấy người dùng.", 404)
  return user
}
async function setUserPlan(discordId: string, plan: string, days: number | null) {
  const planId = ADMIN_PLAN_IDS[plan]
  if (!planId) throw new ApiError("invalid_plan", "Gói này không có trên Meilys.", 400)
  const body: Json = { userId: discordId, planId }
  // No day count means "permanent"; Meilys caps plan expiry at its free-plan horizon.
  if (planId !== "free") body.planExpiresAt = days === null ? Date.UTC(2099, 0, 1) : Date.now() + days * 86_400_000
  await call("/api/admin/billing", { method: "POST", body })
}

async function admin(path: string, method: string, body: Json, query: URLSearchParams): Promise<unknown> {
  if (path === "/admin/check") return { is_admin: (await call<MeilysMe>("/api/me")).admin }
  if (path === "/admin/users/registrations") {
    const { users } = await adminBilling()
    const now = Date.now()
    const active = (u: AdminUser) => Boolean(u.plan && u.plan.expiresAt > now)
    const rows = users.map((u, i) => ({
      id: i + 1,
      discord_id: u.id,
      username: u.username,
      email: "",
      token_count: u.slots.filter((slot) => slot.bound).length,
      running_count: u.slots.filter((slot) => slot.bound && slot.active && slot.tokenState === "active").length,
      created_at: iso(u.plan?.startsAt) ?? new Date(0).toISOString(),
      plan: active(u) ? PLAN_MAP[u.plan!.id] ?? "free" : "free",
      plan_expires_at: active(u) ? iso(u.plan!.expiresAt) : null,
    }))
    const search = (query.get("search") ?? "").toLowerCase()
    const filtered = search ? rows.filter((r) => r.username.toLowerCase().includes(search) || r.discord_id.includes(search)) : rows
    const page = Math.max(1, Number(query.get("page")) || 1)
    const count = (plan: string) => rows.filter((r) => r.plan === plan).length
    return {
      registrations: [],
      total_users: rows.length,
      premium_users: rows.filter((r) => r.plan !== "free").length,
      lite_users: count("basic"),
      plus_users: count("plus"),
      scale_users: count("scale"),
      total_tokens: rows.reduce((n, r) => n + r.token_count, 0),
      total_running: rows.reduce((n, r) => n + r.running_count, 0),
      users: filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
      filtered_count: filtered.length,
      page,
      total_pages: Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)),
    }
  }
  const userMatch = path.match(/^\/admin\/users\/(\d+)\/(plan|accounts)$/)
  if (userMatch) {
    const user = await adminUserAt(Number(userMatch[1]))
    if (userMatch[2] === "plan") {
      await setUserPlan(user.id, String(body.plan), typeof body.days === "number" ? body.days : null)
      return { ok: true }
    }
    return user.slots.filter((slot) => slot.bound).map((slot) => ({
      id: slot.index + 1,
      discord_id: slot.tokenUserId ?? "",
      username: slot.tokenUsername ?? "",
      global_name: slot.tokenUsername,
      avatar: null,
      platform: "desktop",
      running: slot.active && slot.tokenState === "active",
      auto_start_enabled: true,
      started_at: null,
      invalid_token: slot.tokenState === "invalid",
      last_error: slot.active ? null : "Slot đã hết hạn.",
      created_at: iso(slot.startsAt) ?? new Date(0).toISOString(),
    }))
  }
  if (path === "/admin/grant-plan") {
    const discordId = String(body.discord_id ?? "").trim()
    const { users } = await adminBilling()
    if (!users.some((u) => u.id === discordId)) throw new ApiError("not_found", "Discord ID này chưa từng đăng nhập Meilys.", 404)
    const days = typeof body.days === "number" ? body.days : null
    await setUserPlan(discordId, String(body.plan), days)
    return { ok: true, discord_id: discordId, plan: String(body.plan), expires_at: days === null ? null : new Date(Date.now() + days * 86_400_000).toISOString(), extra_slots: 0 }
  }
  if (path === "/admin/orders") {
    const { payments } = await adminBilling()
    return [...payments].reverse().map((item) => ({
      id: item.orderCode,
      code: item.invoice,
      plan: item.provider === "card2k" ? "Thẻ cào" : item.invoice.startsWith("PLAN") ? "Mua gói" : "Nạp ví",
      months: 1,
      amount_vnd: item.amount,
      status: item.status === "paid" ? "paid" : item.status === "pending" && item.expiresAt > Date.now() ? "pending" : item.status === "failed" ? "aborted" : "expired",
      created_at: iso(item.createdAt) ?? new Date(item.expiresAt).toISOString(),
      expires_at: new Date(item.expiresAt).toISOString(),
    }))
  }
  if (/^\/admin\/orders\/\d+\/(confirm|abort)$/.test(path)) {
    throw new ApiError("not_supported", "Meilys tự đối soát giao dịch qua SePay, không duyệt tay ở đây.", 501)
  }
  throw notSupported(`${method} ${path}`)
}

export async function meilysApiFetch<T>(rawPath: string, opts: Opts = {}): Promise<T> {
  const method = (opts.method ?? "GET").toUpperCase()
  const [path] = rawPath.split("?")
  const body = (opts.body ?? {}) as Json
  const result = await route(path, method, body, rawPath)
  return result as T
}

async function route(path: string, method: string, body: Json, rawPath: string): Promise<unknown> {
  // ---- Auth: Meilys uses a server-side Discord OAuth flow and an HttpOnly session cookie.
  if (path === "/auth/refresh") return { access_token: "cookie-session", user: await me() }
  if (path === "/auth/me") return me()
  if (path === "/auth/discord/start") return { authorize_url: "/auth/discord?next=%2Fdashboard" }
  if (path === "/auth/logout") { await call("/auth/logout", { method: "POST" }); return { ok: true } }
  if (path === "/auth/discord/profile" || path === "/auth/discord-profile") {
    const user = await me()
    return { id: user.discord_id, username: user.username, global_name: user.username, avatar: null, banner: null, accent_color: null, locale: "vi", email: null }
  }

  // ---- Captcha / proof-of-work gates in front of login and checkout: Meilys has none.
  if (path === "/security/challenge") return { challenge: "meilys", difficulty: 1 }
  if (path === "/challenge/submit") return { challenge_token: "none", expires_at: new Date(Date.now() + 60_000).toISOString() }

  // ---- Payments
  if (path === "/payment/order" && method === "POST") return createOrder(body)
  if (path === "/payment/order/current") return currentOrder()
  const order = path.match(/^\/payment\/order\/(\d+)(\/abort)?$/)
  if (order) {
    const { payments } = await planPayments()
    const payment = payments.find((item) => item.createdAt === Number(order[1]))
    if (!payment) throw new ApiError("not_found", "Không tìm thấy giao dịch.", 404)
    if (!order[2]) return toOrder(payment)
    await call("/api/billing/payment/cancel", { method: "POST", body: { ownerId: await currentOwnerId(), id: payment.id } })
    return { id: payment.createdAt, status: "aborted" }
  }
  if (path === "/payment/redeem") throw new ApiError("not_supported", "Meilys dùng Link Gift thay cho License Key.", 501)

  if (path.startsWith("/gifts") || path.startsWith("/admin/gifts")) return gifts(path, method, body)
  if (path.startsWith("/admin/")) return admin(path, method, body, new URLSearchParams(rawPath.split("?")[1] ?? ""))

  // ---- Wallet
  if (path === "/wallet") return wallet()
  if (path === "/wallet/deposit") {
    const created = await call<{ payment: MeilysPayment }>("/api/billing/deposit", {
      method: "POST",
      body: { ownerId: await currentOwnerId(), amount: body.amount },
    })
    return toDeposit({ ...created.payment, type: "topup" })
  }
  if (path === "/wallet/card/fees") return (await call<{ fees: unknown[] }>("/api/billing/card2k/fees")).fees
  if (path === "/wallet/card") {
    const result = await call<{ payment: { status: string; invoice: string; amount: number; providerMessage?: string } }>("/api/billing/card2k", {
      method: "POST",
      body: { ownerId: await currentOwnerId(), telco: body.telco, amount: body.amount, serial: body.serial, code: body.code },
    })
    return { status: result.payment.status, invoice: result.payment.invoice, amount: result.payment.amount, message: result.payment.providerMessage ?? null }
  }
  if (path === "/wallet/buy") return buyWithBalance(body)

  // ---- System / settings: no server state behind these in Meilys.
  if (path === "/system/status") return { online: true, maintenance: false }
  if (path.startsWith("/system/notify") || path.startsWith("/notify")) return { items: [], notifications: [] }
  if (path === "/metrics" || path.startsWith("/metrics/")) return { ok: true }
  if (path === "/settings") return method === "PATCH" ? body : {}

  // ---- Accounts = Meilys token slots.
  if (path === "/account" && method === "GET") {
    const billing = await loadSlots()
    return billing.slots.map((slot, index) => ({ slot, index })).filter(({ slot }) => slot.tokenState !== "none").map(({ slot, index }) => toAccount(slot, index))
  }
  if (path === "/account" && method === "POST") {
    if (body.mode === "edit") throw new ApiError("not_supported", "Muốn đổi token: gỡ tài khoản rồi gắn lại token mới.", 409)
    const billing = await loadSlots()
    const index = billing.slots.findIndex((slot) => slot.tokenState === "none" && slot.active)
    if (index < 0) throw new ApiError("no_slot", "Không còn slot trống. Mua thêm gói hoặc gỡ một tài khoản.", 409)
    const updated = await call<MeilysBilling>("/api/billing/bind", {
      method: "POST",
      body: { ownerId: billing.ownerId, slotId: billing.slots[index].id, token: body.token },
    })
    slotCache = updated.slots
    return toAccount(updated.slots[index], index)
  }
  if (path.startsWith("/account/register/")) {
    throw new ApiError("not_supported", "Meilys không dùng bookmarklet. Hãy dán token vào ô Thêm tài khoản.", 501)
  }

  const presenceMatch = path.match(/^\/account\/(\d+)\/presence\/([a-z-]+)(?:\/(\d+))?$/)
  if (presenceMatch) {
    const slot = await slotFor(Number(presenceMatch[1]))
    if (presenceMatch[2] === "spotify") throw notSupported(path)
    return presence(slot, presenceMatch[2], presenceMatch[3] ? Number(presenceMatch[3]) : null, method, body, new URLSearchParams(rawPath.split("?")[1] ?? ""))
  }

  const voiceMatch = path.match(/^\/voice\/(\d+)\/([a-z]+)$/)
  if (voiceMatch) return voice(await slotFor(Number(voiceMatch[1])), voiceMatch[2], method, body, new URLSearchParams(rawPath.split("?")[1] ?? ""))
  const questMatch = path.match(/^\/quest\/(\d+)\/([a-z]+)$/)
  if (questMatch) return quest(await slotFor(Number(questMatch[1])), questMatch[2], method, body)

  const account = path.match(/^\/account\/(\d+)(?:\/([a-z]+))?$/)
  if (account) {
    const id = Number(account[1]), action = account[2]
    if (!action && method === "DELETE") {
      const slot = await slotFor(id)
      await call("/api/billing/unbind", { method: "POST", body: { ownerId: await currentOwnerId(), slotId: slot.id } })
      await loadSlots()
      return { ok: true }
    }
    if (!action && method === "GET") return toAccount(await slotFor(id), id - 1)
    if (action === "state") return accountState(id)
    if (action === "stats") return { server_count: 0, premium_type: null, updated_at: new Date().toISOString() }
    if (action === "log" || action === "activity") return []
    if (action === "power") {
      // Power maps onto the slot's Rich Presence switch, the feature a running "account" shows.
      const slot = await slotFor(id)
      const start = body.action !== "stop"
      await call("/api/config/toggle", { method: "POST", body: { slotId: slot.id, file: "config", enabled: start } })
      return { account_id: id, action: body.action, status: "ok" }
    }
  }

  throw notSupported(`${method} ${rawPath}`)
}
