import * as React from "react"

import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"

type Accent = "sky" | "amber" | "emerald" | "violet" | "muted"

const ACCENT: Record<Accent, { icon: string; value: string }> = {
  sky: { icon: "text-sky-400 bg-sky-500/10", value: "text-foreground" },
  amber: { icon: "text-amber-400 bg-amber-500/10", value: "text-foreground" },
  emerald: { icon: "text-emerald-400 bg-emerald-500/10", value: "text-foreground" },
  violet: { icon: "text-violet-400 bg-violet-500/10", value: "text-foreground" },
  muted: { icon: "text-muted-foreground bg-muted/40", value: "text-foreground" },
}

/** Compact metric card for the admin section summary rows. Glass aesthetic to
 *  match the rest of the panel. */
export function StatTile({
  icon,
  label,
  value,
  sub,
  accent = "muted",
  children,
}: {
  /** Optional leading icon chip. Omit for a clean, icon-less tile. */
  icon?: React.ReactNode
  label: string
  value: React.ReactNode
  sub?: React.ReactNode
  accent?: Accent
  /** Optional footer content (e.g. a tier breakdown row). */
  children?: React.ReactNode
}) {
  const a = ACCENT[accent]
  return (
    <Card className="rounded-2xl border-none bg-card/40 backdrop-blur-md transition-all hover:bg-card/50">
      <div className="flex flex-col gap-2 px-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-muted-foreground">{label}</span>
          {icon && (
            <span
              className={cn(
                "flex size-7 items-center justify-center rounded-lg [&>svg]:size-4",
                a.icon
              )}
            >
              {icon}
            </span>
          )}
        </div>
        <div className={cn("text-3xl font-bold tracking-tight", a.value)}>{value}</div>
        {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
        {children}
      </div>
    </Card>
  )
}
