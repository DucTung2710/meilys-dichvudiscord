
import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import { getSlotFiles, saveSlotFile, toggleSlotFile } from "@/astra/lib/meilys";
import { filesToWorkspace, workspaceToFiles } from "@/astra/lib/meilys-presence";
import { configLimitFor } from "@/astra/lib/token-workspace";

export type DiscordStatus = "online" | "idle" | "dnd" | "invisible";
export type ActivityKind =
  | "playing"
  | "listening"
  | "watching"
  | "streaming"
  | "competing";
export type TimestampMode = "none" | "elapsed" | "countdown";
export type PlatformBadge =
  | "none"
  | "ps5"
  | "xbox"
  | "meta_quest"
  | "spotify"
  | "youtube"
  | "twitch";
export type PresenceMode = "static" | "loop" | "random";
export type ScheduleMode = "daily" | "weekly";
export type DashboardTemplateCategory =
  | "Minimalist"
  | "Gaming"
  | "Developer"
  | "Anime"
  | "Custom";

export interface ScheduleEntryItem {
  id: string;
  weekday: number;
  time: string;
  templateId: string;
}

export interface RpcSlotItem {
  id: string;
  label: string;
  enabled: boolean;
  activityKind: ActivityKind;
  title: string;
  details: string;
  detailsUrl: string;
  state: string;
  stateUrl: string;
  font: string;
  fontButton: string;
  platformBadge: PlatformBadge;
  partySize: number | null;
  partyMax: number | null;
  largeImageUrl: string;
  largeImageText: string;
  smallImageUrl: string;
  smallImageText: string;
  timestampMode: TimestampMode;
  button1Label: string;
  button1Url: string;
  button2Label: string;
  button2Url: string;
}

export interface PresenceConfig {
  enabled: boolean;
  enabledSince: number | null;
  activityKind: ActivityKind;
  title: string;
  details: string;
  detailsUrl: string;
  state: string;
  stateUrl: string;
  font: string;
  fontButton: string;
  platformBadge: PlatformBadge;
  partySize: number | null;
  partyMax: number | null;
  largeImageUrl: string;
  largeImageText: string;
  smallImageUrl: string;
  smallImageText: string;
  timestampMode: TimestampMode;
  button1Label: string;
  button1Url: string;
  button2Label: string;
  button2Url: string;
  discordStatus: DiscordStatus;
  onlineAsVr: boolean;
  customStatusEmoji: string;
  customStatusText: string;
  statusRotatorEnabled: boolean;
  statusRotatorLines: string[];
  statusRotatorIntervalSec: number;
  rotatingRpcEnabled: boolean;
  presenceMode: PresenceMode;
  rotatingRpcIntervalSec: number;
  rotatingTemplateIds: string[];
  timezone: string;
  scheduleEnabled: boolean;
  scheduleMode: ScheduleMode;
  scheduleEntries: ScheduleEntryItem[];
}

export interface DashboardTemplate {
  id: string;
  name: string;
  category: DashboardTemplateCategory;
  builtIn?: boolean;
  config: Partial<PresenceConfig>;
  createdAt: string;
}

export interface DashboardAsset {
  id: string;
  name: string;
  url: string;
  kind: "upload" | "url";
  builtIn?: boolean;
  createdAt: string;
}

export interface CustomEmojiItem {
  id: string;
  name: string;
  raw: string;
  url: string;
  animated: boolean;
}

export interface DashboardWorkspaceData {
  presence: PresenceConfig;
  rpcSlots: RpcSlotItem[];
  activeRpcId: string;
  customTemplates: DashboardTemplate[];
  customAssets: DashboardAsset[];
  customEmojis: CustomEmojiItem[];
}

type DashboardStoreMap = Record<string, DashboardWorkspaceData>;

export const MAX_RPC_SLOTS = 10;

export const DEFAULT_PRESENCE_CONFIG: PresenceConfig = {
  enabled: false,
  enabledSince: null,
  activityKind: "playing",
  title: "Visual Studio Code",
  details: "Building dichvudiscord.xyz Studio",
  detailsUrl: "",
  state: "Branch: main · 0 errors",
  stateUrl: "",
  font: "Default",
  fontButton: "Default",
  platformBadge: "none",
  partySize: null,
  partyMax: null,
  largeImageUrl: "/astra/astra-avatar.png",
  largeImageText: "dichvudiscord.xyz Monochrome Studio",
  smallImageUrl: "/astra/rpc-art-2.jpg",
  smallImageText: "TypeScript · Next.js 16",
  timestampMode: "elapsed",
  button1Label: "Website",
  button1Url: "https://dichvudiscord.xyz",
  button2Label: "Discord",
  button2Url: "https://discord.gg/rennii",
  discordStatus: "online",
  onlineAsVr: false,
  customStatusEmoji: "✨",
  customStatusText: "dichvudiscord.xyz · 24/7 Cloud RPC",
  statusRotatorEnabled: false,
  statusRotatorLines: [
    "dichvudiscord.xyz · Monochrome Noir",
    "Designing custom Discord RPC",
    "Always online in the cloud",
  ],
  statusRotatorIntervalSec: 15,
  rotatingRpcEnabled: false,
  presenceMode: "static",
  rotatingRpcIntervalSec: 60,
  rotatingTemplateIds: ["tpl_vscode", "tpl_valorant"],
  timezone: "Asia/Ho_Chi_Minh",
  scheduleEnabled: false,
  scheduleMode: "daily",
  scheduleEntries: [
    {
      id: "sch_morning",
      weekday: 1,
      time: "09:00",
      templateId: "tpl_vscode",
    },
    {
      id: "sch_night",
      weekday: 1,
      time: "21:00",
      templateId: "tpl_valorant",
    },
  ],
};

export function extractRpcFields(
  config: Partial<PresenceConfig>,
  base: PresenceConfig = DEFAULT_PRESENCE_CONFIG
): Omit<RpcSlotItem, "id" | "label" | "enabled"> {
  return {
    activityKind: config.activityKind ?? base.activityKind,
    title: config.title ?? base.title,
    details: config.details ?? base.details,
    detailsUrl: config.detailsUrl ?? base.detailsUrl,
    state: config.state ?? base.state,
    stateUrl: config.stateUrl ?? base.stateUrl,
    font: config.font ?? base.font,
    fontButton: config.fontButton ?? base.fontButton,
    platformBadge: config.platformBadge ?? base.platformBadge,
    partySize:
      config.partySize !== undefined ? config.partySize : base.partySize,
    partyMax: config.partyMax !== undefined ? config.partyMax : base.partyMax,
    largeImageUrl: config.largeImageUrl ?? base.largeImageUrl,
    largeImageText: config.largeImageText ?? base.largeImageText,
    smallImageUrl: config.smallImageUrl ?? base.smallImageUrl,
    smallImageText: config.smallImageText ?? base.smallImageText,
    timestampMode: config.timestampMode ?? base.timestampMode,
    button1Label: config.button1Label ?? base.button1Label,
    button1Url: config.button1Url ?? base.button1Url,
    button2Label: config.button2Label ?? base.button2Label,
    button2Url: config.button2Url ?? base.button2Url,
  };
}

export function createDefaultRpcSlot(
  config?: Partial<PresenceConfig>,
  index = 1,
  idOverride?: string
): RpcSlotItem {
  return {
    id: idOverride ?? `rpc_${index}`,
    label: `RPC #${index}`,
    enabled: true,
    ...extractRpcFields(config ?? {}),
  };
}

function patchRpcSlotFields(
  slot: RpcSlotItem,
  patch: Partial<PresenceConfig>
): RpcSlotItem {
  return {
    ...slot,
    activityKind:
      patch.activityKind !== undefined ? patch.activityKind : slot.activityKind,
    title: patch.title !== undefined ? patch.title : slot.title,
    details: patch.details !== undefined ? patch.details : slot.details,
    detailsUrl:
      patch.detailsUrl !== undefined ? patch.detailsUrl : slot.detailsUrl,
    state: patch.state !== undefined ? patch.state : slot.state,
    stateUrl: patch.stateUrl !== undefined ? patch.stateUrl : slot.stateUrl,
    font: patch.font !== undefined ? patch.font : slot.font,
    fontButton:
      patch.fontButton !== undefined ? patch.fontButton : slot.fontButton,
    platformBadge:
      patch.platformBadge !== undefined
        ? patch.platformBadge
        : slot.platformBadge,
    partySize: patch.partySize !== undefined ? patch.partySize : slot.partySize,
    partyMax: patch.partyMax !== undefined ? patch.partyMax : slot.partyMax,
    largeImageUrl:
      patch.largeImageUrl !== undefined
        ? patch.largeImageUrl
        : slot.largeImageUrl,
    largeImageText:
      patch.largeImageText !== undefined
        ? patch.largeImageText
        : slot.largeImageText,
    smallImageUrl:
      patch.smallImageUrl !== undefined
        ? patch.smallImageUrl
        : slot.smallImageUrl,
    smallImageText:
      patch.smallImageText !== undefined
        ? patch.smallImageText
        : slot.smallImageText,
    timestampMode:
      patch.timestampMode !== undefined
        ? patch.timestampMode
        : slot.timestampMode,
    button1Label:
      patch.button1Label !== undefined ? patch.button1Label : slot.button1Label,
    button1Url:
      patch.button1Url !== undefined ? patch.button1Url : slot.button1Url,
    button2Label:
      patch.button2Label !== undefined ? patch.button2Label : slot.button2Label,
    button2Url:
      patch.button2Url !== undefined ? patch.button2Url : slot.button2Url,
  };
}

export const BUILTIN_ASSETS: DashboardAsset[] = [
  {
    id: "asset_astra_avatar",
    name: "Meilys Star Emblem",
    url: "/astra/astra-avatar.png",
    kind: "url",
    builtIn: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "asset_noir_eclipse",
    name: "Noir Eclipse",
    url: "/astra/rpc-art-2.jpg",
    kind: "url",
    builtIn: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "asset_cyber_horizon",
    name: "Cyber Horizon",
    url: "/astra/rpc-art-3.jpg",
    kind: "url",
    builtIn: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "asset_midnight_vibe",
    name: "Midnight Session",
    url: "/astra/pin-1.jpg",
    kind: "url",
    builtIn: true,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
];

export const BUILTIN_TEMPLATES: DashboardTemplate[] = [
  {
    id: "tpl_vscode",
    name: "VS Code Studio Pro",
    category: "Developer",
    builtIn: true,
    createdAt: "2026-01-01T00:00:00.000Z",
    config: {
      activityKind: "playing",
      title: "Visual Studio Code",
      details: "Building dichvudiscord.xyz Studio",
      state: "Branch: main · 0 errors",
      largeImageUrl: "/astra/astra-avatar.png",
      largeImageText: "VS Code Workspace",
      smallImageUrl: "/astra/rpc-art-2.jpg",
      smallImageText: "TypeScript",
      timestampMode: "elapsed",
      button1Label: "Website",
      button1Url: "https://dichvudiscord.xyz",
      button2Label: "GitHub",
      button2Url: "https://github.com/haibui12ok-lab/dichvudiscord.xyz",
    },
  },
  {
    id: "tpl_valorant",
    name: "VALORANT Competitive",
    category: "Gaming",
    builtIn: true,
    createdAt: "2026-01-01T00:00:00.000Z",
    config: {
      activityKind: "competing",
      title: "VALORANT",
      details: "Competitive · Ascent",
      state: "Party (3 of 5)",
      largeImageUrl: "/astra/rpc-art-3.jpg",
      largeImageText: "Ascent Matchmaking",
      smallImageUrl: "/astra/astra-avatar.png",
      smallImageText: "LIVE",
      timestampMode: "elapsed",
      button1Label: "Tracker",
      button1Url: "https://dichvudiscord.xyz",
      button2Label: "Join Discord",
      button2Url: "https://discord.gg/rennii",
    },
  },
  {
    id: "tpl_lofi",
    name: "Midnight Echoes Hi-Fi",
    category: "Minimalist",
    builtIn: true,
    createdAt: "2026-01-01T00:00:00.000Z",
    config: {
      activityKind: "listening",
      title: "Midnight Echoes",
      details: "Nujabes — Luv(sic) pt. 3",
      state: "Lossless · 24-bit Audio",
      largeImageUrl: "/astra/pin-1.jpg",
      largeImageText: "Late Night Monochrome",
      smallImageUrl: "",
      smallImageText: "",
      timestampMode: "elapsed",
      button1Label: "Listen Along",
      button1Url: "https://dichvudiscord.xyz",
      button2Label: "Playlist",
      button2Url: "https://discord.gg/rennii",
    },
  },
  {
    id: "tpl_shibuya",
    name: "Shibuya After Hours",
    category: "Anime",
    builtIn: true,
    createdAt: "2026-01-01T00:00:00.000Z",
    config: {
      activityKind: "watching",
      title: "Shibuya After Hours",
      details: "23:45 JST · Rainy Neon",
      state: "Episode 12 — Finale",
      largeImageUrl: "/astra/rpc-art-2.jpg",
      largeImageText: "Noir Collection",
      smallImageUrl: "/astra/pin-1.jpg",
      smallImageText: "HD 1080p",
      timestampMode: "countdown",
      button1Label: "AniList",
      button1Url: "https://dichvudiscord.xyz",
      button2Label: "Profile",
      button2Url: "https://discord.gg/rennii",
    },
  },
  {
    id: "tpl_stream",
    name: "Obsidian Live Stream",
    category: "Gaming",
    builtIn: true,
    createdAt: "2026-01-01T00:00:00.000Z",
    config: {
      activityKind: "streaming",
      title: "Late Night Dev & Chill",
      details: "Coding live with viewers",
      state: "1080p60 · Monochrome",
      largeImageUrl: "/astra/rpc-art-3.jpg",
      largeImageText: "Live Broadcast",
      smallImageUrl: "/astra/astra-avatar.png",
      smallImageText: "On Air",
      timestampMode: "elapsed",
      button1Label: "Watch Stream",
      button1Url: "https://dichvudiscord.xyz",
      button2Label: "Discord Server",
      button2Url: "https://discord.gg/rennii",
    },
  },
  {
    id: "tpl_zen",
    name: "Deep Focus Zen",
    category: "Minimalist",
    builtIn: true,
    createdAt: "2026-01-01T00:00:00.000Z",
    config: {
      activityKind: "playing",
      title: "Deep Focus",
      details: "Monochrome Flow State",
      state: "Pomodoro Session 2/4",
      largeImageUrl: "/astra/rpc-art-2.jpg",
      largeImageText: "Silent Orbit",
      smallImageUrl: "",
      smallImageText: "",
      timestampMode: "countdown",
      button1Label: "Bio Link",
      button1Url: "https://dichvudiscord.xyz",
      button2Label: "",
      button2Url: "",
    },
  },
];

const STORAGE_KEY = "astra_dashboard_state_v1";

const DEFAULT_RPC_SLOT = createDefaultRpcSlot(
  DEFAULT_PRESENCE_CONFIG,
  1,
  "rpc_1"
);

const DEFAULT_WORKSPACE_DATA: DashboardWorkspaceData = {
  presence: DEFAULT_PRESENCE_CONFIG,
  rpcSlots: [DEFAULT_RPC_SLOT],
  activeRpcId: DEFAULT_RPC_SLOT.id,
  customTemplates: [],
  customAssets: [],
  customEmojis: [],
};

const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined = undefined;
let cachedStore: DashboardStoreMap = {};
const cachedSnapshots = new Map<string, DashboardWorkspaceData>();

function normalizeWorkspaceData(
  rawData?: Partial<DashboardWorkspaceData> | null
): DashboardWorkspaceData {
  const p = rawData?.presence;
  const basePresence: PresenceConfig = {
    ...DEFAULT_PRESENCE_CONFIG,
    ...(p ?? {}),
    enabledSince:
      typeof p?.enabledSince === "number" && Number.isFinite(p.enabledSince)
        ? p.enabledSince
        : null,
    statusRotatorLines: Array.isArray(p?.statusRotatorLines)
      ? p.statusRotatorLines
      : DEFAULT_PRESENCE_CONFIG.statusRotatorLines,
    rotatingTemplateIds: Array.isArray(p?.rotatingTemplateIds)
      ? p.rotatingTemplateIds
      : DEFAULT_PRESENCE_CONFIG.rotatingTemplateIds,
    scheduleEntries: Array.isArray(p?.scheduleEntries)
      ? p.scheduleEntries
      : DEFAULT_PRESENCE_CONFIG.scheduleEntries,
  };

  const rpcSlots: RpcSlotItem[] =
    Array.isArray(rawData?.rpcSlots) && rawData.rpcSlots.length > 0
      ? rawData.rpcSlots.slice(0, MAX_RPC_SLOTS).map((slot, idx) => ({
          id:
            typeof slot?.id === "string" && slot.id.trim()
              ? slot.id
              : `rpc_${idx + 1}`,
          label:
            typeof slot?.label === "string"
              ? slot.label
              : `RPC #${idx + 1}`,
          enabled: typeof slot?.enabled === "boolean" ? slot.enabled : true,
          ...extractRpcFields(slot ?? {}, basePresence),
        }))
      : [createDefaultRpcSlot(basePresence, 1, "rpc_1")];

  const activeSlot =
    rpcSlots.find((s) => s.id === rawData?.activeRpcId) ?? rpcSlots[0];

  const syncedPresence: PresenceConfig = {
    ...basePresence,
    ...extractRpcFields(activeSlot, basePresence),
  };

  return {
    presence: syncedPresence,
    rpcSlots,
    activeRpcId: activeSlot.id,
    customTemplates: Array.isArray(rawData?.customTemplates)
      ? rawData.customTemplates
      : [],
    customAssets: Array.isArray(rawData?.customAssets)
      ? rawData.customAssets
      : [],
    customEmojis: Array.isArray(rawData?.customEmojis)
      ? rawData.customEmojis.filter(
          (e): e is CustomEmojiItem =>
            Boolean(e && typeof e.id === "string" && typeof e.url === "string")
        )
      : [],
  };
}

function readStore(): DashboardStoreMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedStore;
    }
    cachedRaw = raw;
    cachedSnapshots.clear();
    if (!raw) {
      cachedStore = {};
      return cachedStore;
    }
    const parsed = JSON.parse(raw) as Record<string, DashboardWorkspaceData>;
    const normalized: DashboardStoreMap = {};
    if (parsed && typeof parsed === "object") {
      for (const [key, val] of Object.entries(parsed)) {
        normalized[key] = normalizeWorkspaceData(val);
      }
    }
    cachedStore = normalized;
    return cachedStore;
  } catch {
    cachedRaw = null;
    cachedStore = {};
    cachedSnapshots.clear();
    return cachedStore;
  }
}

// ---- Meilys sync. Workspace keys are `personal:<Meilys slot id>`; edits are saved to the
// slot's scene.json/status.json, which the RPC runner reads (each save restarts its RPC, so
// writes are debounced and skipped when nothing the runner uses changed).
const syncTimers = new Map<string, number>();
const fetchedServerKeys = new Set<string>();
const lastPushed = new Map<string, string>();
const syncListeners = new Set<() => void>();
const syncState = new Map<string, { saving: boolean; error: string | null }>();

function setSyncState(workspaceKey: string, value: { saving: boolean; error: string | null }) {
  syncState.set(workspaceKey, value);
  for (const listener of syncListeners) listener();
}

/** Save progress for the status pill: `{ saving, error }`. */
export function useWorkspaceSyncState(workspaceKey: string) {
  return useSyncExternalStore(
    (cb) => {
      syncListeners.add(cb);
      return () => syncListeners.delete(cb);
    },
    () => syncState.get(workspaceKey) ?? IDLE_SYNC,
    () => IDLE_SYNC,
  );
}
const IDLE_SYNC = { saving: false, error: null };

const slotIdOf = (workspaceKey: string) =>
  workspaceKey.startsWith("personal:") ? workspaceKey.slice("personal:".length) : "";

async function pushWorkspaceToServer(workspaceKey: string): Promise<void> {
  const slotId = slotIdOf(workspaceKey);
  const entry = readStore()[workspaceKey];
  if (!slotId || !entry) return;
  setSyncState(workspaceKey, { saving: true, error: null });
  try {
    const current = await getSlotFiles(slotId);
    const write = workspaceToFiles(normalizeWorkspaceData(entry), current, configLimitFor(slotId));
    const signature = JSON.stringify(write);
    if (lastPushed.get(workspaceKey) === signature) {
      setSyncState(workspaceKey, IDLE_SYNC);
      return;
    }
    if (write.config) await saveSlotFile(slotId, "config", write.config);
    if (write.status) await saveSlotFile(slotId, "status", write.status);
    if (write.config && write.rpcOn === current.disabled.config) await toggleSlotFile(slotId, "config", write.rpcOn);
    if (!write.config && !current.disabled.config && current.files.config) await toggleSlotFile(slotId, "config", false);
    if (write.statusOn === current.disabled.status && (write.status || current.files.status)) {
      await toggleSlotFile(slotId, "status", write.statusOn);
    }
    lastPushed.set(workspaceKey, signature);
    setSyncState(workspaceKey, IDLE_SYNC);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Không lưu được cấu hình.";
    setSyncState(workspaceKey, { saving: false, error: message });
    toast.error(message);
    // A refused "turn on" must not leave the UI showing a live RPC.
    const latest = readStore()[workspaceKey];
    if (latest?.presence.enabled) {
      writeStore(
        { ...readStore(), [workspaceKey]: { ...latest, presence: { ...latest.presence, enabled: false, enabledSince: null } } },
        undefined,
        true
      );
    }
  }
}

function scheduleServerSync(workspaceKey: string, delay = 1500): void {
  if (!slotIdOf(workspaceKey)) return;
  const existingTimer = syncTimers.get(workspaceKey);
  if (existingTimer !== undefined) window.clearTimeout(existingTimer);
  setSyncState(workspaceKey, { saving: true, error: null });
  const timer = window.setTimeout(() => {
    syncTimers.delete(workspaceKey);
    void pushWorkspaceToServer(workspaceKey);
  }, delay);
  syncTimers.set(workspaceKey, timer);
}

/** Loads the slot's saved RPC/status from Meilys into the editor (once per page load). */
export async function syncWorkspaceFromServer(workspaceKey: string): Promise<void> {
  const slotId = slotIdOf(workspaceKey);
  if (!slotId || fetchedServerKeys.has(workspaceKey)) return;
  fetchedServerKeys.add(workspaceKey);
  try {
    const files = await getSlotFiles(slotId);
    const server = filesToWorkspace(files);
    const store = readStore();
    const local = normalizeWorkspaceData(store[workspaceKey]);
    const next = server
      ? normalizeWorkspaceData({
          ...local,
          ...server,
          rpcSlots: server.rpcSlots ?? local.rpcSlots,
          activeRpcId: server.activeRpcId ?? local.activeRpcId,
          presence: { ...local.presence, ...server.presence },
        })
      : { ...local, presence: { ...local.presence, enabled: false, enabledSince: null } };
    if (next.presence.enabled && !next.presence.enabledSince) next.presence.enabledSince = Date.now();
    writeStore({ ...store, [workspaceKey]: next }, undefined, true);
    lastPushed.set(workspaceKey, JSON.stringify(workspaceToFiles(next, files, configLimitFor(slotId))));
  } catch (error) {
    // Allow a retry on the next workspace switch.
    fetchedServerKeys.delete(workspaceKey);
    toast.error(error instanceof Error ? error.message : "Không tải được cấu hình RPC.");
  }
}

function writeStore(
  nextStore: DashboardStoreMap,
  syncKey?: string,
  skipServerSync = false
): void {
  if (typeof window === "undefined") return;
  const raw = JSON.stringify(nextStore);
  try {
    window.localStorage.setItem(STORAGE_KEY, raw);
  } catch {
    // Ignore storage quota errors cleanly
  }
  cachedRaw = raw;
  cachedStore = nextStore;
  cachedSnapshots.clear();
  for (const listener of listeners) {
    listener();
  }
  if (!skipServerSync && syncKey) {
    scheduleServerSync(syncKey);
  }
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      cachedRaw = undefined;
      cachedSnapshots.clear();
      callback();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function getWorkspaceSnapshot(workspaceKey: string): DashboardWorkspaceData {
  if (typeof window === "undefined") return DEFAULT_WORKSPACE_DATA;
  const store = readStore();
  if (cachedSnapshots.has(workspaceKey)) {
    return cachedSnapshots.get(workspaceKey)!;
  }
  const existing = store[workspaceKey];
  if (!existing) {
    cachedSnapshots.set(workspaceKey, DEFAULT_WORKSPACE_DATA);
    return DEFAULT_WORKSPACE_DATA;
  }
  const normalized = normalizeWorkspaceData(existing);
  cachedSnapshots.set(workspaceKey, normalized);
  return normalized;
}

export function useDashboardWorkspace(
  workspaceKey: string
): DashboardWorkspaceData {
  return useSyncExternalStore(
    subscribe,
    () => getWorkspaceSnapshot(workspaceKey),
    () => DEFAULT_WORKSPACE_DATA
  );
}

export function updatePresenceConfig(
  workspaceKey: string,
  patch: Partial<PresenceConfig>
): void {
  const store = readStore();
  const current = normalizeWorkspaceData(store[workspaceKey]);
  const nextRpcSlots = current.rpcSlots.map((slot) =>
    slot.id === current.activeRpcId ? patchRpcSlotFields(slot, patch) : slot
  );
  const nextEnabledSince =
    patch.enabled === true && !current.presence.enabled
      ? (patch.enabledSince ?? Date.now())
      : patch.enabled === false
        ? null
        : patch.enabledSince !== undefined
          ? patch.enabledSince
          : current.presence.enabledSince;
  const nextPresence: PresenceConfig = {
    ...current.presence,
    ...patch,
    enabledSince: nextEnabledSince,
  };
  writeStore(
    {
      ...store,
      [workspaceKey]: {
        ...current,
        presence: nextPresence,
        rpcSlots: nextRpcSlots,
      },
    },
    workspaceKey
  );
}

export function selectRpcSlot(workspaceKey: string, rpcId: string): void {
  const store = readStore();
  const current = normalizeWorkspaceData(store[workspaceKey]);
  const target = current.rpcSlots.find((s) => s.id === rpcId);
  if (!target) return;
  writeStore(
    {
      ...store,
      [workspaceKey]: {
        ...current,
        activeRpcId: target.id,
        presence: {
          ...current.presence,
          ...extractRpcFields(target, current.presence),
        },
      },
    },
    workspaceKey
  );
}

export function addRpcSlot(workspaceKey: string): RpcSlotItem | null {
  const store = readStore();
  const current = normalizeWorkspaceData(store[workspaceKey]);
  if (current.rpcSlots.length >= MAX_RPC_SLOTS) {
    return null;
  }
  const nextIdx = current.rpcSlots.length + 1;
  const templatePreset =
    BUILTIN_TEMPLATES[(nextIdx - 1) % BUILTIN_TEMPLATES.length]?.config;
  const newSlot = createDefaultRpcSlot(
    {
      ...templatePreset,
      title: templatePreset?.title || `Activity #${nextIdx}`,
      details: templatePreset?.details || "dichvudiscord.xyz Multi-RPC",
      state: templatePreset?.state || `Slot #${nextIdx} · Live`,
    },
    nextIdx,
    `rpc_${Date.now()}_${nextIdx}`
  );
  const nextSlots = [...current.rpcSlots, newSlot];
  writeStore(
    {
      ...store,
      [workspaceKey]: {
        ...current,
        rpcSlots: nextSlots,
        activeRpcId: newSlot.id,
        presence: {
          ...current.presence,
          ...extractRpcFields(newSlot, current.presence),
        },
      },
    },
    workspaceKey
  );
  return newSlot;
}

export function duplicateRpcSlot(
  workspaceKey: string,
  rpcId: string
): RpcSlotItem | null {
  const store = readStore();
  const current = normalizeWorkspaceData(store[workspaceKey]);
  if (current.rpcSlots.length >= MAX_RPC_SLOTS) {
    return null;
  }
  const srcIndex = current.rpcSlots.findIndex((s) => s.id === rpcId);
  if (srcIndex === -1) return null;
  const src = current.rpcSlots[srcIndex];
  const baseLabel = src.label.trim() || `RPC #${srcIndex + 1}`;
  const clone: RpcSlotItem = {
    ...src,
    id: `rpc_${Date.now()}`,
    label: `${baseLabel.slice(0, 24)} (Copy)`,
    enabled: true,
  };
  const nextSlots = [...current.rpcSlots];
  nextSlots.splice(srcIndex + 1, 0, clone);
  writeStore(
    {
      ...store,
      [workspaceKey]: {
        ...current,
        rpcSlots: nextSlots,
        activeRpcId: clone.id,
        presence: {
          ...current.presence,
          ...extractRpcFields(clone, current.presence),
        },
      },
    },
    workspaceKey
  );
  return clone;
}

export function toggleRpcSlotEnabled(
  workspaceKey: string,
  rpcId: string
): boolean {
  const store = readStore();
  const current = normalizeWorkspaceData(store[workspaceKey]);
  let nextState = true;
  const nextSlots = current.rpcSlots.map((slot) => {
    if (slot.id !== rpcId) return slot;
    nextState = !slot.enabled;
    return { ...slot, enabled: nextState };
  });
  writeStore(
    {
      ...store,
      [workspaceKey]: {
        ...current,
        rpcSlots: nextSlots,
      },
    },
    workspaceKey
  );
  return nextState;
}

export function renameRpcSlot(
  workspaceKey: string,
  rpcId: string,
  label: string
): void {
  const store = readStore();
  const current = normalizeWorkspaceData(store[workspaceKey]);
  const cleanLabel = label.slice(0, 32);
  const nextSlots = current.rpcSlots.map((slot) =>
    slot.id === rpcId ? { ...slot, label: cleanLabel } : slot
  );
  writeStore(
    {
      ...store,
      [workspaceKey]: {
        ...current,
        rpcSlots: nextSlots,
      },
    },
    workspaceKey
  );
}

export function deleteRpcSlot(workspaceKey: string, rpcId: string): void {
  const store = readStore();
  const current = normalizeWorkspaceData(store[workspaceKey]);
  if (current.rpcSlots.length <= 1) return;
  const nextSlots = current.rpcSlots.filter((s) => s.id !== rpcId);
  const nextActive =
    nextSlots.find((s) => s.id === current.activeRpcId) ?? nextSlots[0];
  writeStore(
    {
      ...store,
      [workspaceKey]: {
        ...current,
        rpcSlots: nextSlots,
        activeRpcId: nextActive.id,
        presence: {
          ...current.presence,
          ...extractRpcFields(nextActive, current.presence),
        },
      },
    },
    workspaceKey
  );
}

export function togglePresenceEnabled(workspaceKey: string): boolean {
  const store = readStore();
  const current = normalizeWorkspaceData(store[workspaceKey]);
  const nextEnabled = !current.presence.enabled;
  writeStore(
    {
      ...store,
      [workspaceKey]: {
        ...current,
        presence: {
          ...current.presence,
          enabled: nextEnabled,
          enabledSince: nextEnabled ? Date.now() : null,
        },
      },
    },
    workspaceKey
  );
  // The power switch is applied right away, not after the typing debounce.
  scheduleServerSync(workspaceKey, 0);
  return nextEnabled;
}

export function resetPresenceConfig(workspaceKey: string): void {
  const store = readStore();
  const current = normalizeWorkspaceData(store[workspaceKey]);
  const defaultFields = extractRpcFields(DEFAULT_PRESENCE_CONFIG);
  const nextSlots = current.rpcSlots.map((slot) =>
    slot.id === current.activeRpcId ? { ...slot, ...defaultFields } : slot
  );
  writeStore(
    {
      ...store,
      [workspaceKey]: {
        ...current,
        rpcSlots: nextSlots,
        presence: {
          ...DEFAULT_PRESENCE_CONFIG,
          enabled: current.presence.enabled,
          enabledSince: current.presence.enabledSince,
        },
      },
    },
    workspaceKey
  );
}

export function saveCustomTemplate(
  workspaceKey: string,
  input: {
    name: string;
    category?: DashboardTemplateCategory;
    config: Partial<PresenceConfig>;
  }
): DashboardTemplate {
  const store = readStore();
  const current = normalizeWorkspaceData(store[workspaceKey]);
  const tpl: DashboardTemplate = {
    id: `tpl_${Date.now()}`,
    name: input.name.trim() || `Preset #${current.customTemplates.length + 1}`,
    category: input.category ?? "Custom",
    builtIn: false,
    config: input.config,
    createdAt: new Date().toISOString(),
  };

  writeStore(
    {
      ...store,
      [workspaceKey]: {
        ...current,
        customTemplates: [tpl, ...current.customTemplates],
      },
    },
    workspaceKey
  );
  return tpl;
}

export function deleteCustomTemplate(workspaceKey: string, id: string): void {
  const store = readStore();
  const current = normalizeWorkspaceData(store[workspaceKey]);
  writeStore(
    {
      ...store,
      [workspaceKey]: {
        ...current,
        customTemplates: current.customTemplates.filter((t) => t.id !== id),
        presence: {
          ...current.presence,
          rotatingTemplateIds: current.presence.rotatingTemplateIds.filter(
            (tid) => tid !== id
          ),
        },
      },
    },
    workspaceKey
  );
}

export function addDashboardAsset(
  workspaceKey: string,
  input: {
    name: string;
    url: string;
    kind: "upload" | "url";
  }
): DashboardAsset {
  const store = readStore();
  const current = normalizeWorkspaceData(store[workspaceKey]);
  const asset: DashboardAsset = {
    id: `asset_${Date.now()}`,
    name: input.name.trim() || `Asset #${current.customAssets.length + 1}`,
    url: input.url.trim(),
    kind: input.kind,
    builtIn: false,
    createdAt: new Date().toISOString(),
  };

  writeStore(
    {
      ...store,
      [workspaceKey]: {
        ...current,
        customAssets: [asset, ...current.customAssets],
      },
    },
    workspaceKey
  );
  return asset;
}

export function deleteDashboardAsset(workspaceKey: string, id: string): void {
  const store = readStore();
  const current = normalizeWorkspaceData(store[workspaceKey]);
  writeStore(
    {
      ...store,
      [workspaceKey]: {
        ...current,
        customAssets: current.customAssets.filter((a) => a.id !== id),
      },
    },
    workspaceKey
  );
}

export function parseDiscordEmojiInput(input: string): CustomEmojiItem | null {
  const clean = input.trim();
  if (!clean) return null;

  const tagMatch = /^<(a?):([a-zA-Z0-9_~]{1,40}):(\d{15,22})>$/.exec(clean);
  if (tagMatch) {
    const animated = tagMatch[1] === "a";
    const name = tagMatch[2];
    const id = tagMatch[3];
    const ext = animated ? "gif" : "webp";
    return {
      id,
      name,
      raw: `<${animated ? "a" : ""}:${name}:${id}>`,
      url: `https://cdn.discordapp.com/emojis/${id}.${ext}?size=64&quality=lossless`,
      animated,
    };
  }

  const cdnMatch =
    /^https:\/\/(?:cdn\.discordapp\.com|media\.discordapp\.net)\/emojis\/(\d{15,22})\.(gif|png|webp|jpg)/i.exec(
      clean
    );
  if (cdnMatch) {
    const id = cdnMatch[1];
    const ext = cdnMatch[2].toLowerCase();
    const animated = ext === "gif";
    const name = `emoji_${id.slice(-4)}`;
    return {
      id,
      name,
      raw: `<${animated ? "a" : ""}:${name}:${id}>`,
      url: `https://cdn.discordapp.com/emojis/${id}.${ext}?size=64&quality=lossless`,
      animated,
    };
  }

  if (/^\d{15,22}$/.test(clean)) {
    const id = clean;
    const name = `emoji_${id.slice(-4)}`;
    return {
      id,
      name,
      raw: `<:${name}:${id}>`,
      url: `https://cdn.discordapp.com/emojis/${id}.webp?size=64&quality=lossless`,
      animated: false,
    };
  }

  return null;
}

export function addCustomEmoji(
  workspaceKey: string,
  emoji: CustomEmojiItem
): CustomEmojiItem {
  const store = readStore();
  const current = normalizeWorkspaceData(store[workspaceKey]);
  const deduped = current.customEmojis.filter((e) => e.id !== emoji.id);
  writeStore(
    {
      ...store,
      [workspaceKey]: {
        ...current,
        customEmojis: [emoji, ...deduped],
      },
    },
    workspaceKey
  );
  return emoji;
}

export function deleteCustomEmoji(workspaceKey: string, id: string): void {
  const store = readStore();
  const current = normalizeWorkspaceData(store[workspaceKey]);
  writeStore(
    {
      ...store,
      [workspaceKey]: {
        ...current,
        customEmojis: current.customEmojis.filter((e) => e.id !== id),
      },
    },
    workspaceKey
  );
}
