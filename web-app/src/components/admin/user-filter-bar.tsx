import * as React from "react"
import { useTranslation } from "react-i18next"
import { PlusIcon, XIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { FilterField, FilterOp, PlanId, UserFilter } from "@/lib/api/admin"

type FieldType = "int" | "str" | "plan" | "ts"

const FIELD_TYPE: Record<FilterField, FieldType> = {
  id: "int",
  discord_id: "int",
  user_name: "str",
  user_displayname: "str",
  fingerprint: "str",
  token_count: "int",
  plan: "plan",
  joined_at: "ts",
}

const FIELDS: FilterField[] = [
  "id",
  "discord_id",
  "user_name",
  "user_displayname",
  "fingerprint",
  "token_count",
  "plan",
  "joined_at",
]

const OPS_BY_TYPE: Record<FieldType, FilterOp[]> = {
  int: ["eq", "gt", "lt"],
  str: ["contains", "eq"],
  plan: ["in", "eq"],
  ts: ["gt", "lt", "eq"],
}

const PLAN_OPTIONS: PlanId[] = ["lite", "basic", "plus", "scale"]

/** Default operator + blank value for a freshly-picked field. */
function defaultRow(field: FilterField): UserFilter {
  return { field, op: OPS_BY_TYPE[FIELD_TYPE[field]][0], value: "" }
}

interface UserFilterBarProps {
  /** Fires with the current, non-empty rows when the user applies. */
  onApply: (filters: UserFilter[]) => void
  /** Whether an apply/fetch is in flight (disables Apply). */
  loading?: boolean
  /** Limit results to a single root user (fingerprint-trace mode hint). */
  singleTarget?: boolean
}

export function UserFilterBar({ onApply, loading, singleTarget }: UserFilterBarProps) {
  const { t } = useTranslation()
  const [rows, setRows] = React.useState<UserFilter[]>([defaultRow("user_name")])

  const setRow = (i: number, next: UserFilter) =>
    setRows((prev) => prev.map((r, idx) => (idx === i ? next : r)))

  const changeField = (i: number, field: FilterField) => setRow(i, defaultRow(field))

  const addRow = () => setRows((prev) => [...prev, defaultRow("user_name")])
  const removeRow = (i: number) =>
    setRows((prev) => (prev.length === 1 ? prev : prev.filter((_, idx) => idx !== i)))

  const apply = () => {
    const clean = rows
      .map((r) => ({ ...r, value: r.value.trim() }))
      .filter((r) => r.value !== "" || r.field === "plan")
    onApply(clean)
  }

  const clear = () => {
    setRows([defaultRow("user_name")])
    onApply([])
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border/40 bg-card/40 p-4 backdrop-blur-md">
      {singleTarget && (
        <p className="text-xs text-muted-foreground">{t("admin.fingerprints.rootHint")}</p>
      )}
      <div className="flex flex-col gap-2">
        {rows.map((row, i) => {
          const type = FIELD_TYPE[row.field]
          return (
            <div key={i} className="flex flex-wrap items-center gap-2">
              <Select value={row.field} onValueChange={(v) => changeField(i, v as FilterField)}>
                <SelectTrigger size="sm" className="w-[150px] rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FIELDS.map((f) => (
                    <SelectItem key={f} value={f}>
                      {t(`admin.filter.fields.${f}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={row.op} onValueChange={(v) => setRow(i, { ...row, op: v as FilterOp })}>
                <SelectTrigger size="sm" className="w-[140px] rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {OPS_BY_TYPE[type].map((op) => (
                    <SelectItem key={op} value={op}>
                      {t(`admin.filter.ops.${op}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {type === "plan" ? (
                <Select value={row.value} onValueChange={(v) => setRow(i, { ...row, value: v })}>
                  <SelectTrigger size="sm" className="w-[160px] rounded-xl">
                    <SelectValue placeholder={t("admin.filter.value")} />
                  </SelectTrigger>
                  <SelectContent>
                    {PLAN_OPTIONS.map((p) => (
                      <SelectItem key={p} value={p}>
                        {p}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  type={type === "int" ? "number" : type === "ts" ? "date" : "text"}
                  value={row.value}
                  onChange={(e) => setRow(i, { ...row, value: e.target.value })}
                  onKeyDown={(e) => e.key === "Enter" && apply()}
                  placeholder={t("admin.filter.value")}
                  className="h-8 w-[200px] rounded-xl bg-background/50 text-xs"
                />
              )}

              <Button
                variant="ghost"
                size="icon"
                onClick={() => removeRow(i)}
                disabled={rows.length === 1}
                title={t("admin.filter.remove")}
                className="h-8 w-8 shrink-0 rounded-xl text-muted-foreground hover:text-destructive"
              >
                <XIcon className="h-4 w-4" />
              </Button>
            </div>
          )
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" onClick={addRow} className="gap-1.5 rounded-xl">
          <PlusIcon className="h-4 w-4" />
          {t("admin.filter.add")}
        </Button>
        <Button size="sm" onClick={apply} disabled={loading} className="rounded-xl">
          {t("admin.filter.apply")}
        </Button>
        <Button variant="ghost" size="sm" onClick={clear} className="rounded-xl text-muted-foreground">
          {t("admin.filter.clear")}
        </Button>
      </div>
    </div>
  )
}
