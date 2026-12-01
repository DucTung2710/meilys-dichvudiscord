import * as React from "react"
import { useTranslation } from "react-i18next"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useAuth } from "@/lib/auth/context"
import { geoApi, type FontVariant } from "@/lib/api/settings"
import { apply as applyFont } from "@/lib/fonts"

// The backend is the source of truth for the allowed font id list; the glyph
// tables (for rendering each option in its own font) are the local fonts.ts —
// both generated from the same variants.txt, so ids always match.
export function FontSelect({
  value,
  onChange,
}: {
  value: string
  onChange: (id: string) => void
}) {
  const { t } = useTranslation()
  const { accessToken } = useAuth()
  const [fonts, setFonts] = React.useState<FontVariant[]>([])

  React.useEffect(() => {
    const token = accessToken()
    if (!token) return
    geoApi
      .fonts(token)
      .then(setFonts)
      .catch(() => setFonts([]))
  }, [accessToken])

  const current = value || "Default"

  return (
    <Select value={current} onValueChange={onChange}>
      {/* w-full keeps the trigger inside its grid cell; the primitive already
          line-clamps the value slot, so a long fancy-glyph font name truncates
          instead of bleeding into the "Button font" column. */}
      <SelectTrigger className="w-full">
        <SelectValue placeholder={t("presence.font.label")} />
      </SelectTrigger>
      <SelectContent>
        {fonts.map((f) => (
          <SelectItem key={f.id} value={f.id}>
            <span className="flex min-w-0 items-center gap-2">
              <span className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
                {f.num}
              </span>
              <span className="truncate">
                {f.id === "Default" ? f.name : applyFont(f.id, f.name)}
              </span>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
