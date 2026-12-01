import { spawn } from "node:child_process"
import { closeSync, openSync, writeSync } from "node:fs"
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { readStoredToken } from "../token-store.js"

export class BadgesControlError extends Error {
  constructor(message: string, public readonly status = 400) {
    super(message)
  }
}

export type BadgeModuleType = "playtime" | "variety"

export interface BadgesState {
  running: boolean
  activeType: BadgeModuleType | null
  tokenPresent: boolean
  lastStartedAt: number | null
  lastExitCode: number | null
  log: string
  summary: string
}

async function isPidRunning(root: string): Promise<boolean> {
  const path = join(root, "badge.pid")
  const pid = Number(await readFile(path, "utf8").catch(() => "0"))
  if (!pid) {
    await rm(path, { force: true }).catch(() => {})
    return false
  }
  try {
    process.kill(pid, 0)
    return true
  } catch {
    await rm(path, { force: true }).catch(() => {})
    return false
  }
}

async function readToken(root: string): Promise<string> {
  const raw = (await readFile(join(root, "token.json"), "utf8").catch(() => "")).trim()
  if (!raw) throw new BadgesControlError("Slot chưa gắn token.", 409)
  const token = readStoredToken(raw)
  if (!token || token.length < 20 || /\s/.test(token)) {
    throw new BadgesControlError("Token Discord không hợp lệ.", 400)
  }
  return token
}

export async function getBadgesState(root: string): Promise<BadgesState> {
  const running = await isPidRunning(root)
  const rawToken = (await readFile(join(root, "token.json"), "utf8").catch(() => "")).trim()
  const tokenPresent = Boolean(rawToken)

  const metaRaw = await readFile(join(root, "badge-state.json"), "utf8").catch(() => "")
  let meta: { activeType?: BadgeModuleType; lastStartedAt?: number; lastExitCode?: number } = {}
  try {
    meta = JSON.parse(metaRaw)
  } catch {}

  const logRaw = await readFile(join(root, "badge.log"), "utf8").catch(() => "")
  const tail = logRaw.slice(-5000)

  let summary = "Chưa có lượt chạy gần đây."
  if (running) {
    summary = meta.activeType === "playtime"
      ? "Đang chạy tiến trình cày Thời gian chơi (Playtime - 5000+ Giờ)..."
      : "Đang chạy tiến trình cày Trò chơi đa dạng (Variety)..."
  } else if (meta.lastStartedAt) {
    summary = meta.lastExitCode === 0
      ? "Lượt chạy gần nhất đã hoàn tất thành công."
      : "Lượt chạy kết thúc với mã lỗi: " + (meta.lastExitCode !== undefined && meta.lastExitCode !== null ? meta.lastExitCode : "không xác định") + "."
  }

  return {
    running,
    activeType: running ? (meta.activeType || null) : null,
    tokenPresent,
    lastStartedAt: meta.lastStartedAt || null,
    lastExitCode: meta.lastExitCode !== undefined && meta.lastExitCode !== null ? meta.lastExitCode : null,
    log: tail,
    summary
  }
}

export async function runPlaytimeTask(
  root: string,
  params: { totalHours?: number; titles?: number; cookie?: string; delayMs?: number }
): Promise<BadgesState> {
  if (await isPidRunning(root)) {
    throw new BadgesControlError("Tiến trình đang chạy. Vui lòng chờ hoặc bấm dừng.", 409)
  }

  const token = await readToken(root)
  const totalHours = Math.max(1, Number(params.totalHours || 6000))
  const titles = Math.max(10, Math.min(500, Number(params.titles || 250)))
  const cookie = String(params.cookie || "").trim()
  const delayMs = Math.max(100, Number(params.delayMs || 400))

  await mkdir(root, { recursive: true })
  const logPath = join(root, "badge.log")
  const output = openSync(logPath, "w", 0o600)
  writeSync(output, "\n--- [PLAYTIME] Bắt đầu lúc " + new Date().toISOString() + " ---\n")

  const child = spawn(process.execPath, ["dist/playtime/index.js"], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      TOKEN: token,
      TOTAL_HOURS: String(totalHours),
      TITLES: String(titles),
      COOKIE: cookie,
      DELAY_MS: String(delayMs)
    },
    stdio: ["ignore", "pipe", "pipe"]
  })

  try {
    await writeFile(join(root, "badge.pid"), String(child.pid) + "\n", { mode: 0o600 })
    await writeFile(
      join(root, "badge-state.json"),
      JSON.stringify({ activeType: "playtime", lastStartedAt: Date.now(), lastExitCode: null }, null, 2) + "\n",
      { mode: 0o600 }
    )
  } catch (err) {
    child.kill()
    closeSync(output)
    throw err
  }

  child.stdout?.on("data", chunk => writeSync(output, chunk))
  child.stderr?.on("data", chunk => writeSync(output, chunk))

  child.on("close", async code => {
    writeSync(output, "\n--- [PLAYTIME] Kết thúc với mã " + String(code !== null && code !== undefined ? code : -1) + " lúc " + new Date().toISOString() + " ---\n")
    closeSync(output)
    await rm(join(root, "badge.pid"), { force: true }).catch(() => {})
    const existing = await readFile(join(root, "badge-state.json"), "utf8")
      .then(JSON.parse)
      .catch(() => ({}))
    await writeFile(
      join(root, "badge-state.json"),
      JSON.stringify({ ...existing, lastExitCode: code !== null && code !== undefined ? code : -1 }, null, 2) + "\n",
      { mode: 0o600 }
    ).catch(() => {})
  })

  return getBadgesState(root)
}

export async function runVarietyTask(
  root: string,
  params: { targetGames?: number; minutesPerGame?: number; cookie?: string; delayMs?: number }
): Promise<BadgesState> {
  if (await isPidRunning(root)) {
    throw new BadgesControlError("Tiến trình đang chạy. Vui lòng chờ hoặc bấm dừng.", 409)
  }

  const token = await readToken(root)
  const targetGames = Math.max(1, Number(params.targetGames || 105))
  const minutesPerGame = Math.max(0.5, Number(params.minutesPerGame || 1))
  const cookie = String(params.cookie || "").trim()
  const delayMs = Math.max(100, Number(params.delayMs || 300))

  await mkdir(root, { recursive: true })
  const logPath = join(root, "badge.log")
  const output = openSync(logPath, "w", 0o600)
  writeSync(output, "\n--- [VARIETY] Bắt đầu lúc " + new Date().toISOString() + " ---\n")

  const child = spawn(process.execPath, ["dist/game-variety/index.js"], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      TOKEN: token,
      TARGET_GAMES: String(targetGames),
      MINUTES_PER_GAME: String(minutesPerGame),
      COOKIE: cookie,
      DELAY_MS: String(delayMs)
    },
    stdio: ["ignore", "pipe", "pipe"]
  })

  try {
    await writeFile(join(root, "badge.pid"), String(child.pid) + "\n", { mode: 0o600 })
    await writeFile(
      join(root, "badge-state.json"),
      JSON.stringify({ activeType: "variety", lastStartedAt: Date.now(), lastExitCode: null }, null, 2) + "\n",
      { mode: 0o600 }
    )
  } catch (err) {
    child.kill()
    closeSync(output)
    throw err
  }

  child.stdout?.on("data", chunk => writeSync(output, chunk))
  child.stderr?.on("data", chunk => writeSync(output, chunk))

  child.on("close", async code => {
    writeSync(output, "\n--- [VARIETY] Kết thúc với mã " + String(code !== null && code !== undefined ? code : -1) + " lúc " + new Date().toISOString() + " ---\n")
    closeSync(output)
    await rm(join(root, "badge.pid"), { force: true }).catch(() => {})
    const existing = await readFile(join(root, "badge-state.json"), "utf8")
      .then(JSON.parse)
      .catch(() => ({}))
    await writeFile(
      join(root, "badge-state.json"),
      JSON.stringify({ ...existing, lastExitCode: code !== null && code !== undefined ? code : -1 }, null, 2) + "\n",
      { mode: 0o600 }
    ).catch(() => {})
  })

  return getBadgesState(root)
}

export async function stopBadgeTask(root: string): Promise<BadgesState> {
  const path = join(root, "badge.pid")
  const pid = Number(await readFile(path, "utf8").catch(() => "0"))
  if (pid) {
    try {
      process.kill(pid, "SIGTERM")
    } catch {}
    await rm(path, { force: true }).catch(() => {})
  }
  return getBadgesState(root)
}
