import { CalendarIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

interface DateTimePickerProps {
  value: number | null
  onChange: (epochMs: number | null) => void
  placeholder?: string
  disabled?: boolean
}

function pad(n: number) {
  return n.toString().padStart(2, "0")
}

function formatLabel(ms: number): string {
  const d = new Date(ms)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function DateTimePicker({ value, onChange, placeholder = "Pick date & time", disabled }: DateTimePickerProps) {
  const date = value ? new Date(value) : undefined
  const timeStr = date ? `${pad(date.getHours())}:${pad(date.getMinutes())}` : "00:00"

  function setDatePart(d: Date | undefined) {
    if (!d) {
      onChange(null)
      return
    }
    const base = date ?? new Date()
    d.setHours(base.getHours(), base.getMinutes(), 0)
    onChange(d.getTime())
  }

  function setTimePart(s: string) {
    const [h, m] = s.split(":").map((x) => parseInt(x, 10))
    if (Number.isNaN(h) || Number.isNaN(m)) return
    const d = date ? new Date(date) : new Date()
    d.setHours(h, m, 0, 0)
    onChange(d.getTime())
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          className={cn("justify-start gap-2 font-normal", !value && "text-muted-foreground")}
        >
          <CalendarIcon className="size-4" />
          {value ? formatLabel(value) : placeholder}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar mode="single" selected={date} onSelect={setDatePart} />
        <div className="flex items-center gap-2 border-t p-3">
          <span className="text-xs text-muted-foreground">Time</span>
          <Input
            type="time"
            step={60}
            value={timeStr}
            onChange={(e) => setTimePart(e.target.value)}
            className="h-8 w-32"
          />
          {value !== null && (
            <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)} className="ml-auto h-8">
              Clear
            </Button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}