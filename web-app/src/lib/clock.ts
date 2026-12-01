const TRACE_URL = "/cdn-cgi/trace"
const VISITOR_URL = "/cdn-cgi/trace"

let offsetSec = 0
let clientAddress = ""
let country: string | null = null
let visitorCity: string | null = null
let visitorCountryHdr: string | null = null

export const traceReady: Promise<void> = (async () => {
  try {
    const resp = await fetch(TRACE_URL, { cache: "no-store" })
    if (!resp.ok) return
    const text = await resp.text()

    const ipMatch = text.match(/^ip=((?:\d{1,3}\.){3}\d{1,3})$/m)

    if (ipMatch) {
      clientAddress = ipMatch[1]
    }

    const tsMatch = text.match(/^ts=([0-9]+(?:\.[0-9]+)?)$/m)
    if (tsMatch) {
      const serverSec = Number(tsMatch[1])
      if (Number.isFinite(serverSec)) {
        offsetSec = serverSec - Date.now() / 1000
        console.log(`client time offset is ${offsetSec}s`)
      }
    }

    const locMatch = text.match(/^loc=([A-Z]{2})$/m)
    if (locMatch) country = locMatch[1]
  } catch {
    /* best-effort */
  }
})()

export function serverEpochSec(): number {
  return Math.floor(Date.now() / 1000 + offsetSec)
}

export function clockOffsetSec(): number {
  return offsetSec
}

export function getClientAddress(): string {
  return clientAddress
}

export function visitorCountry(): string | null {
  return country
}

/**
 * Best-effort geo detection from Cloudflare-injected `visitor-city` /
 * `visitor-country` response headers (CF adds them to any response). `city` is
 * often absent — CF only injects it when it has the data; `country` is usually
 * present but may be `XX`. Resolves to nulls on any failure. Consumers must
 * treat both as optional.
 */
export const visitorGeoReady: Promise<void> = (async () => {
  try {
    const resp = await fetch(VISITOR_URL, { cache: "no-store" })
    // Headers are readable cross-origin only if CF exposes them; guard for null.
    const city = resp.headers.get("visitor-city")
    const ctry = resp.headers.get("visitor-country")
    if (city && city.trim()) visitorCity = city.trim()
    if (ctry && ctry.trim()) visitorCountryHdr = ctry.trim().toUpperCase()
  } catch {
    /* best-effort */
  }
})()

export function detectedCity(): string | null {
  return visitorCity
}

/** Detected country: prefer the visitor-country header, fall back to the CF
 *  trace `loc=` country. May be null or `XX`. */
export function detectedCountry(): string | null {
  return visitorCountryHdr ?? country
}
