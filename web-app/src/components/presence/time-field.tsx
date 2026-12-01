import * as React from "react"
import { Clock } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

interface TimeFieldProps {
  /** "HH:MM" (24h). */
  value: string
  onChange: (value: string) => void
  className?: string
  disabled?: boolean
}

const HOURS = Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, "0"))
const MINUTES = Array.from({ length: 60 }, (_, i) => i.toString().padStart(2, "0"))

export function TimeField({ value, onChange, className, disabled }: TimeFieldProps) {
  const [open, setOpen] = React.useState(false)
  const [rawHour, rawMinute] = value.split(":")
  const hour = HOURS.includes(rawHour) ? rawHour : "00"
  const minute = MINUTES.includes(rawMinute) ? rawMinute : "00"

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          className={cn(
            "h-8 justify-between gap-2 font-mono text-sm font-normal tabular-nums",
            className,
          )}
        >
          {`${hour}:${minute}`}
          <Clock className="size-3.5 opacity-60" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <div className="flex h-52 divide-x">
          <Column
            values={HOURS}
            selected={hour}
            open={open}
            onSelect={(h) => onChange(`${h}:${minute}`)}
          />
          <Column
            values={MINUTES}
            selected={minute}
            open={open}
            onSelect={(m) => onChange(`${hour}:${m}`)}
          />
        </div>
      </PopoverContent>
    </Popover>
  )
}

const REPEAT = 5
const CENTER = Math.floor(REPEAT / 2)

function Column({
  values,
  selected,
  open,
  onSelect,
}: {
  values: string[]
  selected: string
  open: boolean
  onSelect: (v: string) => void
}) {
  const scrollRef = React.useRef<HTMLDivElement | null>(null)
  const selectedRef = React.useRef<HTMLButtonElement | null>(null)

  React.useEffect(() => {
    if (!open) return
    const id = requestAnimationFrame(() => {
      const el = scrollRef.current
      const btn = selectedRef.current
      if (el && btn) {
        el.scrollTop = btn.offsetTop - el.clientHeight / 2 + btn.clientHeight / 2
      }
    })
    return () => cancelAnimationFrame(id)
  }, [open])

  const handleScroll = () => {
    const el = scrollRef.current
    if (!el) return
    const copy = el.scrollHeight / REPEAT
    if (el.scrollTop < copy) el.scrollTop += copy
    else if (el.scrollTop > copy * (REPEAT - 1)) el.scrollTop -= copy
  }

  return (
    <div
      ref={scrollRef}
      onScroll={handleScroll}
      className="relative flex w-16 flex-col gap-0.5 overflow-y-auto p-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {Array.from({ length: REPEAT }).flatMap((_, copy) =>
        values.map((v) => {
          const active = v === selected
          return (
            <button
              key={`${copy}-${v}`}
              ref={active && copy === CENTER ? selectedRef : undefined}
              type="button"
              onClick={() => onSelect(v)}
              className={cn(
                "shrink-0 rounded-md px-2 py-1 text-center font-mono text-sm tabular-nums transition",
                active
                  ? "bg-primary/15 font-medium text-primary"
                  : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
              )}
            >
              {v}
            </button>
          )
        }),
      )}
    </div>
  )
}
