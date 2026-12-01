// Bit flags for Voice Camping — must stay in sync with
// backend/src/services/voice/schemas.rs and bot/worker/voice.py.

export const VOICE_CONNECT = 1 << 2
export const VOICE_MUTE = 1 << 5
export const VOICE_DEAFEN = 1 << 6
export const VOICE_CAMERA = 1 << 7
export const VOICE_LIVE = 1 << 8

// Bits a free-tier user is not allowed to send at all. DEAFEN is NOT in
// this set — DEAFEN is forced-on for free users server-side, not forbidden.
export const PREMIUM_TOGGLEABLE_BITS = VOICE_CAMERA | VOICE_LIVE

export function hasFlag(flags: number, bit: number): boolean {
  return (flags & bit) !== 0
}

export function setFlag(flags: number, bit: number, on: boolean): number {
  return on ? flags | bit : flags & ~bit
}
