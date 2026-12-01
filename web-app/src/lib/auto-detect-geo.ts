import { detectedCity, detectedCountry, visitorGeoReady } from "@/lib/clock"
import { settingsApi, geoApi } from "@/lib/api/settings"

/**
 * First-visit geo auto-detect. Runs once after login. If the user has no
 * `country` set, resolve a country+city from Cloudflare-injected headers and
 * persist it — never overwriting existing settings.
 *
 * Resolution rules (city detection is unreliable):
 *   - detected country == VN → detected city if it maps to a known VN city,
 *     else fall back to Hà Nội (`Hanoi`).
 *   - anything else / XX / missing → `Other` (Europe).
 */
export async function autoDetectGeo(token: string): Promise<void> {
  try {
    const current = await settingsApi.get(token)
    if (current.country) return // already set — never overwrite

    await visitorGeoReady
    const geo = await geoApi.locations(token)

    const ctry = (detectedCountry() ?? "").toUpperCase()
    let cityCode: string
    let countryCode: string

    if (ctry === "VN") {
      countryCode = "VN"
      const detected = detectedCity() ?? ""
      // Match a known VN city by code or display name (case-insensitive).
      const match = geo.cities.find(
        (c) =>
          c.country_code === "VN" &&
          (c.code.toLowerCase() === detected.toLowerCase() ||
            c.display_name.toLowerCase() === detected.toLowerCase() ||
            c.city_code.toLowerCase() === detected.toLowerCase()),
      )
      cityCode = match?.code ?? "Hanoi"
    } else {
      countryCode = "XX"
      cityCode = "Other"
    }

    // Guard: only persist codes the backend actually knows.
    const cityRow = geo.cities.find((c) => c.code === cityCode)
    if (!cityRow) return

    await settingsApi.patch(token, {
      country: countryCode,
      city: cityCode,
    })
  } catch {
    /* best-effort — auto-detect never blocks the app */
  }
}
