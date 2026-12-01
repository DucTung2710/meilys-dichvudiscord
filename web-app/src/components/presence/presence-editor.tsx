import * as React from "react"
import { Trash2 } from "lucide-react"
import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import {
  RichForm,
  RICH_DEFAULT,
  type RichFormValue,
} from "@/components/presence/rich-form"
import {
  StatusForm,
  STATUS_DEFAULT,
  type StatusFormValue,
} from "@/components/presence/status-form"
import {
  richFromDict,
  richToDict,
  spotifyTrackId,
  statusFromDict,
  statusToDict,
} from "@/components/presence/serializers"
import type { PresenceConfig, PresenceKind } from "@/lib/api/presence"

export type EditorSelection =
  | { kind: PresenceKind; mode: "create" }
  | { kind: PresenceKind; mode: "edit"; config: PresenceConfig }
  | null

interface Props {
  selection: EditorSelection
  saving: boolean
  onSave: (kind: PresenceKind, name: string, data: object, configId: number | null) => Promise<void> | void
  onDelete: (kind: PresenceKind, configId: number) => Promise<void> | void
  onCancel: () => void
  onSetStatic: (kind: PresenceKind, configId: number) => void
  isStatic: boolean
  onRichFormChange?: (form: RichFormValue | null) => void
}

export function PresenceEditor({
  selection,
  saving,
  onSave,
  onDelete,
  onCancel,
  onSetStatic,
  isStatic,
  onRichFormChange,
}: Props) {
  const { t } = useTranslation()
  if (!selection) {
    return (
      <div className="flex h-full min-h-[360px] items-center justify-center rounded-xl border border-dashed border-muted-foreground/40 bg-card/30 p-8 text-center">
        <p className="text-sm text-muted-foreground">
          {t("presence.editor.placeholder")}
        </p>
      </div>
    )
  }
  return (
    <div className="flex h-full flex-col gap-4 rounded-xl border bg-card/40 p-4">
      <Header
        selection={selection}
        isStatic={isStatic}
        onSetStatic={onSetStatic}
      />
      <Separator />
      <div className="flex-1 overflow-y-auto pr-1 scrollbar-fancy">
        {selection.kind === "rich" ? (
          <RichEditorBody
            initial={
              selection.mode === "edit"
                ? richFromDict(selection.config.data, selection.config.name)
                : RICH_DEFAULT
            }
            saving={saving}
            onCancel={onCancel}
            onSave={(form) =>
              onSave(
                "rich",
                form.name,
                richToDict(form),
                selection.mode === "edit" ? selection.config.id : null,
              )
            }
            onDelete={
              selection.mode === "edit"
                ? () => onDelete("rich", selection.config.id)
                : undefined
            }
            onFormChange={onRichFormChange}
          />
        ) : (
          <StatusEditorBody
            initial={
              selection.mode === "edit"
                ? statusFromDict(selection.config.data, selection.config.name)
                : STATUS_DEFAULT
            }
            saving={saving}
            onCancel={onCancel}
            onSave={(f) => onSave("status", f.name, statusToDict(f), selection.mode === "edit" ? selection.config.id : null)}
            onDelete={
              selection.mode === "edit"
                ? () => onDelete("status", selection.config.id)
                : undefined
            }
          />
        )}
      </div>
    </div>
  )
}

function Header({
  selection,
  isStatic,
  onSetStatic,
}: {
  selection: NonNullable<EditorSelection>
  isStatic: boolean
  onSetStatic: (kind: PresenceKind, configId: number) => void
}) {
  const { t } = useTranslation()
  const kindLabel = selection.kind === "rich" ? t("presence.editor.richPresence") : t("presence.editor.customStatus")
  const title =
    selection.mode === "edit"
      ? t("presence.editor.editingTitle", { kind: kindLabel, name: selection.config.name || t("presence.grid.untitled") })
      : t("presence.editor.newTitle", { kind: kindLabel })
  return (
    <div
      data-tour="rpc-editor-head"
      className="flex items-center justify-between gap-2"
    >
      <h3 className="truncate text-sm font-semibold">{title}</h3>
      {selection.mode === "edit" && (
        <Button
          type="button"
          variant={isStatic ? "secondary" : "outline"}
          size="sm"
          onClick={() => onSetStatic(selection.kind, selection.config.id)}
          disabled={isStatic}
        >
          {t(`presence.editor.static.${isStatic ? 'current' : 'set'}.${selection.kind}`)}
        </Button>
      )}
    </div>
  )
}

function RichEditorBody({
  initial,
  saving,
  onSave,
  onCancel,
  onDelete,
  onFormChange,
}: {
  initial: RichFormValue
  saving: boolean
  onSave: (form: RichFormValue) => void
  onCancel: () => void
  onDelete?: () => void
  onFormChange?: (form: RichFormValue | null) => void
}) {
  const [form, setForm] = React.useState<RichFormValue>(initial)
  const initialKey = React.useMemo(() => JSON.stringify(initial), [initial])
  React.useEffect(() => setForm(initial), [initialKey])
  const changeRef = React.useRef(onFormChange)
  React.useEffect(() => {
    changeRef.current = onFormChange
  })
  React.useEffect(() => {
    changeRef.current?.(form)
  }, [form])
  React.useEffect(() => () => changeRef.current?.(null), [])

  const canSave = React.useMemo(() => {
    if (form.name.trim().length === 0) return false
    if (form.party_size === 1 && form.party_max === 1) {
      if (form.state.trim().length === 0) return false
    }
    // Spotify listen requires a valid track link before it can be saved.
    if (
      form.type === 2 &&
      form.listen_platform === "spotify" &&
      spotifyTrackId(form.spotify_url) === ""
    ) {
      return false
    }
    return true
  }, [form])

  return (
    <div className="flex flex-col gap-4">
      <RichForm value={form} onChange={setForm} />
      <FormActions
        saving={saving}
        onSave={() => onSave(form)}
        onCancel={onCancel}
        onDelete={onDelete}
        canSave={canSave}
      />
    </div>
  )
}

function StatusEditorBody({
  initial,
  saving,
  onSave,
  onCancel,
  onDelete,
}: {
  initial: StatusFormValue
  saving: boolean
  onSave: (form: StatusFormValue) => void
  onCancel: () => void
  onDelete?: () => void
}) {
  const [form, setForm] = React.useState<StatusFormValue>(initial)
  React.useEffect(() => setForm(initial), [initial])
  return (
    <div className="flex flex-col gap-4">
      <StatusForm value={form} onChange={setForm} />
      <FormActions
        saving={saving}
        onSave={() => onSave(form)}
        onCancel={onCancel}
        onDelete={onDelete}
        canSave={form.name.trim().length > 0 && form.state.trim().length > 0}
      />
    </div>
  )
}

function FormActions({
  saving,
  onSave,
  onCancel,
  onDelete,
  canSave,
}: {
  saving: boolean
  onSave: () => void
  onCancel: () => void
  onDelete?: () => void
  canSave: boolean
}) {
  const { t } = useTranslation()
  return (
    <div className="flex items-center gap-2 border-t pt-3">
      {onDelete && (
        <Button
          type="button"
          variant="destructive"
          size="sm"
          onClick={onDelete}
          disabled={saving}
        >
          <Trash2 className="mr-1 size-4" />
          {t("presence.editor.delete")}
        </Button>
      )}
      <div className="ml-auto flex gap-2">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={saving}>
          {t("presence.editor.cancel")}
        </Button>
        <Button type="button" onClick={onSave} disabled={saving || !canSave}>
          {saving ? t("presence.editor.saving") : t("presence.editor.save")}
        </Button>
      </div>
    </div>
  )
}