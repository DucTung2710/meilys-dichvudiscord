import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { fetch } from 'undici'
import type { Game } from './types.js'

const GAMES_CDN_URL = 'https://cdn.discordapp.com/detectables/games.json'
const CACHE_DIR = '.cache'
const CACHE_FILE = join(CACHE_DIR, 'detectable-games.json')

interface RawDetectableExecutable {
  name?: string
  os?: string
}

interface RawDetectableGame {
  id?: string | number
  name?: string
  executables?: RawDetectableExecutable[]
}

function parseDetectableGames(raw: string): Game[] {
  const list = JSON.parse(raw) as RawDetectableGame[]
  const games: Game[] = []
  const seen = new Set<string>()

  for (const item of list) {
    const id = String(item.id || '').trim()
    if (!id || !/^\d+$/.test(id) || seen.has(id)) continue

    const winExe = item.executables?.find(e => e.os === 'win32' && e.name)?.name
    if (!winExe) continue

    seen.add(id)
    games.push({
      id,
      name: item.name?.trim() || 'Unknown Game',
      exe: winExe
    })
  }

  return games
}

export async function loadDetectableGames(): Promise<Game[]> {
  try {
    const cached = await readFile(CACHE_FILE, 'utf8')
    const parsed = parseDetectableGames(cached)
    if (parsed.length > 0) return parsed
  } catch {}

  const res = await fetch(GAMES_CDN_URL, {
    headers: { 'User-Agent': 'Mozilla/5.0' }
  })
  if (!res.ok) {
    throw new Error(`Failed to download games catalog from CDN: HTTP ${res.status}`)
  }

  const raw = await res.text()
  const games = parseDetectableGames(raw)
  if (games.length === 0) {
    throw new Error('No valid win32 games found in games catalog')
  }

  try {
    await mkdir(CACHE_DIR, { recursive: true })
    await writeFile(CACHE_FILE, raw, 'utf8')
  } catch {}

  return games
}
