// Token workspace backed by Meilys billing: a "personal slot" is a Meilys slot with a bound
// Discord token. Same exports as astra's old localStorage store, so the UI is unchanged.
import { useSyncExternalStore } from "react";
import {
  GROUP_PLANS_MAP,
  MEILYS_TO_PERSONAL,
  type GroupPlanId,
  type PersonalPlanId,
} from "@/astra/lib/plans";
import { getBilling, getProfile, meilys, MeilysError, type MeilysBilling, type MeilysSlot } from "@/astra/lib/meilys";

export type AddMethod = "script" | "manual";

export interface PersonalSlot {
  id: string;
  discordId?: string;
  displayName: string;
  username: string;
  avatarUrl: string;
  bannerUrl?: string | null;
  bannerColor?: string | null;
  method: AddMethod;
  tokenMask: string;
  premiumType?: number | null;
  addedAt: string;
  /** Meilys: token rejected by Discord, needs re-binding. */
  invalid?: boolean;
  /** Meilys: slot past its paid period. */
  expired?: boolean;
}

export interface GroupWorkspaceMember {
  discordId: string;
  username: string;
  globalName: string | null;
  avatarUrl: string;
  tokenMask: string;
}

export interface GroupWorkspace {
  id: string;
  name: string;
  tokenCount: number;
  tokensPreview: string[];
  members?: GroupWorkspaceMember[];
  method: AddMethod;
  addedAt: string;
}

export interface ActiveWorkspaceSelection {
  mode: "personal" | "group";
  id: string;
}

export interface TokenWorkspaceState {
  activePersonalPlan: PersonalPlanId;
  activeGroupPlan: GroupPlanId | null;
  extraPersonalTokens: number;
  extraGroupTokens: number;
  personalSlots: PersonalSlot[];
  groups: GroupWorkspace[];
  activeSelection: ActiveWorkspaceSelection | null;
  /** Meilys: slots the plan provides (bound or not). */
  slotCapacity: number;
  /** Meilys: false until the first /api/billing answer arrives. */
  loaded: boolean;
  ownerId: string;
}

const SELECTION_KEY = "astra_active_selection";
const DEFAULT_STATE: TokenWorkspaceState = {
  activePersonalPlan: "free",
  activeGroupPlan: null,
  extraPersonalTokens: 0,
  extraGroupTokens: 0,
  personalSlots: [],
  groups: [],
  activeSelection: null,
  slotCapacity: 0,
  loaded: false,
  ownerId: "",
};

const listeners = new Set<() => void>();
let state: TokenWorkspaceState = DEFAULT_STATE;
let rawSlots: MeilysSlot[] = [];
let inflight: Promise<void> | null = null;
const profiles = new Map<string, Awaited<ReturnType<typeof getProfile>> | null>();

function emit(next: TokenWorkspaceState) {
  state = next;
  for (const listener of listeners) listener();
}

function readSelection(): ActiveWorkspaceSelection | null {
  try {
    const value = JSON.parse(localStorage.getItem(SELECTION_KEY) || "null");
    return value && (value.mode === "personal" || value.mode === "group") && typeof value.id === "string" ? value : null;
  } catch {
    return null;
  }
}

function toPersonalSlot(slot: MeilysSlot): PersonalSlot {
  const profile = profiles.get(slot.id);
  const username = profile?.username || slot.tokenUsername || "discord";
  return {
    id: slot.id,
    discordId: slot.tokenUserId ?? undefined,
    displayName: profile?.globalName || username,
    username,
    avatarUrl: profile?.avatarUrl || "/astra/astra-avatar.png",
    bannerUrl: profile?.bannerUrl ?? null,
    bannerColor: profile?.accentColor ?? null,
    method: "manual",
    tokenMask: `••••${(slot.tokenUserId || "").slice(-4)}`,
    premiumType: profile?.premiumType ?? null,
    addedAt: new Date(slot.expiresAt).toISOString(),
    invalid: slot.tokenState === "invalid",
    expired: !slot.active,
  };
}

function apply(billing: MeilysBilling) {
  rawSlots = billing.slots;
  const plan = billing.plan && billing.plan.expiresAt > Date.now() ? MEILYS_TO_PERSONAL[billing.plan.id] ?? "free" : "free";
  const personalSlots = billing.slots.filter((slot) => slot.tokenState !== "none").map(toPersonalSlot);
  const stored = readSelection();
  const activeSelection =
    stored && personalSlots.some((slot) => slot.id === stored.id)
      ? stored
      : personalSlots[0]
        ? { mode: "personal" as const, id: personalSlots[0].id }
        : null;
  emit({
    ...state,
    activePersonalPlan: plan,
    personalSlots,
    activeSelection,
    slotCapacity: billing.slots.filter((slot) => slot.active).length,
    loaded: true,
    ownerId: billing.ownerId,
  });
  // Avatars and banners come from Discord per slot; fill them in as they arrive.
  for (const slot of billing.slots) {
    if (slot.tokenState !== "active" || profiles.has(slot.id)) continue;
    profiles.set(slot.id, null);
    void getProfile(slot.id)
      .then((profile) => {
        profiles.set(slot.id, profile);
        emit({ ...state, personalSlots: rawSlots.filter((s) => s.tokenState !== "none").map(toPersonalSlot) });
      })
      .catch(() => {});
  }
}

export function refreshTokenWorkspace(): Promise<void> {
  inflight ??= getBilling()
    .then(apply)
    .catch(() => emit({ ...state, loaded: true }))
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  if (!state.loaded) void refreshTokenWorkspace();
  return () => {
    listeners.delete(callback);
  };
}

export function useTokenWorkspace(): TokenWorkspaceState {
  return useSyncExternalStore(subscribe, () => state, () => DEFAULT_STATE);
}

/** How many Rich Presence scenes the plan lets this slot run at once. */
export function configLimitFor(slotId: string): number {
  return rawSlots.find((slot) => slot.id === slotId)?.configLimit ?? 1;
}

/** The old Meilys pages address a slot as /account/<n>, n = its billing position + 1. */
export function accountNumberFor(slotId: string): number {
  return rawSlots.findIndex((slot) => slot.id === slotId) + 1;
}

export function getPersonalQuota(current: TokenWorkspaceState): number {
  return current.slotCapacity;
}

export function getGroupQuota(current: TokenWorkspaceState): number {
  return current.activeGroupPlan ? GROUP_PLANS_MAP[current.activeGroupPlan]?.baseTokens ?? 0 : 0;
}

export function getUsedGroupTokens(current: TokenWorkspaceState): number {
  return current.groups.reduce((acc, g) => acc + g.tokenCount, 0);
}

/**
 * Binds a Discord token to the first free, paid slot. Meilys checks the token with Discord
 * and refuses invalid ones. Re-adding an account already bound re-binds that slot.
 */
export async function bindPersonalToken(token: string): Promise<PersonalSlot> {
  if (!state.loaded) await refreshTokenWorkspace();
  const billing = await getBilling();
  apply(billing);
  const target = billing.slots.find((slot) => slot.active && slot.tokenState !== "active");
  if (!target) throw new MeilysError("quota_exceeded", 409);
  const updated = await meilys<MeilysBilling>("/api/billing/bind", {
    method: "POST",
    body: { ownerId: billing.ownerId, slotId: target.id, token },
  });
  profiles.delete(target.id);
  apply(updated);
  setActiveWorkspace({ mode: "personal", id: target.id });
  const slot = state.personalSlots.find((item) => item.id === target.id);
  if (!slot) throw new MeilysError("Không gắn được token.", 500);
  return slot;
}

/** Kept for the old call sites: the slot was already bound by `bindPersonalToken`. */
export function addPersonalSlot(input: { discordId?: string }):
  | { ok: true; slot: PersonalSlot }
  | { ok: false; reason: "quota_exceeded" } {
  const slot = state.personalSlots.find((item) => item.discordId && item.discordId === input.discordId);
  return slot ? { ok: true, slot } : { ok: false, reason: "quota_exceeded" };
}

export async function removePersonalSlot(id: string): Promise<void> {
  const updated = await meilys<MeilysBilling>("/api/billing/unbind", {
    method: "POST",
    body: { ownerId: state.ownerId, slotId: id },
  });
  profiles.delete(id);
  apply(updated);
}

export function addGroupWorkspace(_input: unknown):
  | { ok: true; group: GroupWorkspace }
  | { ok: false; reason: "group_locked" | "quota_exceeded" } {
  return { ok: false, reason: "group_locked" };
}

export function removeGroupWorkspace(_id: string): void {}

export function setActiveWorkspace(selection: ActiveWorkspaceSelection | null): void {
  try {
    localStorage.setItem(SELECTION_KEY, JSON.stringify(selection));
  } catch {
    // storage full or blocked: the selection just won't survive a reload
  }
  emit({ ...state, activeSelection: selection });
}

/** Plans are bought through the Meilys checkout, never switched on locally. */
export function activatePlanFromSelection(_planId: string): void {}
