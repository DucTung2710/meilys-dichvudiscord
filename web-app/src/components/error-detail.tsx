import { ApiError, CfRejectedError } from "@/lib/api/client"
import { cn } from "@/lib/utils"

type Row = { label: string; value: string; mono?: boolean }

function rowsFor(e: unknown): { title: string; rows: Row[] } | null {
  if (e instanceof ApiError) {
    const rows: Row[] = []
    if (e.method || e.path) rows.push({ label: "Request", value: `${e.method ?? "?"} ${e.path ?? "?"}`, mono: true })
    rows.push({ label: "Status", value: String(e.status), mono: true })
    rows.push({ label: "Code", value: e.code, mono: true })
    if (e.ray) rows.push({ label: "Ray", value: e.ray, mono: true })
    if (e.retryAfter !== undefined) rows.push({ label: "Retry after", value: `${e.retryAfter}s` })
    if (e.bodyText) rows.push({ label: "Body", value: e.bodyText, mono: true })
    return { title: e.message, rows }
  }
  if (e instanceof CfRejectedError) {
    const rows: Row[] = []
    if (e.method || e.path) rows.push({ label: "Request", value: `${e.method ?? "?"} ${e.path ?? "?"}`, mono: true })
    rows.push({ label: "Reason", value: e.reason, mono: true })
    rows.push({ label: "Ray", value: e.ray, mono: true })
    if (e.status !== undefined) rows.push({ label: "Status", value: String(e.status), mono: true })
    return { title: `Blocked: ${e.reason}`, rows }
  }
  if (e instanceof Error) {
    return { title: e.message, rows: [] }
  }
  if (e == null) return null
  return { title: String(e), rows: [] }
}

type Props = {
  e: unknown
  className?: string
  /** Hide the summary title row (use when you already render the message
   *  yourself and only want the detail rows). */
  hideTitle?: boolean
}

/** Inline error box for cards/forms. Renders the friendly title and a compact
 *  key/value table of ApiError fields (method + path, status, code, ray, …).
 *  Pair with `apiErrorToast(e)` when you want *both* a toast and a persistent
 *  block on the page. */
export function ErrorDetail({ e, className, hideTitle }: Props) {
  const parsed = rowsFor(e)
  if (!parsed) return null
  return (
    <div
      role="alert"
      className={cn(
        "rounded-md border border-destructive/40 bg-destructive/5 text-destructive-foreground/90 px-3 py-2 text-sm",
        className,
      )}
    >
      {!hideTitle && <div className="font-medium text-destructive">{parsed.title}</div>}
      {parsed.rows.length > 0 && (
        <dl className="mt-1 grid grid-cols-[max-content_1fr] gap-x-3 gap-y-0.5 text-xs">
          {parsed.rows.map((r) => (
            <div key={r.label} className="contents">
              <dt className="text-muted-foreground">{r.label}</dt>
              <dd className={cn("break-all", r.mono && "font-mono")}>{r.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  )
}
