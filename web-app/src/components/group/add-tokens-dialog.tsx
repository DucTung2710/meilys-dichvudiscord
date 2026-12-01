import * as React from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { AlertCircle, CheckCircle2, Loader2, Upload, X } from "lucide-react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import { ApiError } from "@/lib/api/client"
import {
  groupApi,
  livenessAuthFrame,
  livenessWsUrl,
  type LivenessFrame,
} from "@/lib/api/group"
import {
  isStructurallyValidToken,
  sampleTokenPlaceholder,
} from "@/lib/discord-token"
import { avatarSrcPair } from "@/lib/discord-avatar"
import { useAuth } from "@/lib/auth/context"

type Phase = "input" | "adding" | "checking" | "done"

type LiveRow = {
  member_id: number
  discord_id: string
  status: "pending" | "alive" | "dead" | "error"
  username: string | null
  avatar: string | null
}


/** Split raw pasted / uploaded text into candidate tokens: one per line,
 *  whitespace and blank lines stripped. UX-only cleanup — backend re-parses. */
function splitTokens(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
}

export function AddTokensDialog({
  open,
  onOpenChange,
  groupId,
  onAdded,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  groupId: number
  onAdded: () => void
}) {
  const { t } = useTranslation()
  const { accessToken } = useAuth()
  const [phase, setPhase] = React.useState<Phase>("input")
  const [text, setText] = React.useState("")
  // File content is kept OUT of `text` so the paste box never flashes the
  // uploaded tokens during the collapse transition.
  const [fileName, setFileName] = React.useState<string | null>(null)
  const [fileContent, setFileContent] = React.useState("")
  const [dragOver, setDragOver] = React.useState(false)
  const [rows, setRows] = React.useState<LiveRow[]>([])
  const [summary, setSummary] = React.useState<{ alive: number; dead: number } | null>(null)
  const [rejectedRows, setRejectedRows] = React.useState<
    { index: number; discord_id?: string; reason: string }[]
  >([])
  const wsRef = React.useRef<WebSocket | null>(null)
  const fileRef = React.useRef<HTMLInputElement | null>(null)
  // A dynamic placeholder built from the current timestamp so the paste box
  // shows the *shape* of a token's leading segment without any real token.
  const [placeholder, setPlaceholder] = React.useState("")

  // Regenerate the sample placeholder each time the dialog opens. Date.now is
  // impure so it lives in an effect, not in render.
  React.useEffect(() => {
    if (open) setPlaceholder(sampleTokenPlaceholder(Date.now()))
  }, [open])

  // The WS URL is now built async (it awaits `buildWsAuthQuery`). Bumping this
  // token invalidates any in-flight open so a dialog close/reopen during the
  // await can't leave an orphan socket behind.
  const wsTokenRef = React.useRef(0)

  const closeWs = React.useCallback(() => {
    wsTokenRef.current++
    if (wsRef.current) {
      wsRef.current.onmessage = null
      wsRef.current.onerror = null
      wsRef.current.onclose = null
      try {
        wsRef.current.close()
      } catch {
        /* ignore */
      }
      wsRef.current = null
    }
  }, [])

  React.useEffect(() => {
    if (open) return
    closeWs()
    setPhase("input")
    setText("")
    setFileName(null)
    setFileContent("")
    setDragOver(false)
    setRows([])
    setSummary(null)
    setRejectedRows([])
  }, [open, closeWs])

  React.useEffect(() => () => closeWs(), [closeWs])

  // Which input the user has committed to. A file wins; else non-empty paste.
  const mode: "none" | "file" | "paste" =
    fileName !== null ? "file" : text.length > 0 ? "paste" : "none"

  const rawTokens = mode === "file" ? fileContent : text
  const candidates = React.useMemo(() => splitTokens(rawTokens), [rawTokens])
  const validCount = React.useMemo(
    () => candidates.filter(isStructurallyValidToken).length,
    [candidates],
  )
  const malformedCount = candidates.length - validCount

  const ingestFile = React.useCallback(async (file: File) => {
    const content = await file.text()
    setFileContent(content)
    setFileName(file.name)
    if (fileRef.current) fileRef.current.value = ""
  }, [])

  const handleFileInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) await ingestFile(file)
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file) await ingestFile(file)
  }

  const clearFile = () => {
    setFileName(null)
    setFileContent("")
  }

  // Open the liveness WS, send the auth frame first, then render each incoming
  // per-token frame. Mirrors the backend first-message handshake.
  const startLivenessCheck = React.useCallback(async () => {
    const at = accessToken()
    if (!at) return
    setPhase("checking")
    const token = ++wsTokenRef.current
    const url = await livenessWsUrl(groupId)
    // Dialog closed (or a newer check started) while the URL was being built.
    if (token !== wsTokenRef.current) return
    const ws = new WebSocket(url)
    wsRef.current = ws
    ws.onopen = () => ws.send(livenessAuthFrame(at))
    ws.onmessage = (ev) => {
      let frame: LivenessFrame
      try {
        frame = JSON.parse(ev.data as string)
      } catch {
        return
      }
      if ("error" in frame) {
        toast.error(frame.error.message)
        closeWs()
        setPhase("done")
        return
      }
      if ("done" in frame) {
        setSummary({ alive: frame.alive, dead: frame.dead })
        setPhase("done")
        closeWs()
        onAdded()
        return
      }
      setRows((prev) => {
        const next = [...prev]
        const i = next.findIndex((r) => r.member_id === frame.member_id)
        const updated: LiveRow = {
          member_id: frame.member_id,
          discord_id: frame.discord_id,
          status: frame.status,
          username: frame.username,
          avatar: frame.avatar,
        }
        if (i >= 0) next[i] = updated
        else next.push(updated)
        return next
      })
    }
    ws.onerror = () => {
      toast.error(t("group.addTokens.wsError"))
    }
    ws.onclose = () => {
      // If it closed before the terminal frame, land on done anyway.
      setPhase((p) => (p === "checking" ? "done" : p))
    }
  }, [accessToken, groupId, closeWs, onAdded, t])

  const submit = React.useCallback(async () => {
    const at = accessToken()
    if (!at) return
    const tokens = candidates
    if (tokens.length === 0) {
      onOpenChange(false)
      return
    }
    setPhase("adding")
    try {
      const out = await groupApi.addTokens(at, groupId, tokens)
      setRejectedRows(
        out.results
          .filter((r) => !r.accepted)
          .map((r) => ({
            index: r.index,
            discord_id: r.discord_id,
            reason: r.reason ?? "unknown",
          })),
      )
      onAdded()
      if (out.accepted === 0) {
        setPhase("done")
        setSummary({ alive: 0, dead: 0 })
        return
      }
      // Seed pending rows for accepted members, then open the liveness stream.
      const accepted = out.results.filter((r) => r.accepted)
      setRows(
        accepted.map((r) => ({
          member_id: r.member_id!,
          discord_id: r.discord_id ?? "",
          status: "pending",
          username: null,
          avatar: null,
        })),
      )
      await startLivenessCheck()
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : t("group.addTokens.addFailed"))
      setPhase("input")
    }
  }, [accessToken, candidates, groupId, onAdded, onOpenChange, startLivenessCheck, t])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("group.addTokens.title")}</DialogTitle>
          <DialogDescription>{t("group.addTokens.desc")}</DialogDescription>
        </DialogHeader>

        {phase === "input" && (
          <div className="flex flex-col gap-4">
            {/* Upload — hidden once the user starts pasting. */}
            <div
              className={cn(
                "flex flex-col gap-2 overflow-hidden transition-all duration-300",
                mode === "paste"
                  ? "max-h-0 opacity-0 pointer-events-none"
                  : "max-h-64 opacity-100",
              )}
            >
              <Label className="text-sm font-medium">
                <Upload className="mr-1 inline size-4" />
                {t("group.addTokens.uploadLabel")}
              </Label>
              {fileName ? (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-primary/40 bg-primary/5 px-3 py-3 text-sm">
                  <span className="truncate">{fileName}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-7 shrink-0"
                    onClick={clearFile}
                  >
                    <X className="size-4" />
                  </Button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault()
                    setDragOver(true)
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                  className={cn(
                    "flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed py-8 text-sm text-muted-foreground transition-colors",
                    dragOver
                      ? "border-primary bg-primary/5 text-primary"
                      : "border-muted-foreground/40 hover:border-primary/60 hover:text-primary",
                  )}
                >
                  <Upload className="size-6" />
                  {t("group.addTokens.uploadCta")}
                </button>
              )}
              <input
                ref={fileRef}
                type="file"
                accept=".txt,.bin,text/plain,application/octet-stream"
                onChange={handleFileInput}
                className="hidden"
              />
            </div>

            {/* OR divider — hidden once one input is chosen. */}
            <div
              className={cn(
                "flex items-center gap-3 overflow-hidden transition-all duration-300",
                mode === "none" ? "max-h-8 opacity-100" : "max-h-0 opacity-0",
              )}
            >
              <span className="h-px flex-1 bg-border" />
              <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {t("group.addTokens.or")}
              </span>
              <span className="h-px flex-1 bg-border" />
            </div>

            {/* Paste — hidden once a file is chosen. */}
            <div
              className={cn(
                "flex flex-col gap-2 overflow-hidden transition-all duration-300",
                mode === "file"
                  ? "max-h-0 opacity-0 pointer-events-none"
                  : "max-h-72 opacity-100",
              )}
            >
              <Label htmlFor="token-paste" className="text-sm font-medium">
                {t("group.addTokens.tokensLabel")}
              </Label>
              <Textarea
                id="token-paste"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={placeholder}
                spellCheck={false}
                autoComplete="off"
                className="min-h-40 font-mono text-xs"
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <TokenHint valid={validCount} malformed={malformedCount} />
              <div className="flex shrink-0 gap-2">
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                  {t("group.addTokens.cancel")}
                </Button>
                <Button type="button" onClick={submit} disabled={validCount === 0}>
                  {t("group.addTokens.import")}
                </Button>
              </div>
            </div>
          </div>
        )}

        {phase === "adding" && (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            {t("group.addTokens.adding")}
          </div>
        )}

        {(phase === "checking" || phase === "done") && (
          <div className="flex flex-col gap-2">
            <div className="max-h-72 overflow-y-auto rounded-lg border">
              {rows.map((r) => (
                <LivenessRow key={r.member_id} row={r} t={t} />
              ))}
              {rows.length === 0 && (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  {t("group.addTokens.noAccepted")}
                </p>
              )}
            </div>

            {phase === "done" && rejectedRows.length > 0 && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/5">
                <div className="border-b border-destructive/20 px-3 py-2 text-xs font-medium text-destructive">
                  {t("group.addTokens.rejectedTitle", { count: rejectedRows.length })}
                </div>
                <div className="max-h-40 overflow-y-auto">
                  {rejectedRows.map((r) => (
                    <div
                      key={r.index}
                      className="flex items-center justify-between gap-3 border-b border-destructive/10 px-3 py-1.5 text-xs last:border-b-0"
                    >
                      <span className="truncate font-mono text-muted-foreground">
                        {r.discord_id ?? t("group.addTokens.rejectRowLine", { index: r.index })}
                      </span>
                      <span className="shrink-0 text-destructive">
                        {t(`group.addTokens.reject.${r.reason}`, {
                          defaultValue: r.reason,
                        })}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {phase === "done" && (
              <div className="flex flex-col gap-3">
                <p className="text-sm text-muted-foreground">
                  {summary
                    ? t("group.addTokens.summary", {
                        alive: summary.alive,
                        dead: summary.dead,
                      })
                    : null}
                </p>
                <div className="flex justify-end">
                  <Button type="button" onClick={() => onOpenChange(false)}>
                    {t("group.addTokens.continue")}
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

function TokenHint({ valid, malformed }: { valid: number; malformed: number }) {
  const { t } = useTranslation()
  if (valid === 0 && malformed === 0) return <span className="text-xs" />
  return (
    <p className="text-xs text-muted-foreground">
      {t("group.addTokens.hintValid", { count: valid })}
      {malformed > 0 && (
        <span className="text-destructive">
          {" · "}
          {t("group.addTokens.hintMalformed", { count: malformed })}
        </span>
      )}
    </p>
  )
}

function LivenessRow({
  row,
  t,
}: {
  row: LiveRow
  t: (k: string, o?: Record<string, unknown>) => string
}) {
  const display = row.username ?? row.discord_id
  return (
    <div className="flex items-center gap-3 border-b px-3 py-2 last:border-b-0">
      {row.status === "alive" ? (
        <Avatar className="size-8 rounded-full">
          <AvatarImage {...avatarSrcPair(row.discord_id, row.avatar)} alt={display} />
          <AvatarFallback className="rounded-full text-xs">
            {display.slice(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>
      ) : (
        <div className="flex size-8 items-center justify-center">
          {row.status === "pending" && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
          {row.status === "dead" && <X className="size-4 text-destructive" />}
          {row.status === "error" && <AlertCircle className="size-4 text-amber-500" />}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium leading-tight">{display}</div>
        <div className="truncate text-xs text-muted-foreground">{row.discord_id}</div>
      </div>
      {row.status === "alive" && <CheckCircle2 className="size-4 text-emerald-500" />}
      {row.status === "dead" && (
        <span className="text-xs text-destructive">{t("group.addTokens.dead")}</span>
      )}
      {row.status === "error" && (
        <span className="text-xs text-amber-500">{t("group.addTokens.errored")}</span>
      )}
    </div>
  )
}

export default AddTokensDialog
