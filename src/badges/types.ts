export interface Game {
  id: string
  name: string
  exe: string
}

export interface ScienceLaunchGameEvent {
  type: 'launch_game'
  properties: {
    client_track_timestamp: number
    client_heartbeat_session_id: string
    event_sequence_number: number
    game: string
    game_id: string
    verified: boolean
    elevated: boolean
    is_launcher: boolean
    game_platform: string
    detection_method: string
    is_overlay_enabled: boolean
    is_overlay_game_enabled: boolean
    is_overlay_game_source: string
    fullscreen_type: string
    hardware_display_count: number
    overlay_method: string
    activity_status_enabled: boolean
    activity_status_shared_guilds: string[]
    current_user_status: string
    game_detection_enabled: boolean
    executable_path: string
    voice_channel_id: null
    voice_channel_type: null
    voice_channel_bitrate: null
    voice_channel_guild_id: null
    hidden_by_distributor: boolean
    game_metadata: null
    executable_fingerprint?: string
    client_performance_cpu: null
    client_performance_memory: null
    cpu_core_count: null
    accessibility_features: number
    rendered_locale: string
    launch_signature: string
    client_rtc_state: null
    client_app_state: string
    client_send_timestamp: number
  }
}

export interface ScienceHeartbeatEvent {
  type: 'running_game_heartbeat'
  properties: {
    client_track_timestamp: number
    client_heartbeat_session_id: string
    event_sequence_number: number
    game_id: string
    game_name: string
    game_metadata: null
    game_executable: string
    game_detection_enabled: boolean
    initial_heartbeat: boolean
    final_heartbeat: boolean
    game_session_id: string
    duration_tracked_ms: number
    rtc_connection_id: null
    media_session_id: null
    launch_signature: string
    client_app_state: string
    client_send_timestamp: number
  }
}

export type ScienceEvent = ScienceLaunchGameEvent | ScienceHeartbeatEvent

export interface ScienceBatchPayload {
  token: string
  events: ScienceEvent[]
}
