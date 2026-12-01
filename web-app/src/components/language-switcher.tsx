import { useTranslation } from "react-i18next"
import { cn } from "@/lib/utils"

const LANGS = [
  { code: "en", label: "EN" },
  { code: "vi", label: "VI" },
] as const

export function LanguageSwitcher({ className }: { className?: string }) {
  const { i18n } = useTranslation()
  const active = i18n.resolvedLanguage ?? i18n.language

  return (
    <div
      className={cn(
        "flex items-center gap-0.5 rounded-full border border-white/10 bg-white/[0.04] p-0.5 font-mono text-xs",
        className,
      )}
    >
      {LANGS.map((l) => {
        const isActive = active?.startsWith(l.code)
        return (
          <button
            key={l.code}
            type="button"
            onClick={() => i18n.changeLanguage(l.code)}
            aria-pressed={isActive}
            className={cn(
              "rounded-full px-2.5 py-1 font-medium transition-colors",
              isActive
                ? "bg-white text-background"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {l.label}
          </button>
        )
      })}
    </div>
  )
}