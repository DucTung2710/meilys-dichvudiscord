import * as React from "react"

import { Input } from "@/components/ui/input"
import { expandRandoms } from "@/lib/placeholders"
import { cn } from "@/lib/utils"

interface UrlInputProps extends Omit<React.ComponentProps<typeof Input>, "onChange"> {
  value: string
  onChange: (next: string) => void
  required?: boolean
  /** Image fields are server-minted (never clicked), so `http` is allowed too. */
  allowHttp?: boolean
}

// Mirrors the backend validator: every `{random:…}` branch is checked, and
// runtime placeholders like `{user_id}` in the path are tolerated (the browser
// URL parser percent-encodes the braces). A branch that smuggles a bad scheme
// (`{user}://evil`) fails parse and is rejected, matching the worker.
function validate(value: string, required: boolean, allowHttp: boolean): string | null {
  if (!value) return required ? "URL is required" : null
  for (const candidate of expandRandoms(value)) {
    let u: URL
    try {
      u = new URL(candidate)
    } catch {
      return "Invalid URL"
    }
    if (allowHttp) {
      if (u.protocol !== "https:" && u.protocol !== "http:") return "URL must be http(s)"
    } else if (u.protocol !== "https:") {
      return "URL must use https"
    }
  }
  return null
}

export function UrlInput({ value, onChange, required = false, allowHttp = false, disabled, className, onBlur, ...rest }: UrlInputProps) {
  const [touched, setTouched] = React.useState(false)
  const err = touched ? validate(value, required, allowHttp) : null
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <Input
        type="url"
        inputMode="url"
        placeholder="https://..."
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        onBlur={(e) => {
          setTouched(true)
          onBlur?.(e)
        }}
        className={cn("w-full", err && "border-destructive focus-visible:ring-destructive")}
        {...rest}
      />
      {err && <span className="text-xs text-destructive">{err}</span>}
    </div>
  )
}