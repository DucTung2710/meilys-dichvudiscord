import i18n from "i18next"
import LanguageDetector from "i18next-browser-languagedetector"
import { initReactI18next } from "react-i18next"

import en from "./locales/en.json"
import vi from "./locales/vi.json"
import { traceReady, visitorCountry } from "@/lib/clock"

const COUNTRY_TO_LANG: Record<string, string> = {
  VN: "vi",
}

function countryToLang(cc: string | null | undefined): string | null {
  if (!cc) return null
  const up = cc.toUpperCase()
  if (up === "XX" || up.length !== 2) return null
  return COUNTRY_TO_LANG[up] ?? "en"
}

async function detectInitialLang(): Promise<string | undefined> {
  await traceReady
  const saved =
    typeof localStorage !== "undefined" ? localStorage.getItem("lang") : null
  if (saved) return saved
  const byCountry = countryToLang(visitorCountry())
  if (byCountry) return byCountry
  return undefined
}

export const i18nReady = detectInitialLang().then((lng) =>
  i18n
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
      lng,
      resources: {
        en: { translation: en },
        vi: { translation: vi },
      },
      fallbackLng: "en",
      supportedLngs: ["en", "vi"],
      interpolation: { escapeValue: false },
      detection: {
        order: ["localStorage", "navigator"],
        lookupLocalStorage: "lang",
        caches: ["localStorage"],
      },
      returnObjects: true,
    }),
)

export default i18n
