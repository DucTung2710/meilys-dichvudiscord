import { apiFetch } from "@/lib/api/client"

export type UserSettings = Record<string, string>

export type SettingsPatch = Record<string, string | null>

export interface GeoCountry {
  code: string
  name: string
}

export interface GeoCity {
  code: string
  country_code: string
  city_code: string
  display_name: string
  timezone: string
}

export interface GeoLocations {
  countries: GeoCountry[]
  cities: GeoCity[]
}

export interface FontVariant {
  id: string
  name: string
  /** 1-based numeric id for the `{font:N}` inline override. */
  num: number
}

export const settingsApi = {
  get: (accessToken: string) =>
    apiFetch<UserSettings>("/settings", { accessToken }),
  patch: (accessToken: string, body: SettingsPatch) =>
    apiFetch<UserSettings>("/settings", {
      method: "PATCH",
      body,
      accessToken,
    }),
}

export const geoApi = {
  locations: (accessToken: string) =>
    apiFetch<GeoLocations>("/geo/locations", { accessToken }),
  fonts: (accessToken: string) =>
    apiFetch<FontVariant[]>("/fonts", { accessToken }),
}
