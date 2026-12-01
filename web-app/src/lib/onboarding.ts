import { settingsApi } from "@/lib/api/settings"

/** Server-side flags (in `user_settings`) marking a given tour as seen.
 *  Free-form settings keys — no backend change needed. Follow the user across
 *  devices, unlike a localStorage flag. */
export const DASHBOARD_TOUR_KEY = "onboarding_tour_done"
export const RPC_TOUR_KEY = "onboarding_rpc_tour_done"

/** True once the user has completed or skipped the tour identified by `key`. */
export async function getTourDone(token: string, key: string): Promise<boolean> {
  try {
    const settings = await settingsApi.get(token)
    return settings[key] === "1"
  } catch {
    // Fail closed: on a read error, assume seen so we never nag on a flaky
    // connection. The manual "Take the tour" button is always available.
    return true
  }
}

/** Persist the tour identified by `key` as seen. Best-effort — mirrors
 *  `autoDetectGeo`'s fire-and-forget pattern; a failed write just re-shows the
 *  tour next time. */
export async function markTourDone(token: string, key: string): Promise<void> {
  try {
    await settingsApi.patch(token, { [key]: "1" })
  } catch {
    /* best-effort */
  }
}
