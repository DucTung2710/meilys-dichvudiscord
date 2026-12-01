// Pricing source of truth.
// Plan/addon prices, Group plans, and feature matrix live here.
// Plan gating itself is mirrored via exported helpers and server checks.

export type Currency = "EUR" | "VND"

// `"free"` is kept strictly as an internal fallback for unsubscribed users
// (never displayed as a plan card on the Pricing page).
export type PlanId = "free" | "lite" | "basic" | "plus" | "scale"
export type PaidPlanId = Exclude<PlanId, "free">

export const PLAN_IDS: PaidPlanId[] = ["lite", "basic", "plus", "scale"]

export type Plan = {
  id: PaidPlanId
  /** monthly base price (the "pay 1 month" price) */
  priceEUR: number
  priceVND: number
  /** highlighted as the recommended plan */
  featured?: boolean
}

export const PLANS: Plan[] = [
  { id: "lite", priceEUR: 0, priceVND: 0 },
  { id: "basic", priceEUR: 1.49, priceVND: 35_000 },
  { id: "plus", priceEUR: 2.29, priceVND: 55_000, featured: true },
  { id: "scale", priceEUR: 3.49, priceVND: 80_000 },
]

export type GroupPlanId = "group_basic" | "group_pro"

export type GroupPlan = {
  id: GroupPlanId
  tokens: number
  priceEUR: number
  priceVND: number
  voiceCameraLive: boolean
  featured?: boolean
}

export const GROUP_PLANS: GroupPlan[] = [
  {
    id: "group_basic",
    tokens: 12,
    priceEUR: 3.29,
    priceVND: 75_000,
    voiceCameraLive: false,
  },
  {
    id: "group_pro",
    tokens: 20,
    priceEUR: 10.99,
    priceVND: 250_000,
    voiceCameraLive: true,
    featured: true,
  },
]

export function getPlan(id: PaidPlanId): Plan {
  return PLANS.find((p) => p.id === id) ?? PLANS[0]
}

// ── Plan limits ──────────────────────────────────────────────────────
type PlanLimits = {
  accountSlots: number
  voiceSimultaneous: number
  presencePerKind: number
  presenceRotateMinSecs: number
  canScheduleRotation: boolean
  canCamera: boolean
  canLive: boolean
  canToggleDeafen: boolean
  groupSlots: number
  groupMemberCap: number
  groupPresencePerKind: number
  questConcurrent: number
  assetStorageBytes: number
  assetMaxFileBytes: number
}

const MIB = 1024 * 1024

const PLAN_LIMITS: Record<PlanId, PlanLimits> = {
  // Unsubscribed fallback (cannot use paid slots beyond minimal baseline)
  free: {
    accountSlots: 0,
    voiceSimultaneous: 1,
    presencePerKind: 4,
    presenceRotateMinSecs: 60,
    canScheduleRotation: false,
    canCamera: true,
    canLive: true,
    canToggleDeafen: true,
    groupSlots: 0,
    groupMemberCap: 0,
    groupPresencePerKind: 0,
    questConcurrent: 1,
    assetStorageBytes: 5 * MIB,
    assetMaxFileBytes: 1 * MIB,
  },
  // Firter (10k): 1 token, Full RPC, Voice Full Mic + Deafen + Camera + Live
  lite: {
    accountSlots: 1,
    voiceSimultaneous: 1,
    presencePerKind: 8,
    presenceRotateMinSecs: 10,
    canScheduleRotation: true,
    canCamera: true,
    canLive: true,
    canToggleDeafen: true,
    groupSlots: 0,
    groupMemberCap: 0,
    groupPresencePerKind: 0,
    questConcurrent: 1,
    assetStorageBytes: 40 * MIB,
    assetMaxFileBytes: 5 * MIB,
  },
  // Basic (25k): 3 tokens, Full RPC, Voice Full Mic + Deafen + Camera + Live
  basic: {
    accountSlots: 3,
    voiceSimultaneous: 3,
    presencePerKind: 10,
    presenceRotateMinSecs: 10,
    canScheduleRotation: true,
    canCamera: true,
    canLive: true,
    canToggleDeafen: true,
    groupSlots: 1,
    groupMemberCap: 12,
    groupPresencePerKind: 1,
    questConcurrent: 2,
    assetStorageBytes: 80 * MIB,
    assetMaxFileBytes: 8 * MIB,
  },
  // Plus (50k): 5 tokens, Full Feature
  plus: {
    accountSlots: 5,
    voiceSimultaneous: 7,
    presencePerKind: 12,
    presenceRotateMinSecs: 10,
    canScheduleRotation: true,
    canCamera: true,
    canLive: true,
    canToggleDeafen: true,
    groupSlots: 1,
    groupMemberCap: 20,
    groupPresencePerKind: 2,
    questConcurrent: 3,
    assetStorageBytes: 150 * MIB,
    assetMaxFileBytes: 10 * MIB,
  },
  // Max (100k): 10 tokens, Full Feature
  scale: {
    accountSlots: 10,
    voiceSimultaneous: 15,
    presencePerKind: 20,
    presenceRotateMinSecs: 5,
    canScheduleRotation: true,
    canCamera: true,
    canLive: true,
    canToggleDeafen: true,
    groupSlots: 2,
    groupMemberCap: 50,
    groupPresencePerKind: 4,
    questConcurrent: 5,
    assetStorageBytes: 500 * MIB,
    assetMaxFileBytes: 15 * MIB,
  },
}

function getLimits(id: PlanId | string | undefined): PlanLimits {
  if (id && id in PLAN_LIMITS) return PLAN_LIMITS[id as PlanId]
  return PLAN_LIMITS.free
}

export function planAccountSlots(id: PlanId): number {
  return getLimits(id).accountSlots
}
export function planVoiceSimultaneous(id: PlanId): number {
  return getLimits(id).voiceSimultaneous
}
export function planPresencePerKind(id: PlanId): number {
  return getLimits(id).presencePerKind
}
export function planPresenceRotateMinSecs(id: PlanId): number {
  return getLimits(id).presenceRotateMinSecs
}
export function planCanSchedule(id: PlanId): boolean {
  return getLimits(id).canScheduleRotation
}
export function planCanCamera(id: PlanId): boolean {
  return getLimits(id).canCamera
}
export function planCanLive(id: PlanId): boolean {
  return getLimits(id).canLive
}
export function planCanCameraLive(id: PlanId): boolean {
  const lim = getLimits(id)
  return lim.canCamera || lim.canLive
}
export function planCanToggleDeafen(id: PlanId): boolean {
  return getLimits(id).canToggleDeafen
}
export function planGroupSlots(id: PlanId): number {
  return getLimits(id).groupSlots
}
export function planGroupMemberCap(id: PlanId): number {
  return getLimits(id).groupMemberCap
}
export function planGroupPresencePerKind(id: PlanId): number {
  return getLimits(id).groupPresencePerKind
}
export function isPaidPlan(id: PlanId): boolean {
  return id !== "free"
}
export function planQuestConcurrent(id: PlanId): number {
  return getLimits(id).questConcurrent
}
export function planAssetStorageBytes(id: PlanId): number {
  return getLimits(id).assetStorageBytes
}
export function planAssetMaxFileBytes(id: PlanId): number {
  return getLimits(id).assetMaxFileBytes
}

// ── Billing terms ────────────────────────────────────────────────────
// 6 months billed as 5.5 months, 12 months billed as 10 months.
export type BillingTerm = {
  months: 1 | 6 | 12
  /** price factor vs the monthly base — total = base * factor */
  factor: number
}

export const BILLING_TERMS: BillingTerm[] = [
  { months: 1, factor: 1 },
  { months: 6, factor: 5.5 },
  { months: 12, factor: 10 },
]

/** discount vs paying the monthly price for `months` months (0–1). */
export function termSavings(term: BillingTerm): number {
  return 1 - term.factor / term.months
}

// ── Currency formatting ──────────────────────────────────────────────

const EUR_FMT = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const VND_FMT = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
})

export function formatMoney(currency: Currency, amount: number): string {
  return currency === "EUR" ? EUR_FMT.format(amount) : VND_FMT.format(amount)
}

/** Default currency for the active i18n language. */
export function currencyForLang(lang: string | undefined): Currency {
  return lang?.startsWith("vi") ? "VND" : "EUR"
}

export function planBasePrice(plan: { priceEUR: number; priceVND: number }, currency: Currency): number {
  return currency === "EUR" ? plan.priceEUR : plan.priceVND
}

/** Total for the whole term (base * factor). */
export function planTermTotal(
  plan: { priceEUR: number; priceVND: number },
  currency: Currency,
  term: BillingTerm,
): number {
  return planBasePrice(plan, currency) * term.factor
}

/** Effective per-month price under a term (total / months). */
export function planPerMonth(
  plan: { priceEUR: number; priceVND: number },
  currency: Currency,
  term: BillingTerm,
): number {
  return planTermTotal(plan, currency, term) / term.months
}

// ── Feature comparison matrix ────────────────────────────────────────
export type FeatureCell =
  | boolean
  | {
      check?: boolean
      warn?: boolean
      text?: string
      textKey?: string
      noteKey?: string
    }

export type FeatureRow = {
  id: string
  labelKey: string
  cells: Record<PaidPlanId, FeatureCell>
}

export type FeatureGroup = {
  id: string
  labelKey: string
  rows: FeatureRow[]
}

const N = (n: string): FeatureCell => ({ text: n })

export const FEATURE_GROUPS: FeatureGroup[] = [
  {
    id: "general",
    labelKey: "pricing.groups.general",
    rows: [
      {
        id: "accountSlot",
        labelKey: "pricing.features.accountSlot",
        cells: { lite: N("1 token"), basic: N("3 tokens"), plus: N("5 tokens"), scale: N("10 tokens") },
      },
      {
        id: "ipPerUser",
        labelKey: "pricing.features.ipPerUser",
        cells: { lite: true, basic: true, plus: true, scale: true },
      },
      {
        id: "skipRenew",
        labelKey: "pricing.features.skipRenew",
        cells: { lite: true, basic: true, plus: true, scale: true },
      },
      {
        id: "imageHost",
        labelKey: "pricing.features.imageHost",
        cells: {
          lite: N("40MB"),
          basic: N("80MB"),
          plus: N("150MB"),
          scale: N("500MB"),
        },
      },
    ],
  },
  {
    id: "presence",
    labelKey: "pricing.groups.presence",
    rows: [
      {
        id: "rpcDisplay",
        labelKey: "pricing.features.rpcDisplay",
        cells: { lite: true, basic: true, plus: true, scale: true },
      },
      {
        id: "statusDisplay",
        labelKey: "pricing.features.statusDisplay",
        cells: { lite: true, basic: true, plus: true, scale: true },
      },
      {
        id: "scheduleRotation",
        labelKey: "pricing.features.scheduleRotation",
        cells: { lite: true, basic: true, plus: true, scale: true },
      },
      {
        id: "rotationSpeed",
        labelKey: "pricing.features.rotationSpeed",
        cells: { lite: N("10s"), basic: N("10s"), plus: N("10s"), scale: N("5s") },
      },
      {
        id: "rpcSlotAccount",
        labelKey: "pricing.features.rpcSlotAccount",
        cells: { lite: N("8"), basic: N("10"), plus: N("12"), scale: N("20") },
      },
    ],
  },
  {
    id: "voice",
    labelKey: "pricing.groups.voice",
    rows: [
      {
        id: "voiceCamping",
        labelKey: "pricing.features.voiceCamping",
        cells: { lite: true, basic: true, plus: true, scale: true },
      },
      {
        id: "voiceMic",
        labelKey: "pricing.features.voiceMic",
        cells: { lite: true, basic: true, plus: true, scale: true },
      },
      {
        id: "voiceDeafen",
        labelKey: "pricing.features.voiceDeafen",
        cells: { lite: true, basic: true, plus: true, scale: true },
      },
      {
        id: "voiceCamera",
        labelKey: "pricing.features.voiceCamera",
        cells: { lite: true, basic: true, plus: true, scale: true },
      },
      {
        id: "voiceLive",
        labelKey: "pricing.features.voiceLive",
        cells: { lite: true, basic: true, plus: true, scale: true },
      },
      {
        id: "simultaneousVoiceAccount",
        labelKey: "pricing.features.simultaneousVoiceAccount",
        cells: { lite: N("1"), basic: N("3"), plus: N("7"), scale: N("15") },
      },
    ],
  },
  {
    id: "automation",
    labelKey: "pricing.groups.automation",
    rows: [
      {
        id: "autoQuestAccount",
        labelKey: "pricing.features.autoQuestAccount",
        cells: { lite: true, basic: true, plus: true, scale: true },
      },
      {
        id: "autoEnrollQuest",
        labelKey: "pricing.features.autoEnrollQuest",
        cells: { lite: true, basic: true, plus: true, scale: true },
      },
      {
        id: "group",
        labelKey: "pricing.features.group",
        cells: { lite: false, basic: N("1 (12 slot)"), plus: N("1 (20 slot)"), scale: N("2 (50 slot)") },
      },
    ],
  },
]

// ── Addons ───────────────────────────────────────────────────────────
export type Addon = {
  id: string
  nameKey: string
  descKey: string
  priceEUR: number
  priceVND: number
  unitKey: string
  lifetime?: boolean
  stacked?: { priceEUR: number; priceVND: number; noteKey: string }
}

export const ADDONS: Addon[] = [
  {
    id: "accountSlot",
    nameKey: "pricing.addons.accountSlot.name",
    descKey: "pricing.addons.accountSlot.desc",
    priceEUR: 0.89,
    priceVND: 20_000,
    unitKey: "pricing.addons.accountSlot.unit",
  },
  {
    id: "groupSlot",
    nameKey: "pricing.addons.groupSlot.name",
    descKey: "pricing.addons.groupSlot.desc",
    priceEUR: 1,
    priceVND: 25_000,
    unitKey: "pricing.addons.groupSlot.unit",
  },
  {
    id: "imageHost",
    nameKey: "pricing.addons.imageHost.name",
    descKey: "pricing.addons.imageHost.desc",
    priceEUR: 2.49,
    priceVND: 59_000,
    unitKey: "pricing.addons.imageHost.unit",
    lifetime: true,
    stacked: {
      priceEUR: 1.69,
      priceVND: 39_000,
      noteKey: "pricing.addons.imageHost.stacked",
    },
  },
]

export function addonPrice(addon: Addon, currency: Currency): number {
  return currency === "EUR" ? addon.priceEUR : addon.priceVND
}
