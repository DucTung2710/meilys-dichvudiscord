import * as React from "react"

import { NotifyModal, hashNoticeSignature } from "@/components/notify-modal"
import { systemApi } from "@/lib/api/system"

const dismissedSigs = new Set<string>()

/**
 * Centered announcement modal rendered on the landing page when the admin has
 * active notifications (`notify.active` with messages). Dismisses per signature
 * for the current browser session.
 */
export function LandingNotifyBanner() {
  const [messages, setMessages] = React.useState<string[]>([])
  const [active, setActive] = React.useState(false)
  const [, forceUpdate] = React.useReducer((n) => n + 1, 0)

  React.useEffect(() => {
    let cancelled = false
    systemApi
      .landing()
      .then((res) => {
        if (cancelled) return
        setActive(Boolean(res.active))
        setMessages(Array.isArray(res.messages) ? res.messages : [])
      })
      .catch(() => {
        // Silent — the landing page doesn't need an error toast if the notice fetch fails.
      })
    return () => {
      cancelled = true
    }
  }, [])

  const show = active && messages.length > 0
  const sig = show ? hashNoticeSignature(messages.join(" ")) : ""
  const open = show && !dismissedSigs.has(sig)

  const dismiss = React.useCallback(() => {
    if (sig) dismissedSigs.add(sig)
    forceUpdate()
  }, [sig])

  return <NotifyModal open={open} messages={messages} onDismiss={dismiss} />
}
