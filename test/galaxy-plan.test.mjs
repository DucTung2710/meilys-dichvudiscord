// Run after `npm run build`: node --test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { WebStorage } from '../dist/web/storage.js'
import { FREE_EXPIRES_AT } from '../dist/web/free-plan.js'

const ADMIN = '111111111111111111'
const open = dir => new WebStorage({ billingDatabaseFile: join(dir, 'billing.sqlite'), sessionDatabaseFile: join(dir, 'sessions.sqlite'), defaultPrice: 30000 })

test('Galaxy: admin assignment gives 100 slots, buying it is refused, old databases accept it', () => {
  const dir = mkdtempSync(join(tmpdir(), 'su-galaxy-'))
  // A database created before Galaxy existed: its CHECK list must be rebuilt without losing rows.
  const old = new DatabaseSync(join(dir, 'billing.sqlite'))
  old.exec("CREATE TABLE billing_plans(owner_id TEXT PRIMARY KEY,plan_id TEXT NOT NULL CHECK(plan_id IN ('pluna','pterra','psol')),starts_at INTEGER NOT NULL,expires_at INTEGER NOT NULL,version INTEGER NOT NULL); INSERT INTO billing_plans VALUES('222222222222222222','psol',1,2,3)")
  old.close()
  const storage = open(dir)
  try {
    storage.ensureFreePlan(ADMIN, 'admin')
    const kept = storage.billingDb.prepare("SELECT plan_id FROM billing_plans WHERE owner_id='222222222222222222'").get()
    assert.equal(kept.plan_id, 'psol', 'migration keeps existing plans')

    assert.throws(() => storage.purchasePlan(ADMIN, 'pgalaxy', 'r'.repeat(20), 0), /Galaxy/)

    storage.adminChangePlan(ADMIN, 'pgalaxy')
    const after = storage.adminSetPlanExpiresAt(ADMIN, FREE_EXPIRES_AT).users[ADMIN]
    assert.equal(after.plan.id, 'pgalaxy')
    assert.equal(after.slots.filter(slot => !slot.parked).length, 100)
    assert.throws(() => storage.purchasePlan(ADMIN, 'psol', 's'.repeat(20), after.plan.version), /Galaxy/, 'buying over Galaxy would overwrite it')
  } finally {
    storage.close()
    rmSync(dir, { recursive: true, force: true })
  }
})
