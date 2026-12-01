import * as React from "react"

import { NotifyModal, hashNoticeSignature } from "@/components/notify-modal"
import { useAuth } from "@/lib/auth/context"

const dismissedSigs = new Set<string>()

/**
 * Centered announcement modal rendered inside authenticated routes when the
 * admin has enabled the notification channel. Keeps `--app-banner-height` at 0px
 * so the dashboard header stays aligned cleanly at the top edge.
 */
export function SystemNotifyBanner() {
  const { status, systemStatus } = useAuth()
  const messages = systemStatus?.notify?.messages ?? []
  const active =
    status === "authed" && Boolean(systemStatus?.notify?.active) && messages.length > 0
  const sig = active ? hashNoticeSignature(messages.join(" ")) : ""

  const [, forceUpdate] = React.useReducer((n) => n + 1, 0)
  const open = active && !dismissedSigs.has(sig)

  React.useLayoutEffect(() => {
    document.documentElement.style.setProperty("--app-banner-height", "0px")
  }, [])

  const dismiss = React.useCallback(() => {
    if (sig) dismissedSigs.add(sig)
    forceUpdate()
  }, [sig])

  return <NotifyModal open={open} messages={messages} onDismiss={dismiss} />
}
