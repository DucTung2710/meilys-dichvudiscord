import { cn } from "@/lib/utils"

/** A small animated "zzz" cluster, positioned at the top-right of a relatively-
 *  positioned parent (e.g. the user avatar). Shown while the tab is backgrounded
 *  to signal that requests are paused. Purely decorative. */
export function SleepingBadge({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute -top-1.5 -right-1.5 z-10 flex select-none items-end leading-none",
        className,
      )}
    >
      <span className="zzz-letter text-[9px] font-bold text-sky-300 [animation-delay:0ms]">z</span>
      <span className="zzz-letter text-[11px] font-bold text-sky-300 [animation-delay:400ms]">z</span>
      <span className="zzz-letter text-[13px] font-bold text-sky-300 [animation-delay:800ms]">z</span>
    </span>
  )
}
