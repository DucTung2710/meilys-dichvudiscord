import { toast } from "sonner"
import i18n from "@/lib/i18n"
import { serverEpochSec, getClientAddress, traceReady, visitorCountry, clockOffsetSec } from "@/lib/clock"
import { meilysApiFetch } from "@/lib/api/meilysBackend"

const BASE_URL = __API_BASE_URL__
const CLIENT_TOKENS = __CLIENT_TOKENS__
const REQUEST_TTL_SEC = (() => {
  const raw = Number(__REQUEST_TTL_SEC__)
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 5
})()

const SIGNATURE_LEN = 64
const MAX_SIGNATURE_ATTEMPTS = 5

// Normalise a Discord user token pasted from the clipboard: drop surrounding
// whitespace and the quotes people copy along from JSON/console dumps. The
// backend `parse_token` splits on '.' and a leading/trailing quote would make
// an otherwise-valid token fail as "malformed".
export function cleanToken(raw: string): string {
  return raw.trim().replace(/^["'`]+|["'`]+$/g, "").trim()
}

// Build the `X-Request-Signature` header value: a 64-hex string (looks like a
// SHA-256 digest) with each shared token overwritten in at a random, non-
// overlapping position. The signature is throwaway per request; verification
// on the backend is a substring check, not a cryptographic HMAC — the digest
// shape is camouflage against casual reverse engineering, nothing more.
export function buildRequestSignature(): string {
  const totalTokenLen = CLIENT_TOKENS.reduce((s, t) => s + t.length, 0)
  if (totalTokenLen > SIGNATURE_LEN) {
    throw new Error("client tokens exceed signature length")
  }

  for (let attempt = 0; attempt < MAX_SIGNATURE_ATTEMPTS; attempt++) {
    const bytes = new Uint8Array(SIGNATURE_LEN / 2)
    crypto.getRandomValues(bytes)
    let hex = ""
    for (const b of bytes) hex += b.toString(16).padStart(2, "0")

    // If a token accidentally sits inside the random hex, the injected copy
    // would be indistinguishable from the natural one — reroll to keep the
    // scheme unambiguous.
    if (CLIENT_TOKENS.some((t) => hex.includes(t))) continue

    const chars = hex.split("")
    const claimed: Array<[number, number]> = []
    let placedAll = true
    for (const token of CLIENT_TOKENS) {
      const candidates: number[] = []
      for (let p = 0; p <= SIGNATURE_LEN - token.length; p++) {
        const end = p + token.length
        if (!claimed.some(([s, e]) => p < e && s < end)) candidates.push(p)
      }
      if (candidates.length === 0) {
        placedAll = false
        break
      }
      const p = candidates[Math.floor(Math.random() * candidates.length)]
      claimed.push([p, p + token.length])
      for (let i = 0; i < token.length; i++) chars[p + i] = token[i]
    }
    if (!placedAll) continue

    return chars.join("")
  }
  throw new Error("failed to build request signature")
}

export const CF_REJECT_EVENT = "cf:rejected"
export const API_CHALLENGE_EVENT = "app:api-challenge"
export const CLEARANCE_STORAGE_KEY = "meilys.cf.clearance.v2"
const CLEARANCE_MAX_AGE_MS = 1000 * 60 * 60 * 4

export type StoredClearance = {
  rayId: string
  verifiedAt: number
  expiresAt?: string
  clearance?: string
  challengeToken: string
}

export function readStoredClearance(): StoredClearance | null {
  if (typeof window === "undefined") return null
  try {
    const raw = window.sessionStorage.getItem(CLEARANCE_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<StoredClearance>
    if (!parsed || typeof parsed.verifiedAt !== "number") return null
    if (parsed.expiresAt) {
      const expMs = Date.parse(parsed.expiresAt)
      if (Number.isFinite(expMs) && Date.now() >= expMs) return null
    }
    if (Date.now() - parsed.verifiedAt > CLEARANCE_MAX_AGE_MS) return null
    const clearance = typeof parsed.clearance === "string" && parsed.clearance ? parsed.clearance : undefined
    const challengeToken =
      typeof parsed.challengeToken === "string" && parsed.challengeToken
        ? parsed.challengeToken
        : clearance ?? ""
    if (!challengeToken && !clearance) return null
    return {
      rayId: typeof parsed.rayId === "string" ? parsed.rayId : "",
      verifiedAt: parsed.verifiedAt,
      expiresAt: typeof parsed.expiresAt === "string" ? parsed.expiresAt : undefined,
      clearance,
      challengeToken,
    }
  } catch {
    return null
  }
}

export function writeStoredClearance(entry: StoredClearance): void {
  if (typeof window === "undefined") return
  try {
    window.sessionStorage.setItem(CLEARANCE_STORAGE_KEY, JSON.stringify(entry))
  } catch {
    // ignore storage errors
  }
}

export function clearStoredClearance(): void {
  if (typeof window === "undefined") return
  try {
    window.sessionStorage.removeItem(CLEARANCE_STORAGE_KEY)
  } catch {
    // ignore storage errors
  }
}

/** Sonner-friendly one-shot: fire an error toast with a nice title + detail
 *  description for any thrown value. Handles ApiError / CfRejectedError /
 *  raw errors / non-Error throws. Pass a `fallbackTitle` when the message
 *  from the error is too technical for a headline (e.g. an i18n string). */
export function apiErrorToast(e: unknown, fallbackTitle?: string) {
  if (e instanceof ApiError) {
    toast.error(fallbackTitle ?? e.message, {
      description: e.detail(),
    })
    return
  }
  if (e instanceof CfRejectedError) {
    toast.error(fallbackTitle ?? `Blocked: ${e.reason}`, {
      description: e.detail(),
    })
    return
  }
  if (e instanceof AuthExpiredError) {
    // Auth expiry is handled globally by the AuthProvider — don't double-toast.
    return
  }
  if (e instanceof TabHiddenError) {
    // Request was intentionally dropped because the tab is backgrounded — silent.
    return
  }
  const msg = e instanceof Error ? e.message : String(e)
  toast.error(fallbackTitle ?? msg, {
    description: fallbackTitle ? msg : undefined,
  })
}

// Show at most one rate-limit toast every 3s so a burst of blocked requests
// doesn't flood the notification stack.
let lastRateLimitToastAt = 0
function notifyRateLimited(retryAfterSecs: number | null) {
  const now = Date.now()
  if (now - lastRateLimitToastAt < 3000) return
  lastRateLimitToastAt = now
  const secs = retryAfterSecs && retryAfterSecs > 0 ? retryAfterSecs : 1
  toast.error(i18n.t("common.rateLimited", { seconds: secs }) as string)
}

export class ApiError extends Error {
  code: string
  status: number
  contentType?: string
  bodyText?: string
  /** Full request URL (BASE_URL + path). */
  url?: string
  /** Request path passed to apiFetch, without BASE_URL. */
  path?: string
  method?: string
  /** cf-ray header (or the synthesized fallback) from the response. */
  ray?: string
  /** Retry-after seconds — populated when the error was rate-limited. */
  retryAfter?: number
  /** Verbatim payload.error object from the server envelope, if parsed. */
  serverError?: { code: string; message: string; retry_after?: number }
  constructor(
    code: string,
    message: string,
    status: number,
    contentType?: string,
    bodyText?: string
  ) {
    super(message)
    this.code = code
    this.status = status
    this.contentType = contentType
    this.bodyText = bodyText
  }

  /** Human-readable multi-line summary — safe to log or drop into a toast body
   *  for user-side bug reports. Skips fields that weren't populated. */
  detail(): string {
    const lines: string[] = []
    if (this.method || this.path) lines.push(`${this.method ?? "?"} ${this.path ?? "?"}`)
    lines.push(`status: ${this.status}`)
    lines.push(`code:   ${this.code}`)
    lines.push(`msg:    ${this.message}`)
    if (this.ray) lines.push(`ray:    ${this.ray}`)
    if (this.retryAfter !== undefined) lines.push(`retry:  ${this.retryAfter}s`)
    if (this.contentType) lines.push(`ctype:  ${this.contentType}`)
    if (this.bodyText) lines.push(`body:   ${this.bodyText}`)
    return lines.join("\n")
  }
}

export class AuthExpiredError extends Error {
  constructor() {
    super("auth_expired")
  }
}

/** Single toggle for the "pause requests while the tab is backgrounded" feature.
 *  Currently OFF — flip to `true` to enable both the request-drop gate below AND
 *  the sleeping (zzz) avatar indicator, which key off this same flag. */
export const PAUSE_REQUESTS_WHEN_HIDDEN = false

/** Thrown when a request is attempted while the tab is hidden/unfocused. We do
 *  NOT queue — the request is dropped and the caller decides whether to retry
 *  when the tab regains focus. */
export class TabHiddenError extends Error {
  constructor() {
    super("tab_hidden")
  }
}

/** True when the feature is enabled AND the document is currently backgrounded.
 *  Guarded for non-browser contexts (tests). */
function isTabHidden(): boolean {
  return (
    PAUSE_REQUESTS_WHEN_HIDDEN &&
    typeof document !== "undefined" &&
    document.hidden
  )
}

// Cloudflare's real Ray IDs are 16 hex chars + `-<colo>` (e.g.
// `a1babab08c0eb6a6-SIN`) and grow monotonically over time. When we can't
// read a real one (cross-origin fetch blocked before headers, redirect
// missing `ray_id=` param, …) we synthesise one that looks the part: top 4
// bits pinned to `0xA` to match the current-era prefix, next 44 bits are the
// millisecond timestamp so IDs sort by wall-clock, low 16 bits are random.
// The `-SIN` suffix is a stand-in for the Singapore colo and stays fixed.
function generateFallbackRayId(): string {
  const rand = new Uint8Array(2)
  crypto.getRandomValues(rand)
  const randVal = (BigInt(rand[0]) << 8n) | BigInt(rand[1])
  const ts = BigInt(Date.now()) & 0xfffffffffffn
  const val = (0xan << 60n) | (ts << 16n) | randVal
  return `${val.toString(16).padStart(16, "0")}-SIN`
}

export class CfRejectedError extends Error {
  reason: string
  ray: string
  url?: string
  path?: string
  method?: string
  /** HTTP status when available (e.g. 403 on the invalid_request branch).
   *  Left undefined for pre-response failures like the network-layer WAF drop. */
  status?: number
  /** Underlying browser error message for pre-response failures — the raw
   *  `TypeError.message` ("Failed to fetch" / "NetworkError…"), which varies
   *  by browser and sometimes hints at the actual cause (CORS, DNS, blocked). */
  cause?: string
  constructor(reason: string, ray: string) {
    super(`rejected:${reason}`)
    this.reason = reason.toUpperCase()
    this.ray = ray
  }

  detail(): string {
    const lines: string[] = []
    if (this.method || this.path) lines.push(`${this.method ?? "?"} ${this.path ?? "?"}`)
    lines.push(`reason: ${this.reason}`)
    lines.push(`ray:    ${this.ray}`)
    if (this.status !== undefined) lines.push(`status: ${this.status}`)
    if (this.cause) lines.push(`cause:  ${this.cause}`)
    return lines.join("\n")
  }
}

type CfRejectDetail = {
  reason: string
  ray: string
  path?: string
  method?: string
  status?: number
  cause?: string
}

function notifyCfRejected(
  reason: string,
  ray: string,
  extra?: Omit<CfRejectDetail, "reason" | "ray">,
) {
  if (typeof window === "undefined") return
  window.dispatchEvent(
    new CustomEvent<CfRejectDetail>(CF_REJECT_EVENT, {
      detail: { reason: reason.toUpperCase(), ray, ...extra },
    })
  )
}

type Envelope<T> =
  | { success: true; data: T }
  | { success: false; error: { code: string; message: string; retry_after?: number } }

type Options = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"
  body?: unknown
  accessToken?: string | null
  /** Token minted by `/challenge/submit`. Sent as `X-Challenge-Token` — the
   *  server-side `ChallengeGuard` extractor consumes it. */
  challengeToken?: string | null
  /** Bypass JSON serialization. When set, the request body is `rawBody`
   *  verbatim and no `Content-Type` header is added — the browser sets it
   *  (used for FormData / multipart uploads). All other auth + signature
   *  headers still attach. Mutually exclusive with `body`. */
  rawBody?: BodyInit
}

let accessTokenRef: { current: string | null } = { current: null }
let onAuthExpired: (() => void) | null = null
let refreshing: Promise<string | null> | null = null

export function bindAuth(
  ref: { current: string | null },
  expiredHandler: () => void
) {
  accessTokenRef = ref
  onAuthExpired = expiredHandler
}

export function randomHex(length: number): string {
  const bytes = crypto.getRandomValues(new Uint8Array(Math.ceil(length / 2)))
  return Array.from(bytes, b => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, length)
}

export const WINDOW_KEYS = [
  "2fa8d3c",
  "91be4af",
  "c7d12e9",
  "45af3bc",
  "e91c2d0",
  "8ab7c1f",
  "13de9a4",
  "f2b6e18",
  "6c91da3",
  "b4e8f72",
  "0ad93cf",
] as const

export function shuffle<T>(arr: readonly T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function randomKey(used: Set<string>): string {
  let key: string
  do {
    key = randomHex(7)
  } while (used.has(key))
  used.add(key)
  return key
}

// WebSocket auth query builder. The browser `WebSocket` API can't set headers,
// so the edge (Cloudflare) validation for WS rides on the URL query string
// instead: `?sig=<64-hex>&prop=<base64>`. `sig` is the same throwaway signature
// the REST `X-Request-Signature` carries; `prop` is base64 of the properties
// JSON but — unlike the REST `X-Super-Priorities` header — carries NO
// "Properties|" prefix. Every WS connection must append this query.
export function buildWsPropsJson(): string {
  const now = serverEpochSec()
  const keys = shuffle(WINDOW_KEYS)
  const used = new Set<string>(["address"])

  const entries: [string, string][] = [
    ["ab47f24", getClientAddress()],
    // ── editable decoys — bớt/thêm tự do cho nhẹ (không ảnh hưởng time-window) ──
    [randomKey(used), randomHex(36)],
    [randomKey(used), String(Math.random())],
    [randomKey(used), String(Date.now())],
    [randomKey(used), typeof window !== "undefined" ? window.location.href : "null"],
    [randomKey(used), crypto.randomUUID().replace(/-/g, "").slice(0, 16)],
    // ── end editable decoys ──
  ]

  // Time-window keys — GIỮ NGUYÊN cơ chế timestamp (edge validates freshness).
  for (let i = 0; i < keys.length; i++) {
    entries.push([keys[i], String(now - REQUEST_TTL_SEC + i)])
  }

  return JSON.stringify(Object.fromEntries(shuffle(entries)))
}

export async function buildWsAuthQuery(): Promise<string> {
  await traceReady
  const sig = buildRequestSignature()
  const prop = btoa(buildWsPropsJson()).replace(/=+$/, "")
  return `sig=${sig}&prop=${encodeURIComponent(prop)}`
}

async function rawFetch<T>(path: string, opts: Options): Promise<T> {
  // Drop every request while the tab is backgrounded — no send, no queue. The
  // check is here (not in apiFetch) so it also gates the internal refresh call.
  if (isTabHidden()) {
    throw new TabHiddenError()
  }

  await traceReady

  const method = opts.method ?? "GET"
  const url = `${BASE_URL}${path}`

  const now = serverEpochSec()
  const keys = shuffle(WINDOW_KEYS)

  const used = new Set<string>(["address"])

  const entries: [string, string][] = [
    ["ab47f24", getClientAddress()],
    // [randomKey(used), randomHex(8)],
    [randomKey(used), randomHex(36)],
    [randomKey(used), String(Math.random())],
    [randomKey(used), String(Date.now())],
    [randomKey(used), "true"],
    [randomKey(used), "production"],
    [randomKey(used), typeof window !== "undefined" ? window.location.href : "null"],
    [randomKey(used), `${BASE_URL}/cdn-cgi/trace`],
    [randomKey(used), visitorCountry() || "XX"],
    [randomKey(used), String(clockOffsetSec())],
    [randomKey(used), crypto.randomUUID().replace(/-/g, "").slice(0, 16)],
  ]

  for (let i = 0; i < keys.length; i++) {
    entries.push([keys[i], String(now - REQUEST_TTL_SEC + i)])
  }

  const headers: Record<string, string> = {
    "X-Request-Signature": buildRequestSignature(),
    "X-Super-Priorities": btoa(
      "Properties|" + JSON.stringify(Object.fromEntries(shuffle(entries)))
    ).replace(/=+$/, ""),
  }
  // Only set the JSON content-type when we're serializing a JSON body. For
  // FormData / Blob uploads the browser sets `multipart/form-data; boundary=…`
  // on its own; overriding here breaks boundary parsing.
  if (opts.rawBody === undefined) {
    headers["Content-Type"] = "application/json"
  }

  if (opts.accessToken) {
    headers["Authorization"] = `Bearer ${opts.accessToken}`
  }
  const storedClearance = readStoredClearance()
  const clearanceHeader = storedClearance?.clearance || storedClearance?.challengeToken
  if (clearanceHeader) {
    headers["X-Meilys-Clearance"] = clearanceHeader
  }
  const challengeHeader = opts.challengeToken ?? storedClearance?.challengeToken
  if (challengeHeader) {
    headers["X-Challenge-Token"] = challengeHeader
  }
  const stamp = <E extends { path?: string; method?: string; url?: string }>(e: E): E => {
    e.path = path
    e.method = method
    e.url = url
    return e
  }

  let resp: Response
  try {
    resp = await fetch(url, {
      method,
      headers,
      credentials: "include",
      body:
        opts.rawBody !== undefined
          ? opts.rawBody
          : opts.body !== undefined
          ? JSON.stringify(opts.body)
          : undefined,
    })
  } catch (e) {
    // Browser rejected before we saw a response — no headers, no ray.
    if (e instanceof TypeError) {
      const ray = generateFallbackRayId()
      notifyCfRejected("waf", ray, { path, method, cause: e.message })
      const err = stamp(new CfRejectedError("waf", ray))
      err.cause = e.message
      throw err
    }
    throw e
  }

  const ray = resp.headers.get("cf-ray") || generateFallbackRayId()

  // Cloudflare Transform rules. The ray from resp.headers here is of the FINAL
  // (post-redirect) response, not of the rule that fired — we take the ray
  // from the redirect URL's `ray_id` query param, which the CF Redirect Rule
  // fills in with `cf.ray_id`.
  if (resp.redirected) {
    let reason = "unknown"
    let redirectRay = ray
    try {
      const finalUrl = new URL(resp.url)
      reason = finalUrl.searchParams.get("where") || "unknown"
      redirectRay = finalUrl.searchParams.get("ray_id") || ray
    } catch {
      /* ignore */
    }
    notifyCfRejected(reason, redirectRay, { path, method, status: resp.status })
    const err = stamp(new CfRejectedError(reason, redirectRay))
    err.status = resp.status
    throw err
  }

  const contentType = resp.headers.get("content-type") ?? ""

  // Cloudflare Security rules
  if (resp.status === 403 && contentType.includes("text/html")) {
    notifyCfRejected("invalid_request", ray, { path, method, status: resp.status })
    const err = stamp(new CfRejectedError("invalid_request", ray))
    err.status = resp.status
    throw err
  }

  const text = await resp.text()
  let payload: Envelope<T>
  try {
    payload = JSON.parse(text) as Envelope<T>
  } catch {
    const err = stamp(new ApiError(
      "invalid_response",
      `${resp.status} ${resp.statusText}`.trim(),
      resp.status,
      contentType,
      text.slice(0, 400)
    ))
    err.ray = ray
    throw err
  }
  if (!payload.success) {
    const rawPayload = payload as unknown as {
      code?: string
      message?: string
      error?: { code: string; message: string; retry_after?: number }
    }
    const errObj = rawPayload.error ?? {
      code: rawPayload.code ?? "unknown",
      message: rawPayload.message ?? `${resp.status} ${resp.statusText}`.trim(),
    }
    const errCodeUpper = (errObj.code || "").toUpperCase()
    const errMsgLower = (errObj.message || "").toLowerCase()
    if (
      resp.status === 403 &&
      (errCodeUpper === "CLEARANCE_REQUIRED" ||
        (errCodeUpper !== "CAPTCHA_FAILED" &&
          errCodeUpper !== "CHALLENGE_REQUIRED" &&
          (errMsgLower.includes("clearance") || errMsgLower.includes("challenge"))))
    ) {
      clearStoredClearance()
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent(API_CHALLENGE_EVENT, {
            detail: { reason: errObj.message || errObj.code },
          })
        )
      }
    }
    let retryAfter: number | null = null
    if (errObj.code === "rate_limited" || resp.status === 429) {
      const headerRetry = Number(resp.headers.get("retry-after") ?? "")
      retryAfter =
        errObj.retry_after ??
        (Number.isFinite(headerRetry) && headerRetry > 0 ? headerRetry : null)
      notifyRateLimited(retryAfter)
    }
    const err = stamp(new ApiError(
      errObj.code,
      errObj.message,
      resp.status,
      contentType
    ))
    err.ray = ray
    err.serverError = errObj
    if (retryAfter !== null) err.retryAfter = retryAfter
    throw err
  }
  return payload.data
}

export async function apiFetch<T>(path: string, opts: Options = {}): Promise<T> {
  return await meilysApiFetch<T>(path, opts)
}

async function refreshAccessToken(): Promise<string | null> {
  if (refreshing) return refreshing
  refreshing = (async () => {
    try {
      const data = await rawFetch<{ access_token: string; user: unknown }>(
        "/auth/refresh",
        { method: "POST" }
      )
      accessTokenRef.current = data.access_token
      return data.access_token
    } catch {
      accessTokenRef.current = null
      return null
    } finally {
      refreshing = null
    }
  })()
  return refreshing
}