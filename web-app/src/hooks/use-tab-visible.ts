import * as React from "react"

/** Tracks the document's visibility. Returns `false` while the tab is
 *  backgrounded/hidden. Mirrors the `document.hidden` gate in
 *  `lib/api/client.ts` that drops requests while hidden — the UI can show a
 *  "sleeping" indicator so the paused state is visible to the user. */
export function useTabVisible(): boolean {
  const [visible, setVisible] = React.useState(
    () => typeof document === "undefined" || !document.hidden,
  )

  React.useEffect(() => {
    const onChange = () => setVisible(!document.hidden)
    document.addEventListener("visibilitychange", onChange)
    return () => document.removeEventListener("visibilitychange", onChange)
  }, [])

  return visible
}
