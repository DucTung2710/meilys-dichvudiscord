import { useTranslation } from "react-i18next"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { FontSelect } from "@/components/presence/font-select"

export interface StatusFormValue {
  name: string
  font: string
  state: string
  emoji: string
  status: "online" | "idle" | "dnd" | "invisible"
}

export const STATUS_DEFAULT: StatusFormValue = {
  name: "",
  font: "Default",
  state: "",
  emoji: "",
  status: "online",
}

interface Props {
  value: StatusFormValue
  onChange: (next: StatusFormValue) => void
}

export function StatusForm({ value, onChange }: Props) {
  const { t } = useTranslation()
  const patch = (p: Partial<StatusFormValue>) => onChange({ ...value, ...p })
  return (
    <div className="flex flex-col gap-3">
      <Field label={t("presence.font.label")}>
        <FontSelect value={value.font} onChange={(font) => patch({ font })} />
      </Field>
      <Field label={t("presence.statusForm.configName")}>
        <Input
          maxLength={32}
          value={value.name}
          onChange={(e) => patch({ name: e.target.value })}
          placeholder={t("presence.statusForm.configNamePlaceholder")}
        />
      </Field>
      <Field label={t("presence.statusForm.statusText")}>
        <Input
          maxLength={128}
          value={value.state}
          onChange={(e) => patch({ state: e.target.value })}
          placeholder={t("presence.statusForm.statusTextPlaceholder")}
        />
      </Field>
      <Field
        label={t("presence.statusForm.emoji")}
        hint={t("presence.statusForm.emojiHint")}
      >
        <Input
          maxLength={60}
          value={value.emoji}
          onChange={(e) => patch({ emoji: e.target.value })}
          placeholder={t("presence.statusForm.emojiPlaceholder")}
        />
      </Field>
      <Field label={t("presence.statusForm.onlineStatus")}>
        <Select
          value={value.status}
          onValueChange={(v) => patch({ status: v as StatusFormValue["status"] })}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="online">{t("presence.statusForm.statuses.online")}</SelectItem>
            <SelectItem value="idle">{t("presence.statusForm.statuses.idle")}</SelectItem>
            <SelectItem value="dnd">{t("presence.statusForm.statuses.dnd")}</SelectItem>
            <SelectItem value="invisible">{t("presence.statusForm.statuses.invisible")}</SelectItem>
          </SelectContent>
        </Select>
      </Field>
    </div>
  )
}

function Field({
  label,
  hint,
  children,
}: {
  label: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      {children}
      {hint && <span className="text-[11px] text-muted-foreground/80">{hint}</span>}
    </div>
  )
}