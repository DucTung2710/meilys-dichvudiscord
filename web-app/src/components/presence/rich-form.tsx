import * as React from "react"
import { useTranslation } from "react-i18next"

import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { UrlInput } from "@/components/presence/url-input"
import { FontSelect } from "@/components/presence/font-select"
import { Switch } from "@/components/ui/switch"
import { DateTimePicker } from "@/components/presence/date-time-picker"
import { Info, Loader2, UploadCloud } from "lucide-react"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import { ImageUploadCropDialog } from "@/components/presence/image-upload-crop-dialog"
import { useAuth } from "@/lib/auth/context"
import { presenceSourceForScope } from "@/lib/presence-source"
import { useScope } from "@/lib/scope/scope-context"

export type Platform = "none" | "twitch" | "youtube"

export const PLATFORM_URLS: Record<Exclude<Platform, "none">, string> = {
  twitch: "https://www.twitch.tv/",
  youtube: "https://youtube.com/",
}

// Console badge shown on "Playing" activities. Serialized to the activity's
// `platform` field (Discord's ActivityPlatform values); "none" omits it.
export type GamePlatform = "none" | "meta_quest" | "ps5" | "xbox"

export const GAME_PLATFORM_VALUES: Exclude<GamePlatform, "none">[] = [
  "meta_quest",
  "ps5",
  "xbox",
]

// Music service badge shown on "Listening" activities. "spotify" forces the
// activity name to "Spotify" (header → "Listening to Spotify") and turns the
// pasted link into a "Listen on Spotify" button; "none" is a free-text listen.
export type ListenPlatform = "none" | "spotify"

// Platform badge shown on "Watching" activities. Serialized to the activity's
// `platform` field (header → "Watching on Meta Quest"); "none" omits it.
export type WatchPlatform = "none" | "meta_quest" | "youtube"

export const WATCH_PLATFORM_VALUES: Exclude<WatchPlatform, "none">[] = [
  "meta_quest",
  "youtube",
]

export type ActivityType = 0 | 1 | 2 | 3 | 5

export const ACTIVITY_OPTIONS: {
  value: ActivityType
  label: string
  verb: string
}[] = [
  { value: 0, label: "Playing", verb: "Playing" },
  { value: 1, label: "Streaming", verb: "Streaming" },
  { value: 2, label: "Listening", verb: "Listening to" },
  { value: 3, label: "Watching", verb: "Watching" },
  { value: 5, label: "Competing", verb: "Competing in" },
]

export interface RichFormValue {
  name: string
  font: string
  font_button: string
  type: ActivityType
  activity_name: string
  platform: Platform
  game_platform: GamePlatform
  watch_platform: WatchPlatform
  listen_platform: ListenPlatform
  spotify_url: string
  details: string
  details_url: string
  state: string
  state_url: string
  large_image: string
  large_text: string
  large_url: string
  small_image: string
  small_text: string
  small_url: string
  button1_label: string
  button1_url: string
  button2_label: string
  button2_url: string
  start_ms: number | null
  end_ms: number | null
  repeat: boolean
  party_size: number | null
  party_max: number | null
}

export const RICH_DEFAULT: RichFormValue = {
  name: "",
  font: "Default",
  font_button: "Default",
  type: 1,
  activity_name: "",
  platform: "twitch",
  game_platform: "none",
  watch_platform: "none",
  listen_platform: "none",
  spotify_url: "",
  details: "",
  details_url: "",
  state: "",
  state_url: "",
  large_image: "",
  large_text: "",
  large_url: "",
  small_image: "",
  small_text: "",
  small_url: "",
  button1_label: "",
  button1_url: "",
  button2_label: "",
  button2_url: "",
  start_ms: null,
  end_ms: null,
  repeat: false,
  party_size: null,
  party_max: null,
}

interface Props {
  value: RichFormValue
  onChange: (next: RichFormValue) => void
}

export function RichForm({ value, onChange }: Props) {
  const { t } = useTranslation()
  const { accessToken } = useAuth()
  const scope = useScope()
  const src = React.useMemo(() => presenceSourceForScope(scope), [scope])
  const patch = (p: Partial<RichFormValue>) => onChange({ ...value, ...p })

  const [spotifyLoading, setSpotifyLoading] = React.useState(false)
  const lastFetchedUrl = React.useRef<string>("")

  // Fetch track metadata from Spotify's embed page (via the backend proxy) and
  // fill the activity so the spoofed card shows the real title/artist/cover and
  // a live progress bar sized to the track's duration.
  const fetchSpotify = React.useCallback(
    async (url: string) => {
      const token = accessToken()
      if (!token) return
      const trimmed = url.trim()
      if (!trimmed || trimmed === lastFetchedUrl.current) return
      lastFetchedUrl.current = trimmed
      setSpotifyLoading(true)
      try {
        const track = await src.spotifyLookup(token, trimmed)
        const now = Date.now()
        onChange({
          ...value,
          spotify_url: `https://open.spotify.com/track/${track.track_id}`,
          activity_name: "Spotify",
          details: track.name,
          state: track.artist,
          large_image: track.image ?? value.large_image,
          large_text: track.name,
          start_ms: now,
          end_ms: track.duration_ms > 0 ? now + track.duration_ms : null,
        })
      } catch {
        lastFetchedUrl.current = ""
        toast.error(
          t("presence.richForm.spotifyFetchError", {
            defaultValue: "Couldn't fetch that Spotify track.",
          })
        )
      } finally {
        setSpotifyLoading(false)
      }
    },
    [accessToken, src, onChange, value, t]
  )

  const [cropFile, setCropFile] = React.useState<File | null>(null)
  const [cropDialogOpen, setCropDialogOpen] = React.useState(false)
  const [activeImageField, setActiveImageField] = React.useState<
    "large" | "small" | null
  >(null)

  const largeInputRef = React.useRef<HTMLInputElement | null>(null)
  const smallInputRef = React.useRef<HTMLInputElement | null>(null)

  const handleFileChange =
    (field: "large" | "small") => (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (file) {
        if (file.size > 1_048_576) {
          toast.error(
            t("assets.errors.tooLarge", {
              defaultValue: "Image too large. Max 1 MB.",
            })
          )
          return
        }
        if (!file.type.startsWith("image/")) {
          toast.error(
            t("assets.errors.invalidImage", {
              defaultValue: "Only PNG, JPEG, WebP, or GIF images are allowed.",
            })
          )
          return
        }
        setActiveImageField(field)
        setCropFile(file)
        setCropDialogOpen(true)
      }
      e.target.value = ""
    }

  const handleCropSuccess = (url: string) => {
    if (activeImageField === "large") {
      patch({ large_image: url })
    } else if (activeImageField === "small") {
      patch({ small_image: url })
    }
  }

  const hasDetails = value.details.trim().length > 0
  const hasState = value.state.trim().length > 0
  const hasLargeImage = value.large_image.trim().length > 0
  const hasSmallImage = value.small_image.trim().length > 0
  const hasBtn1 = value.button1_label.trim().length > 0
  // Streaming without a URL: Discord's popup only has two body lines. The
  // serializer uses `activity_name` for the first and the form's `details`
  // input for the second — leaving no slot for `state`, so we hide it.
  const streamingNoUrl = value.type === 1 && value.platform === "none"
  const spotifyListening = value.type === 2 && value.listen_platform === "spotify"

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-3">
        <div className="min-w-0 flex-1">
          <Field label={t("presence.font.label")}>
            <FontSelect value={value.font} onChange={(font) => patch({ font })} />
          </Field>
        </div>
        <div className="min-w-0 flex-1">
          <Field label={t("presence.font.buttonLabel")}>
            <FontSelect
              value={value.font_button}
              onChange={(font_button) => patch({ font_button })}
            />
          </Field>
        </div>
      </div>
      <Field label={t("presence.richForm.configName")}>
        <Input
          maxLength={32}
          value={value.name}
          onChange={(e) => patch({ name: e.target.value })}
          placeholder={t("presence.richForm.configNamePlaceholder")}
        />
      </Field>
      <div
        className={cn(
          "grid gap-3",
          (value.type === 0 ||
            value.type === 1 ||
            value.type === 2 ||
            value.type === 3) &&
            "sm:grid-cols-2"
        )}
      >
        <Field label={t("presence.richForm.activityType")}>
          <Select
            value={String(value.type)}
            onValueChange={(v) => patch({ type: Number(v) as ActivityType })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ACTIVITY_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={String(opt.value)}>
                  {t(`presence.activityOptions.${opt.value}.label`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        {value.type === 1 && (
          <Field label={t("presence.richForm.streamPlatform")}>
            <Select
              value={value.platform}
              onValueChange={(v) => patch({ platform: v as Platform })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">
                  {t("presence.richForm.noneNoUrl")}
                </SelectItem>
                <SelectItem value="twitch">
                  {t("presence.richForm.twitch")}
                </SelectItem>
                <SelectItem value="youtube">
                  {t("presence.richForm.youtube")}
                </SelectItem>
              </SelectContent>
            </Select>
          </Field>
        )}
        {value.type === 0 && (
          <Field label={t("presence.richForm.gamePlatform")}>
            <Select
              value={value.game_platform}
              onValueChange={(v) =>
                patch({ game_platform: v as GamePlatform })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">
                  {t("presence.richForm.gamePlatformNone")}
                </SelectItem>
                {GAME_PLATFORM_VALUES.map((p) => (
                  <SelectItem key={p} value={p}>
                    {t(`presence.richForm.gamePlatformOptions.${p}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}
        {value.type === 2 && (
          <Field label={t("presence.richForm.listenPlatform")}>
            <Select
              value={value.listen_platform}
              onValueChange={(v) =>
                patch({
                  listen_platform: v as ListenPlatform,
                  ...(v === "spotify" ? { activity_name: "Spotify" } : {}),
                })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">
                  {t("presence.richForm.listenPlatformNone")}
                </SelectItem>
                <SelectItem value="spotify">
                  {t("presence.richForm.listenPlatformSpotify")}
                </SelectItem>
              </SelectContent>
            </Select>
          </Field>
        )}
        {value.type === 3 && (
          <Field label={t("presence.richForm.watchPlatform")}>
            <Select
              value={value.watch_platform}
              onValueChange={(v) =>
                patch({
                  watch_platform: v as WatchPlatform,
                  // YouTube forces the activity name (→ "Watching YouTube"); it's
                  // not a badge. Meta Quest is a badge and keeps the free name.
                  ...(v === "youtube" ? { activity_name: "YouTube" } : {}),
                })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">
                  {t("presence.richForm.watchPlatformNone")}
                </SelectItem>
                {WATCH_PLATFORM_VALUES.map((p) => (
                  <SelectItem key={p} value={p}>
                    {t(`presence.richForm.watchPlatformOptions.${p}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}
      </div>
      <div className="flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-[11px] text-amber-200/90">
        <Info className="mt-[1px] size-3.5 shrink-0" />
        <span>{t("presence.richForm.streamingTip")}</span>
      </div>

      {value.type === 1 && (
        <>
          {value.platform === "none" ? (
            <Field
              label={t("presence.richForm.activityName")}
              hint={t("presence.richForm.activityNameHint", {
                defaultValue: `Shown as "Streaming <name>" in Discord`,
              })}
            >
              <Input
                value={value.activity_name}
                onChange={(e) => patch({ activity_name: e.target.value })}
                maxLength={128}
                placeholder={t("presence.richForm.justChattingPlaceholder")}
              />
            </Field>
          ) : (
            <Field label={t("presence.richForm.streamUrl")}>
              <Input value={PLATFORM_URLS[value.platform]} disabled />
            </Field>
          )}
        </>
      )}
      {value.type === 2 && value.listen_platform === "spotify" && (
        <Field
          label={t("presence.richForm.spotifyUrl")}
          hint={t("presence.richForm.spotifyUrlHint")}
        >
          <div className="flex gap-2">
            <UrlInput
              className="flex-1"
              maxLength={512}
              value={value.spotify_url}
              onChange={(v) => patch({ spotify_url: v })}
              onBlur={() => fetchSpotify(value.spotify_url)}
              placeholder="https://open.spotify.com/track/..."
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="shrink-0 cursor-pointer"
              title={t("presence.richForm.spotifyFetch", {
                defaultValue: "Fetch track",
              })}
              disabled={spotifyLoading || !value.spotify_url.trim()}
              onClick={() => {
                lastFetchedUrl.current = ""
                void fetchSpotify(value.spotify_url)
              }}
            >
              {spotifyLoading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <UploadCloud className="size-4 rotate-180" />
              )}
            </Button>
          </div>
        </Field>
      )}
      {value.type !== 1 &&
        !(value.type === 2 && value.listen_platform === "spotify") &&
        !(value.type === 3 && value.watch_platform === "youtube") && (
          <Field
            label={t("presence.richForm.activityName")}
            hint={t("presence.richForm.activityNameTypeHint", {
              defaultValue: `Shown as "${t(
                `presence.activityOptions.${value.type}.verb`,
                {
                  defaultValue: ACTIVITY_OPTIONS.find(
                    (o) => o.value === value.type
                  )?.verb,
                }
              )} <name>" in Discord`,
            })}
          >
            <Input
              value={value.activity_name}
              onChange={(e) => patch({ activity_name: e.target.value })}
              maxLength={128}
              placeholder={t("presence.richForm.minecraftPlaceholder")}
            />
          </Field>
        )}

      <Field label={t("presence.richForm.detailsLine1")}>
        <Input
          value={value.details}
          onChange={(e) => patch({ details: e.target.value })}
          maxLength={128}
          placeholder={t("presence.richForm.optionalPlaceholder")}
        />
      </Field>
      {hasDetails && (
        <Field label={t("presence.richForm.detailsUrl")}>
          <UrlInput
            maxLength={512}
            value={value.details_url}
            onChange={(v) => patch({ details_url: v })}
          />
        </Field>
      )}

      {!streamingNoUrl && (
        <>
          <Field label={t("presence.richForm.stateLine2")}>
            <Input
              value={value.state}
              onChange={(e) => patch({ state: e.target.value })}
              maxLength={64}
              placeholder={t("presence.richForm.optionalPlaceholder")}
            />
          </Field>
          {hasState && (
            <Field label={t("presence.richForm.stateUrl")}>
              <UrlInput
                maxLength={512}
                value={value.state_url}
                onChange={(v) => patch({ state_url: v })}
              />
            </Field>
          )}
        </>
      )}

      <Divider label={t("presence.richForm.largeImage")} />
      <Field label={t("presence.richForm.largeImageUrl")}>
        <div className="flex gap-2">
          <UrlInput
            className="flex-1"
            maxLength={256}
            allowHttp
            value={value.large_image}
            onChange={(v) => patch({ large_image: v })}
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="shrink-0 cursor-pointer"
            title={t("assets.upload.button", { defaultValue: "Upload image" })}
            onClick={() => largeInputRef.current?.click()}
          >
            <UploadCloud className="size-4" />
          </Button>
        </div>
        <input
          ref={largeInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={handleFileChange("large")}
          className="hidden"
        />
      </Field>
      {hasLargeImage && (
        <>
          <Field label={t("presence.richForm.largeImageHover")}>
            <Input
              value={value.large_text}
              onChange={(e) => patch({ large_text: e.target.value })}
              maxLength={64}
              placeholder={t("presence.richForm.optionalPlaceholder")}
            />
          </Field>
          <Field label={t("presence.richForm.largeImageLink")}>
            <UrlInput
              maxLength={512}
              value={value.large_url}
              onChange={(v) => patch({ large_url: v })}
            />
          </Field>
        </>
      )}

      <Divider label={t("presence.richForm.smallImage")} />
      <Field label={t("presence.richForm.smallImageUrl")}>
        <div className="flex gap-2">
          <UrlInput
            className="flex-1"
            maxLength={256}
            allowHttp
            value={value.small_image}
            onChange={(v) => patch({ small_image: v })}
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="shrink-0 cursor-pointer"
            title={t("assets.upload.button", { defaultValue: "Upload image" })}
            onClick={() => smallInputRef.current?.click()}
          >
            <UploadCloud className="size-4" />
          </Button>
        </div>
        <input
          ref={smallInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={handleFileChange("small")}
          className="hidden"
        />
      </Field>
      {hasSmallImage && (
        <>
          <Field label={t("presence.richForm.smallImageHover")}>
            <Input
              value={value.small_text}
              onChange={(e) => patch({ small_text: e.target.value })}
              maxLength={128}
              placeholder={t("presence.richForm.optionalPlaceholder")}
            />
          </Field>
          <Field label={t("presence.richForm.smallImageLink")}>
            <UrlInput
              maxLength={512}
              value={value.small_url}
              onChange={(v) => patch({ small_url: v })}
            />
          </Field>
        </>
      )}

      {!spotifyListening && (
        <>
          <Divider label={t("presence.richForm.buttons")} />
          <ButtonRow
            index={1}
            label={value.button1_label}
            url={value.button1_url}
            onLabel={(v) => patch({ button1_label: v })}
            onUrl={(v) => patch({ button1_url: v })}
          />
          {hasBtn1 && (
            <ButtonRow
              index={2}
              label={value.button2_label}
              url={value.button2_url}
              onLabel={(v) => patch({ button2_label: v })}
              onUrl={(v) => patch({ button2_url: v })}
            />
          )}
        </>
      )}

      {value.type !== 1 && (
        <>
          <Divider label={t("presence.richForm.timestamps")} />
          <Field label={t("presence.richForm.start")}>
            <DateTimePicker
              value={value.start_ms}
              onChange={(v) => patch({ start_ms: v })}
              placeholder={t("presence.richForm.startPlaceholder")}
            />
          </Field>
          <Field label={t("presence.richForm.end")}>
            <DateTimePicker
              value={value.end_ms}
              onChange={(v) => patch({ end_ms: v })}
              placeholder={t("presence.richForm.endPlaceholder")}
            />
          </Field>
          {(value.type === 2 || value.type === 3) &&
            value.start_ms !== null &&
            value.end_ms !== null && (
              <div className="flex items-center justify-between gap-3 rounded-md border bg-card/40 px-3 py-2">
                <div className="flex flex-col">
                  <span className="text-xs text-foreground">
                    {t("presence.richForm.repeat")}
                  </span>
                  <span className="text-[11px] text-muted-foreground/80">
                    {t("presence.richForm.repeatHint")}
                  </span>
                </div>
                <Switch
                  checked={value.repeat}
                  onCheckedChange={(v) => patch({ repeat: v })}
                />
              </div>
            )}

          <Divider label={t("presence.richForm.party")} />
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("presence.richForm.currentSize")}>
              <Input
                type="number"
                min={0}
                value={value.party_size ?? ""}
                onChange={(e) => {
                  const val = e.target.value
                  patch({
                    party_size:
                      val === "" ? null : Math.max(0, parseInt(val, 10)),
                  })
                }}
                placeholder={t("presence.richForm.optionalPlaceholder")}
              />
            </Field>
            <Field label={t("presence.richForm.maxSize")}>
              <Input
                type="number"
                min={0}
                value={value.party_max ?? ""}
                onChange={(e) => {
                  const val = e.target.value
                  patch({
                    party_max:
                      val === "" ? null : Math.max(0, parseInt(val, 10)),
                  })
                }}
                placeholder={t("presence.richForm.optionalPlaceholder")}
              />
            </Field>
            {value.party_size === 1 &&
              value.party_max === 1 &&
              value.state.trim().length === 0 && (
                <div className="col-span-2 flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-[11px] text-destructive">
                  <Info className="mt-[1px] size-3.5 shrink-0" />
                  <span>{t("presence.richForm.partyStateWarning")}</span>
                </div>
              )}
          </div>
        </>
      )}
      <ImageUploadCropDialog
        open={cropDialogOpen}
        onOpenChange={setCropDialogOpen}
        file={cropFile}
        onSuccess={handleCropSuccess}
      />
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
      {hint && (
        <span className="text-[11px] text-muted-foreground/80">{hint}</span>
      )}
    </div>
  )
}

function Divider({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2 pt-2">
      <div className="h-px flex-1 bg-border" />
      <span className="text-[11px] tracking-wide text-muted-foreground/70 uppercase">
        {label}
      </span>
      <div className="h-px flex-1 bg-border" />
    </div>
  )
}

function ButtonRow({
  index,
  label,
  url,
  onLabel,
  onUrl,
}: {
  index: number
  label: string
  url: string
  onLabel: (v: string) => void
  onUrl: (v: string) => void
}) {
  const { t } = useTranslation()
  const hasLabel = label.trim().length > 0
  return (
    <div className="grid gap-2 sm:grid-cols-[1fr_2fr]">
      <Input
        value={label}
        onChange={(e) => onLabel(e.target.value)}
        placeholder={t("presence.richForm.buttonPlaceholder", { index })}
        maxLength={32}
      />
      {hasLabel && <UrlInput maxLength={512} value={url} onChange={onUrl} />}
    </div>
  )
}
