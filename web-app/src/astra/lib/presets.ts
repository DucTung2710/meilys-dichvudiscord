export type PresetCategory = "Minimalist" | "Anime" | "Developer" | "Gaming";

export interface RpcPreset {
  id: string;
  label: string;
  activityType: "PLAYING A GAME" | "LISTENING TO" | "WORKING ON";
  title: string;
  details: string;
  state: string;
  badgeText: string;
  iconKey: "code" | "moon" | "headphones" | "gamepad" | "sparkles" | "terminal";
  artwork?: string;
  initialSeconds: number;
  buttons: [string, string];
  category: PresetCategory;
  author: string;
}

export const HERO_PRESETS: RpcPreset[] = [
  {
    id: "coding",
    label: "Coding",
    activityType: "PLAYING A GAME",
    title: "Visual Studio Code",
    details: "Building dichvudiscord.xyz",
    state: "Workspace: landing-v1",
    badgeText: "TS",
    iconKey: "code",
    artwork: "/astra/astra-avatar.png",
    initialSeconds: 5058, // 01:24:18
    buttons: ["View Profile", "GitHub"],
    category: "Developer",
    author: "astra",
  },
  {
    id: "chilling",
    label: "Chilling",
    activityType: "PLAYING A GAME",
    title: "Late Night Monochrome",
    details: "Offline & unwinding",
    state: "Rain on glass · 02:14 AM",
    badgeText: "AFK",
    iconKey: "moon",
    artwork: "/astra/rpc-art-2.jpg",
    initialSeconds: 2610, // 00:43:30
    buttons: ["Bio Link", "Playlist"],
    category: "Minimalist",
    author: "astra",
  },
  {
    id: "listening",
    label: "Listening",
    activityType: "LISTENING TO",
    title: "Midnight Echoes",
    details: "Nujabes — Luv(sic) pt. 3",
    state: "Lossless · 24-bit",
    badgeText: "FLAC",
    iconKey: "headphones",
    artwork: "/astra/pin-1.jpg",
    initialSeconds: 148, // 00:02:28
    buttons: ["Listen Along", "Last.fm"],
    category: "Minimalist",
    author: "astra",
  },
  {
    id: "gaming",
    label: "Gaming",
    activityType: "PLAYING A GAME",
    title: "VALORANT",
    details: "Competitive · Ascent",
    state: "Party (3 of 5)",
    badgeText: "LIVE",
    iconKey: "gamepad",
    artwork: "/astra/rpc-art-3.jpg",
    initialSeconds: 1945, // 00:32:25
    buttons: ["Tracker", "Join Discord"],
    category: "Gaming",
    author: "astra",
  },
];

export const COMMUNITY_TEMPLATES: RpcPreset[] = [
  {
    id: "lofi-noir",
    label: "Lo-Fi Noir",
    activityType: "LISTENING TO",
    title: "Lo-Fi Beats",
    details: "Chilling late night",
    state: "Mono Session · 01:12",
    badgeText: "24/7",
    iconKey: "headphones",
    initialSeconds: 1840,
    buttons: ["Listen", "Bio"],
    category: "Minimalist",
    author: "@kuro",
  },
  {
    id: "tokyo-rain",
    label: "Tokyo Rain",
    activityType: "PLAYING A GAME",
    title: "Shibuya After Hours",
    details: "23:45 JST · Rainy Street",
    state: "Episode 12 — Fin",
    badgeText: "JP",
    iconKey: "sparkles",
    initialSeconds: 4120,
    buttons: ["AniList", "Profile"],
    category: "Anime",
    author: "@ren",
  },
  {
    id: "vscode-pro",
    label: "VS Code Pro",
    activityType: "PLAYING A GAME",
    title: "VS Code Pro",
    details: "Editing index.tsx",
    state: "main · 0 errors",
    badgeText: "IDE",
    iconKey: "terminal",
    initialSeconds: 6420,
    buttons: ["Repository", "Portfolio"],
    category: "Developer",
    author: "@dev",
  },
  {
    id: "cyber-arena",
    label: "Cyber Arena",
    activityType: "PLAYING A GAME",
    title: "Counter-Strike 2",
    details: "Premier Matchmaking",
    state: "Mirage · 11 - 9",
    badgeText: "CS2",
    iconKey: "gamepad",
    initialSeconds: 1540,
    buttons: ["Steam", "Faceit"],
    category: "Gaming",
    author: "@zero",
  },
  {
    id: "minimal-clock",
    label: "Minimal Clock",
    activityType: "WORKING ON",
    title: "Deep Focus",
    details: "Pomodoro Cycle 2/4",
    state: "{time} · Do not disturb",
    badgeText: "ZEN",
    iconKey: "moon",
    initialSeconds: 920,
    buttons: ["Website", "Contact"],
    category: "Minimalist",
    author: "@mono",
  },
  {
    id: "rust-daemon",
    label: "Rust Daemon",
    activityType: "PLAYING A GAME",
    title: "Neovim + Cargo",
    details: "Compiling ipc-client",
    state: "release · 11.4MB RAM",
    badgeText: "RS",
    iconKey: "code",
    initialSeconds: 3290,
    buttons: ["Crates", "GitHub"],
    category: "Developer",
    author: "@ferris",
  },
];

export const TEMPLATE_CATEGORIES: Array<"All" | PresetCategory> = [
  "All",
  "Minimalist",
  "Anime",
  "Developer",
  "Gaming",
];

export function formatElapsed(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return [hrs, mins, secs].map((v) => String(v).padStart(2, "0")).join(":");
}
