import type { LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

interface SegmentedProps<T extends string | number> {
  options: { value: T; label: string; icon?: LucideIcon }[]
  value: T
  onChange: (v: T) => void
  className?: string
  /** Truly disabled — greyed and non-interactive. */
  disabledValues?: T[]
  /** Greyed but still interactive: clicking calls `onGated` (not `onChange`)
   *  and, on hover, a tooltip shows `gatedHint`. For plan-gated options. */
  gatedValues?: T[]
  onGated?: (v: T) => void
  gatedHint?: string
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  className,
  disabledValues,
  gatedValues,
  onGated,
  gatedHint,
}: SegmentedProps<T>) {
  return (
    <div
      role="radiogroup"
      className={cn(
        "inline-flex w-full overflow-hidden rounded-lg border bg-background/50 p-0.5",
        className,
      )}
    >
      {options.map((o) => {
        const active = o.value === value
        const gated = gatedValues?.includes(o.value) ?? false
        const disabled = !gated && (disabledValues?.includes(o.value) ?? false)
        const Icon = o.icon
        const button = (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={active}
            aria-disabled={disabled || gated}
            disabled={disabled}
            onClick={() => (gated ? onGated?.(o.value) : onChange(o.value))}
            className={cn(
              "flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
              active
                ? "bg-primary/15 text-primary"
                : "text-muted-foreground hover:bg-accent/40 hover:text-foreground",
              (disabled || gated) &&
                "opacity-40 hover:bg-transparent hover:text-muted-foreground",
              disabled && "cursor-not-allowed",
            )}
          >
            {Icon && <Icon className="hidden size-4 sm:block" />}
            <span className="truncate">{o.label}</span>
          </button>
        )
        if (gated && gatedHint) {
          return (
            <TooltipProvider key={String(o.value)}>
              <Tooltip>
                <TooltipTrigger asChild>{button}</TooltipTrigger>
                <TooltipContent>{gatedHint}</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )
        }
        return button
      })}
    </div>
  )
}
