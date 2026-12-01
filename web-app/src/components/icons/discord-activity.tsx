import * as React from "react"

// Shared Discord-authentic activity glyphs.
// Extracted from the landing page so every surface that renders an
// activity type icon (RPC preview, template selector, landing showcase)
// uses the same set — no more lucide Gamepad2 fallbacks.

type IconProps = {
  className?: string
  style?: React.CSSProperties
}

// Discord's "playing"/"competing" glyph — filled gamepad silhouette.
export function DiscordPlayingIcon({ className, style }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      role="img"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      style={style}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M20.97 4.06c0 .18.08.35.24.43.55.28.9.82 1.04 1.42.3 1.24.75 3.7.75 7.09v4.91a3.09 3.09 0 0 1-5.85 1.38l-1.76-3.51a1.09 1.09 0 0 0-1.23-.55c-.57.13-1.36.27-2.16.27s-1.6-.14-2.16-.27c-.49-.11-1 .1-1.23.55l-1.76 3.51A3.09 3.09 0 0 1 1 17.91V13c0-3.38.46-5.85.75-7.1.15-.6.49-1.13 1.04-1.4a.47.47 0 0 0 .24-.44c0-.7.48-1.32 1.2-1.47l2.93-.62c.5-.1 1 .06 1.36.4.35.34.78.71 1.28.68a42.4 42.4 0 0 1 4.4 0c.5.03.93-.34 1.28-.69.35-.33.86-.5 1.36-.39l2.94.62c.7.15 1.19.78 1.19 1.47ZM20 7.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0ZM15.5 12a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM5 7a1 1 0 0 1 2 0v1h1a1 1 0 0 1 0 2H7v1a1 1 0 1 1-2 0v-1H4a1 1 0 1 1 0-2h1V7Z"
      />
    </svg>
  )
}

// Discord's "watching" glyph — filled monitor + stand.
export function DiscordWatchingIcon({ className, style }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      role="img"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      style={style}
    >
      <path d="M4 3a3 3 0 0 0-3 3v9a3 3 0 0 0 3 3h16a3 3 0 0 0 3-3V6a3 3 0 0 0-3-3H4ZM6 20a1 1 0 1 0 0 2h12a1 1 0 1 0 0-2H6Z" />
    </svg>
  )
}

// Spotify's brand mark — filled circle with three curved bars.
// Rendered whenever an activity's name resolves to "Spotify".
export function SpotifyLogoIcon({ className, style }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      role="img"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      style={style}
    >
      <path d="m12 2c-5.52285 0-10 4.47715-10 10 0 5.5228 4.47715 10 10 10 5.5228 0 10-4.4772 10-10 0-2.65216-1.0536-5.1957-2.9289-7.07107-1.8754-1.87536-4.4189-2.92893-7.0711-2.92893zm4.5625 14.4375c-.1834.2786-.548.3732-.8437.2187-2.3438-1.4374-5.3126-1.75-8.7813-.9687-.21771.0502-.44568-.0195-.59805-.1829-.15236-.1634-.20597-.3957-.14062-.6094.06534-.2136.23971-.3762.45742-.4264 3.81255-.875 7.06255-.5 9.71875 1.125.1399.0843.2391.2222.2745.3817.0355.1594.004.3264-.087.462zm1.25-2.75c-.1072.1747-.2797.2994-.4792.3463s-.4095.0123-.5833-.0963c-2.6875-1.6563-6.78125-2.125-9.96875-1.1563-.26795.0782-.55724.0075-.75889-.1855-.20166-.193-.28505-.4789-.21875-.75.06629-.2711.27219-.4863.54014-.5645 3.625-1.0937 8.15625-.5624 11.21875 1.3438.3509.2325.4604.6979.25 1.0625zm.0937-2.8125c-3.2187-1.90625-8.5312-2.09375-11.62495-1.15625-.46434.07409-.91173-.20725-1.04612-.65785-.13439-.45059.0858-.93104.51487-1.1234 3.53125-1.0625 9.4062-.875 13.125 1.34375.2143.12584.3684.33311.4273.57452.0589.24143.0175.49633-.1148.70673-.2821.4197-.8376.5552-1.2813.3125z" />
    </svg>
  )
}
