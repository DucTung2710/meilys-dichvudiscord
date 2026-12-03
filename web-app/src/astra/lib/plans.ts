export type PersonalPlanId = "free" | "basic" | "plus" | "max";
export type GroupPlanId = "group-plus" | "group-pro" | "group-max";
export type BillingMonths = 1 | 3 | 6 | 9 | 12;

export interface BillingCycle {
  months: BillingMonths;
  discountPct: number;
}

// Meilys sells every plan per 30 days only.
export const BILLING_CYCLES: BillingCycle[] = [{ months: 1, discountPct: 0 }];

export interface PlanDefinition {
  id: PersonalPlanId | GroupPlanId;
  kind: "personal" | "group";
  nameVi: string;
  nameEn: string;
  baseTokens: number;
  monthlyPriceK: number;
  priceLabel: string;
}

export function formatKPrice(k: number): string {
  if (k <= 0) return "0đ";
  const rounded = Math.round(k * 10) / 10;
  return `${new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 1,
  }).format(rounded)}k`;
}

export const PERSONAL_PLANS_MAP: Record<PersonalPlanId, PlanDefinition> = {
  free: {
    id: "free",
    kind: "personal",
    nameVi: "Free",
    nameEn: "Free",
    baseTokens: 1,
    monthlyPriceK: 0,
    priceLabel: "0đ",
  },
  basic: {
    id: "basic",
    kind: "personal",
    nameVi: "Luna",
    nameEn: "Luna",
    baseTokens: 2,
    monthlyPriceK: 35,
    priceLabel: "35k",
  },
  plus: {
    id: "plus",
    kind: "personal",
    nameVi: "Terra",
    nameEn: "Terra",
    baseTokens: 4,
    monthlyPriceK: 55,
    priceLabel: "55k",
  },
  max: {
    id: "max",
    kind: "personal",
    nameVi: "Sol",
    nameEn: "Sol",
    baseTokens: 6,
    monthlyPriceK: 80,
    priceLabel: "80k",
  },
};

export const GROUP_PLANS_MAP: Record<GroupPlanId, PlanDefinition> = {
  "group-plus": {
    id: "group-plus",
    kind: "group",
    nameVi: "Nhóm Plus",
    nameEn: "Group Plus",
    baseTokens: 20,
    monthlyPriceK: 150,
    priceLabel: "150k",
  },
  "group-pro": {
    id: "group-pro",
    kind: "group",
    nameVi: "Nhóm Pro",
    nameEn: "Group Pro",
    baseTokens: 35,
    monthlyPriceK: 250,
    priceLabel: "250k",
  },
  "group-max": {
    id: "group-max",
    kind: "group",
    nameVi: "Nhóm Max",
    nameEn: "Group Max",
    baseTokens: 50,
    monthlyPriceK: 300,
    priceLabel: "300k",
  },
};

export function isPersonalPlanId(val: string | null): val is PersonalPlanId {
  return val === "free" || val === "basic" || val === "plus" || val === "max";
}

export function isGroupPlanId(val: string | null): val is GroupPlanId {
  return val === "group-plus" || val === "group-pro" || val === "group-max";
}

// Meilys plan ids <-> astra tiers, and the id the Meilys checkout expects.
export const MEILYS_TO_PERSONAL: Record<string, PersonalPlanId> = { pluna: "basic", pterra: "plus", psol: "max", pgalaxy: "max" };
export const PERSONAL_TO_CHECKOUT: Record<Exclude<PersonalPlanId, "free">, string> = { basic: "basic", plus: "plus", max: "scale" };
// Meilys has no group plans; the group UI stays visible but locked.
export const GROUP_PLANS_AVAILABLE = false;
