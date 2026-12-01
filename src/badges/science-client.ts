import { randomUUID } from "node:crypto"
import { fetch } from "undici"
import type { Game, ScienceEvent, ScienceBatchPayload } from "./types.js"
import { generateExecutableFingerprint } from "./fingerprint.js"

const SCIENCE_URL = "https://discord.com/api/v9/science"
const PROPERTIES_URL = "https://cordapi.dolfi.es/api/v2/properties/windows"
const ME_URL = "https://discord.com/api/v9/users/@me?with_analytics_token=true"

const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) discord/1.0.9264 Chrome/148.0.7778.280 Electron/42.11.15 Safari/537.36"

export interface ScienceSessionOptions {
  token: string
  cookie?: string
  fingerprint?: string
  logger?: {
    log: (...args: unknown[]) => void
    error: (...args: unknown[]) => void
    warn: (...args: unknown[]) => void
  }
}

export class ScienceClient {
  private readonly token: string
  private readonly cookie: string
  private readonly explicitFingerprint?: string
  private readonly logger: {
    log: (...args: unknown[]) => void
    error: (...args: unknown[]) => void
    warn: (...args: unknown[]) => void
  }

  private analyticsToken: string = ""
  private userId: string = ""
  private heartbeatSessionId: string = ""
  private launchSignature: string = ""
  private superProperties: string = ""
  private userAgent: string = DEFAULT_USER_AGENT
  private eventSeq: number = 0

  constructor(options: ScienceSessionOptions) {
    this.token = options.token.trim()
    this.cookie = options.cookie?.trim() || ""
    this.explicitFingerprint = options.fingerprint?.trim()
    this.logger = options.logger || console
  }

  public getUserId(): string {
    return this.userId
  }

  public getAnalyticsToken(): string {
    return this.analyticsToken
  }

  public async initialize(): Promise<void> {
    this.heartbeatSessionId = randomUUID()
    this.launchSignature = randomUUID()

    // 1. Lấy super_properties
    try {
      const propRes = await fetch(PROPERTIES_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent": DEFAULT_USER_AGENT
        },
        body: JSON.stringify({})
      })
      if (propRes.ok) {
        const data = (await propRes.json()) as any
        const props = data?.properties || {}
        props.client_launch_id = randomUUID()
        props.launch_signature = this.launchSignature
        props.client_heartbeat_session_id = this.heartbeatSessionId
        if (props.browser_user_agent) {
          this.userAgent = props.browser_user_agent
        }
        this.superProperties = Buffer.from(JSON.stringify(props)).toString("base64")
      }
    } catch {
      const fallbackProps = {
        os: "Windows",
        browser: "Discord Client",
        release_channel: "stable",
        client_version: "1.0.9264",
        os_version: "10.0.26100",
        os_arch: "x64",
        app_arch: "x64",
        system_locale: "en-US",
        has_client_mods: false,
        client_launch_id: randomUUID(),
        browser_user_agent: DEFAULT_USER_AGENT,
        browser_version: "42.11.15",
        os_sdk_version: "26100",
        client_build_number: 643186,
        native_build_number: 95452,
        client_event_source: null,
        launch_signature: this.launchSignature,
        client_heartbeat_session_id: this.heartbeatSessionId,
        client_app_state: "focused"
      }
      this.superProperties = Buffer.from(JSON.stringify(fallbackProps)).toString("base64")
    }

    // 2. Lấy analytics_token và user_id
    const meRes = await fetch(ME_URL, {
      headers: {
        Authorization: this.token,
        "User-Agent": this.userAgent,
        "X-Super-Properties": this.superProperties
      }
    })

    if (!meRes.ok) {
      const body = await meRes.text().catch(() => "")
      throw new Error(`Failed to fetch analytics token (HTTP ${meRes.status}): ${body}`)
    }

    const meData = (await meRes.json()) as any
    this.analyticsToken = meData.analytics_token
    this.userId = meData.id || ""

    if (!this.analyticsToken) {
      throw new Error("Discord response did not contain analytics_token")
    }
  }

  private nextSeq(): number {
    this.eventSeq += 1
    return this.eventSeq
  }

  public buildGameSessionEvents(game: Game, durationMs: number): ScienceEvent[] {
    const sessionId = randomUUID()
    const now = Date.now()
    const start = durationMs > 0 && durationMs < now ? now - durationMs : now

    const fingerprint =
      this.explicitFingerprint ||
      (this.userId ? generateExecutableFingerprint(this.userId) : undefined)

    const initialHb: ScienceEvent = {
      type: "running_game_heartbeat",
      properties: {
        client_track_timestamp: start,
        client_heartbeat_session_id: this.heartbeatSessionId,
        event_sequence_number: this.nextSeq(),
        game_id: game.id,
        game_name: game.name,
        game_metadata: null,
        game_executable: game.exe,
        game_detection_enabled: true,
        initial_heartbeat: true,
        final_heartbeat: false,
        game_session_id: sessionId,
        duration_tracked_ms: 0,
        rtc_connection_id: null,
        media_session_id: null,
        launch_signature: this.launchSignature,
        client_app_state: "focused",
        client_send_timestamp: start
      }
    }

    const launchProps: any = {
      client_track_timestamp: now,
      client_heartbeat_session_id: this.heartbeatSessionId,
      event_sequence_number: this.nextSeq(),
      game: game.name,
      game_id: game.id,
      verified: true,
      elevated: false,
      is_launcher: false,
      game_platform: "desktop",
      detection_method: "verified_game",
      is_overlay_enabled: false,
      is_overlay_game_enabled: true,
      is_overlay_game_source: "OOP_DEFAULT_DATABASE",
      fullscreen_type: "UNKNOWN",
      hardware_display_count: 1,
      overlay_method: "Disabled",
      activity_status_enabled: true,
      activity_status_shared_guilds: [],
      current_user_status: "online",
      game_detection_enabled: true,
      executable_path: game.exe,
      voice_channel_id: null,
      voice_channel_type: null,
      voice_channel_bitrate: null,
      voice_channel_guild_id: null,
      hidden_by_distributor: false,
      game_metadata: null,
      client_performance_cpu: null,
      client_performance_memory: null,
      cpu_core_count: null,
      accessibility_features: 0,
      rendered_locale: "en-US",
      launch_signature: this.launchSignature,
      client_rtc_state: null,
      client_app_state: "focused",
      client_send_timestamp: now
    }
    if (fingerprint) {
      launchProps.executable_fingerprint = fingerprint
    }

    const launch: ScienceEvent = {
      type: "launch_game",
      properties: launchProps
    }

    const finalHb: ScienceEvent = {
      type: "running_game_heartbeat",
      properties: {
        client_track_timestamp: now,
        client_heartbeat_session_id: this.heartbeatSessionId,
        event_sequence_number: this.nextSeq(),
        game_id: game.id,
        game_name: game.name,
        game_metadata: null,
        game_executable: game.exe,
        game_detection_enabled: true,
        initial_heartbeat: false,
        final_heartbeat: true,
        game_session_id: sessionId,
        duration_tracked_ms: durationMs,
        rtc_connection_id: null,
        media_session_id: null,
        launch_signature: this.launchSignature,
        client_app_state: "focused",
        client_send_timestamp: now
      }
    }

    return [initialHb, launch, finalHb]
  }

  public async postBatch(events: ScienceEvent[]): Promise<number> {
    if (events.length === 0) return 204

    const payload: ScienceBatchPayload = {
      token: this.analyticsToken,
      events
    }

    const headers: Record<string, string> = {
      Accept: "*/*",
      "Accept-Language": "en-US,en;q=0.9",
      Authorization: this.token,
      "Content-Type": "application/json",
      Origin: "https://discord.com",
      Referer: "https://discord.com/channels/@me",
      "User-Agent": this.userAgent,
      "X-Debug-Options": "bugReporterEnabled",
      "X-Discord-Locale": "en-US",
      "X-Discord-Timezone": "Asia/Saigon",
      "X-Super-Properties": this.superProperties
    }

    if (this.cookie) {
      headers.Cookie = this.cookie
    }

    try {
      const res = await fetch(SCIENCE_URL, {
        method: "POST",
        headers,
        body: JSON.stringify(payload)
      })
      return res.status
    } catch (error) {
      this.logger.error("Science post error:", error instanceof Error ? error.message : String(error))
      return 0
    }
  }
}
