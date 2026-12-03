
import { m } from "framer-motion";
import { useLanguage, type Lang } from "@/astra/lib/i18n";
import { cn } from "@/astra/lib/cn";

export function LanguageToggle({ className }: { className?: string }) {
  const { lang, setLang } = useLanguage();

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className={cn(
        "inline-flex items-center rounded-full border border-white/15 bg-white/[0.04] p-0.5",
        className
      )}
    >
      {(["vi", "en"] as Lang[]).map((code) => {
        const active = lang === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => setLang(code)}
            aria-pressed={active}
            className={cn(
              "relative rounded-full px-2.5 py-1 font-mono text-[11px] font-semibold uppercase transition-colors",
              active ? "text-[#050505]" : "text-zinc-400 hover:text-white"
            )}
          >
            {active && (
              <m.span
                layoutId="navbar-lang-pill"
                transition={{ type: "spring", stiffness: 450, damping: 34 }}
                className="absolute inset-0 rounded-full bg-white"
              />
            )}
            <span className="relative z-10">{code.toUpperCase()}</span>
          </button>
        );
      })}
    </div>
  );
}
