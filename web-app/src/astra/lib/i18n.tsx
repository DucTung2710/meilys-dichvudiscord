
import {
  createContext,
  useContext,
  useSyncExternalStore,
  type ReactNode,
} from "react";

export type Lang = "vi" | "en";

const STORAGE_KEY = "astra_lol_lang";
const listeners = new Set<() => void>();
let cachedLang: Lang | undefined = undefined;

function readLang(): Lang {
  if (typeof window === "undefined") return "vi";
  if (cachedLang !== undefined) return cachedLang;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    cachedLang = saved === "en" ? "en" : "vi";
    return cachedLang;
  } catch {
    return "vi";
  }
}

export function setStoredLanguage(next: Lang): void {
  cachedLang = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage write failure in private mode
    }
    document.documentElement.lang = next;
  }
  for (const listener of listeners) {
    listener();
  }
}

function subscribeLang(callback: () => void) {
  listeners.add(callback);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      cachedLang = undefined;
      callback();
    }
  };
  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", handleStorage);
  };
}

interface LanguageContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: "vi",
  setLang: () => {},
  toggleLang: () => {},
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const lang = useSyncExternalStore(subscribeLang, readLang, () => "vi" as Lang);

  const value: LanguageContextValue = {
    lang,
    setLang: setStoredLanguage,
    toggleLang: () => setStoredLanguage(lang === "vi" ? "en" : "vi"),
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
