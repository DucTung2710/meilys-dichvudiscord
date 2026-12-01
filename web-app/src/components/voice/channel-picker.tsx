import * as React from "react"
import { useTranslation } from "react-i18next"
import { ArrowRight } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { VoiceChannel } from "@/lib/api/voice"

const MANUAL_KEY = "__manual__"

export type ChannelPickerProps = {
  channels: VoiceChannel[] | null
  loading: boolean
  disabled: boolean
  onOpen: () => void
  onConnect: (channelId: string) => void
  currentChannelId: string | null
}

export function ChannelPicker({
  channels,
  loading,
  disabled,
  onOpen,
  onConnect,
  currentChannelId,
}: ChannelPickerProps) {
  const { t } = useTranslation()
  const [selectValue, setSelectValue] = React.useState<string>("")
  const [manualId, setManualId] = React.useState<string>("")

  const resolvedId = React.useMemo(() => {
    if (selectValue === MANUAL_KEY) return manualId.trim()
    return selectValue
  }, [selectValue, manualId])

  const canConnect = resolvedId.length > 0 && !disabled

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <div className="flex-1">
          <Select
            value={selectValue}
            onValueChange={setSelectValue}
            onOpenChange={(open) => {
              if (open && !channels && !loading) onOpen()
            }}
            disabled={disabled}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder={t("voiceCamping.channelPicker.placeholder")} />
            </SelectTrigger>
            <SelectContent>
              {loading ? (
                <SelectItem value="__loading__" disabled>
                  {t("voiceCamping.channelPicker.loading")}
                </SelectItem>
              ) : channels && channels.length > 0 ? (
                channels.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    # {c.name}
                    {/* TODO: fix current state */}
                    {currentChannelId === c.id ? "" : ""} 
                  </SelectItem>
                ))
              ) : (
                <SelectItem value="__empty__" disabled>
                  {t("voiceCamping.channelPicker.noChannels")}
                </SelectItem>
              )}
              <SelectItem value={MANUAL_KEY}>
                {t("voiceCamping.channelPicker.manualEntry")}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button
          type="button"
          onClick={() => resolvedId && onConnect(resolvedId)}
          disabled={!canConnect}
          className="gap-1"
        >
          {t("voiceCamping.channelPicker.connect")}
          <ArrowRight className="size-4" />
        </Button>
      </div>
      {selectValue === MANUAL_KEY ? (
        <Input
          value={manualId}
          onChange={(e) => setManualId(e.target.value)}
          placeholder={t("voiceCamping.channelPicker.manualIdPlaceholder")}
          disabled={disabled}
          className="font-mono"
        />
      ) : (
        <p className="text-xs text-muted-foreground">
          {t("voiceCamping.channelPicker.helpText")}
        </p>
      )}
    </div>
  )
}
