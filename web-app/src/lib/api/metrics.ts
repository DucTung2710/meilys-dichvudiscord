import FingerprintJS from "@fingerprintjs/fingerprintjs"

import { apiFetch } from "@/lib/api/client"

let sent = false
const fpPromise = FingerprintJS.load()

export async function reportMetricsOnce(token: string | null): Promise<void> {
  if (sent || !token) return
  sent = true
  try {
    const fp = await fpPromise
    const result = await fp.get()
    const nav = window.navigator
    const perf = window.performance?.timing
    const loadMs =
      perf && perf.loadEventEnd && perf.navigationStart
        ? perf.loadEventEnd - perf.navigationStart
        : Math.round(performance.now())
    await apiFetch("/metrics", {
      method: "POST",
      accessToken: token,
      body: {
        page: window.location.pathname,
        tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
        viewport: `${window.innerWidth}x${window.innerHeight}`,
        lang: nav.language,
        referrer: document.referrer || null,
        load_ms: loadMs > 0 && loadMs < 600_000 ? loadMs : null,
        cid: result.visitorId,
      },
    })
  } catch {
    sent = false
  }
}