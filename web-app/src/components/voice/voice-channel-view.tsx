import * as React from "react"
import { useTranslation } from "react-i18next"

import type { VoiceMember } from "@/lib/api/voice"
import { defaultAvatarUrl } from "@/lib/discord-avatar"

// Tweak this constant to change how wide the voice preview may grow.
// Kept at 300px to match the landing preview.
const VOICE_PREVIEW_MAX_WIDTH = 400

// Format grows with elapsed time.
// - < 1 hour  → "m:ss"        (e.g. "5:23")
// - >= 1 hour → "h:mm:ss"     (e.g. "1:05:23"; h is unbounded — 100, 10000, …)
// Seconds and (when hours present) minutes are zero-padded; the leading unit
// is not.
function formatTimer(totalSeconds: number) {
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = totalSeconds % 60
  const ss = s.toString().padStart(2, "0")
  if (h === 0) {
    return `${m}:${ss}`
  }
  const mm = m.toString().padStart(2, "0")
  return `${h}:${mm}:${ss}`
}

function useElapsedSeconds(joinedAtIso: string | null | undefined): number {
  const [now, setNow] = React.useState(() => Date.now())
  React.useEffect(() => {
    if (!joinedAtIso) return
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [joinedAtIso])
  if (!joinedAtIso) return 0
  const base = new Date(joinedAtIso).getTime()
  if (!Number.isFinite(base)) return 0
  return Math.max(0, Math.floor((now - base) / 1000))
}

// SVG set copied verbatim from routes/landing.tsx VoiceChannelPreview
// so both surfaces stay visually identical.

function MicSlashIcon() {
  return (
    <svg
      id="mic"
      className="text-[#818284]"
      xmlns="http://www.w3.org/2000/svg"
      width="1em"
      height="1em"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path
        fill="currentColor"
        d="m2.7 22.7 20-20a1 1 0 0 0-1.4-1.4l-20 20a1 1 0 1 0 1.4 1.4m8.1-5.38c-.21.21-.1.58.2.62V20H9a1 1 0 1 0 0 2h6a1 1 0 1 0 0-2h-2v-2.06A8 8 0 0 0 20 10a1 1 0 0 0-2 0c0 1.45-.52 2.79-1.38 3.83l-.02.02A6 6 0 0 1 12.32 16a.52.52 0 0 0-.34.15l-1.18 1.18Zm4.56-12.8c.15-.15.19-.38.08-.56A4 4 0 0 0 8 6v4c0 .3.03.58.1.86.07.34.49.43.74.18zm-10.3 9.46c.16.28.53.31.75.09l.75-.75c.16-.16.19-.4.08-.61A6 6 0 0 1 6 10a1 1 0 0 0-2 0c0 1.45.39 2.81 1.06 3.98"
      />
    </svg>
  )
}

function SpeakerSlashIcon() {
  return (
    <svg
      id="speaker"
      className="text-[#818284]"
      xmlns="http://www.w3.org/2000/svg"
      width="1em"
      height="1em"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path
        fill="currentColor"
        d="M22.7 2.7a1 1 0 0 0-1.4-1.4l-20 20a1 1 0 1 0 1.4 1.4zm-5.64.24a.48.48 0 0 0-.11-.77A11 11 0 0 0 2.18 16.94c.14.3.53.35.76.12l3.2-3.2c.25-.25.15-.68-.2-.76a5 5 0 0 0-1.02-.1H3.05a9 9 0 0 1 12.66-9.2c.2.09.44.05.59-.1zm3.14 5.34a.52.52 0 0 1 .1-.58l.76-.76a.48.48 0 0 1 .77.11 11 11 0 0 1-4.5 14.57c-1.27.71-2.73.23-3.55-.74a3.1 3.1 0 0 1-.17-3.78l1.38-1.97a5 5 0 0 1 4.1-2.13h1.86a9.1 9.1 0 0 0-.75-4.72M10.1 17.9c.25-.25.65-.18.74.14a3.1 3.1 0 0 1-.62 2.84 2.85 2.85 0 0 1-3.55.74.16.16 0 0 1-.04-.25l3.48-3.48Z"
      />
    </svg>
  )
}

function CameraIcon() {
  return (
    <svg
      id="camera"
      className="text-[#818284]"
      xmlns="http://www.w3.org/2000/svg"
      width="1em"
      height="1em"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path
        fill="currentColor"
        d="M4 4a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h11a3 3 0 0 0 3-3v-2.12a1 1 0 0 0 .55.9l3 1.5a1 1 0 0 0 1.45-.9V7.62a1 1 0 0 0-1.45-.9l-3 1.5a1 1 0 0 0-.55.9V7a3 3 0 0 0-3-3z"
      />
    </svg>
  )
}

function LiveBadge() {
  return (
    <div className="py-[2px] px-[6px] bg-[#DA3E44] rounded-[15px] select-none">
      <p className="m-0 uppercase text-[12px] text-white font-semibold">live</p>
    </div>
  )
}

function VoiceChannelIcon({ connected }: { connected: boolean }) {
  const color = connected ? "#5eb479" : "#818284"
  return (
    <svg
      className="text-[20px] leading-[1em] shrink-0"
      style={{ color }}
      xmlns="http://www.w3.org/2000/svg"
      width="1em"
      height="1em"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path
        fill="currentColor"
        d="M12 3a1 1 0 0 0-1-1h-.06a1 1 0 0 0-.74.32L5.92 7H3a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h2.92l4.28 4.68a1 1 0 0 0 .74.32H11a1 1 0 0 0 1-1zm3.1 17.75c-.58.14-1.1-.33-1.1-.92v-.03c0-.5.37-.92.85-1.05a7 7 0 0 0 0-13.5A1.11 1.11 0 0 1 14 4.2v-.03c0-.6.52-1.06 1.1-.92a9 9 0 0 1 0 17.5"
      />
      <path
        fill="currentColor"
        d="M15.16 16.51c-.57.28-1.16-.2-1.16-.83v-.14c0-.43.28-.8.63-1.02a3 3 0 0 0 0-5.04c-.35-.23-.63-.6-.63-1.02v-.14c0-.63.59-1.1 1.16-.83a5 5 0 0 1 0 9.02"
      />
    </svg>
  )
}

export type VoiceChannelViewProps = {
  connected: boolean
  channelName: string | null
  joinedAt: string | null
  members: VoiceMember[]
  maxMembers?: number
}

export function VoiceChannelView({
  connected,
  channelName,
  joinedAt,
  members,
  maxMembers = 5,
}: VoiceChannelViewProps) {
  const { t } = useTranslation()
  const elapsed = useElapsedSeconds(connected ? joinedAt : null)
  const visible = members.slice(0, maxMembers)
  const overflow = Math.max(0, members.length - visible.length)
  const timerColor = connected ? "#5eb479" : "#818284"

  return (
    <div
      className="mx-auto w-full rounded-xl border border-white/[0.08] bg-[#141519] p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
      style={{
        maxWidth: `${VOICE_PREVIEW_MAX_WIDTH}px`,
        fontFamily: "'gg sans', system-ui, sans-serif",
      }}
    >
      <div className="box-border rounded-lg bg-[#0d0e12] p-2.5 ring-1 ring-white/[0.05]">
        <div className="px-2 py-1 flex items-center justify-between rounded-[10px]">
          <div className="flex items-center gap-2 min-w-0">
            <VoiceChannelIcon connected={connected} />
            <p className="m-0 text-white text-[16px] select-none truncate">
              {connected ? (channelName ?? "…") : "Voice"}
            </p>
          </div>
          <p
            className="m-0 font-mono text-[12px] tabular-nums"
            style={{ color: timerColor }}
          >
            {connected ? formatTimer(elapsed) : "--:--"}
          </p>
        </div>

        <ul className="list-none pl-[35px] mt-1 mb-0 pb-[10px] space-y-1">
          {!connected ? (
            <li className="text-[13px] text-[#80848e] italic select-none">
              {t("voiceCamping.preview.idleHint")}
            </li>
          ) : visible.length === 0 ? (
            <li className="text-[13px] text-[#80848e] italic select-none">
              &nbsp;
            </li>
          ) : (
            visible.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <img
                    src={m.avatar_url ?? defaultAvatarUrl(m.id)}
                    alt=""
                    onError={(e) => {
                      const fallback = defaultAvatarUrl(m.id)
                      if (e.currentTarget.src !== fallback) e.currentTarget.src = fallback
                    }}
                    className="rounded-full w-[24px] h-[24px] object-cover shrink-0"
                  />
                  <p className="m-0 text-[15px] text-[#80848e] text-ellipsis whitespace-nowrap overflow-hidden select-none">
                    {m.username}
                  </p>
                </div>
                <div className="flex items-center gap-[3px] shrink-0">
                  {m.self_mute ? <MicSlashIcon /> : null}
                  {m.self_deaf ? <SpeakerSlashIcon /> : null}
                  {m.camera ? <CameraIcon /> : null}
                  {m.streaming ? <LiveBadge /> : null}
                </div>
              </li>
            ))
          )}
          {overflow > 0 ? (
            <li className="text-[13px] text-[#80848e] italic select-none">
              +{overflow} members
            </li>
          ) : null}
        </ul>
      </div>
    </div>
  )
}
