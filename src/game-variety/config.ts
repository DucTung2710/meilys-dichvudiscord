import { readFile } from 'node:fs/promises'
import { readStoredToken } from '../token-store.js'

export interface VarietyConfig {
  token?: string
  targetGames?: number
  minutesPerGame?: number
  cookie?: string
  fingerprint?: string
  delayMs?: number
}

export async function loadVarietyConfig(path: string): Promise<VarietyConfig> {
  try {
    const raw = await readFile(path, 'utf8')
    return JSON.parse(raw) as VarietyConfig
  } catch {
    return {}
  }
}

export async function resolveToken(tokenPath?: string, envToken?: string): Promise<string> {
  if (tokenPath) {
    try {
      const raw = await readFile(tokenPath, 'utf8')
      const token = readStoredToken(raw)
      if (token) return token
    } catch {}
  }
  return envToken?.trim() || ''
}
