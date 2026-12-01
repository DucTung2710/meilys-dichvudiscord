import { HelpCircle } from "lucide-react"
import { useTranslation } from "react-i18next"

import { cn } from "@/lib/utils"
import { useStartTour } from "@/components/onboarding/tour"

export function TourButton({ className }: { className?: string }) {
  const { t } = useTranslation()
  const startTour = useStartTour()
  if (!startTour) return null

  return (
    <button
      type="button"
      onClick={() => startTour()}
      aria-label={t("tour.start")}
      title={t("tour.start")}
      className={cn(
        "group flex h-8 items-center overflow-hidden rounded-full border border-white/10 bg-white/[0.04] px-2 text-muted-foreground transition-colors hover:text-foreground",
        className,
      )}
    >
      <HelpCircle className="size-4 shrink-0" />
      <span className="max-w-0 overflow-hidden whitespace-nowrap text-xs font-medium opacity-0 transition-all duration-300 ease-out group-hover:ml-1.5 group-hover:max-w-[140px] group-hover:opacity-100">
        {t("tour.start")}
      </span>
    </button>
  )
}
