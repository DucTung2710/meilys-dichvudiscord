import { DatabaseSync } from 'node:sqlite'

// Module-level reference: a collected DatabaseSync closes and would silently drop the lock.
const held = new Set<DatabaseSync>()

// Sessions, OAuth state and token-mutation locks live in this process's memory, so two web
// processes on one data directory would split them. This holds an exclusive SQLite lock for the
// process lifetime; the OS drops it on exit or crash, so a dead process never leaves a stale lock.
export function acquireWebInstanceLock(file: string) {
  const db = new DatabaseSync(file)
  try {
    db.exec('PRAGMA busy_timeout = 0; PRAGMA locking_mode = EXCLUSIVE; BEGIN EXCLUSIVE;')
  } catch (error) {
    db.close()
    if (/locked|busy/i.test(error instanceof Error ? error.message : String(error))) {
      throw new Error(`Another web process already holds ${file}. Only one web process may use this data directory; stop the other one first.`)
    }
    throw error
  }
  held.add(db)
  return () => { held.delete(db); db.close() }
}
