// Run after `npm run build`: node --test test/gift-link.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { WebStorage } from '../dist/web/storage.js'
import { FREE_EXPIRES_AT } from '../dist/web/free-plan.js'

const DAY = 86400000
const BUYER = '111111111111111111', FRIEND = '222222222222222222', OTHER = '333333333333333333', ADMIN = '444444444444444444'
const status = code => error => error.status === code

function withStorage(run, setup) {
  const dir = mkdtempSync(join(tmpdir(), 'su-gift-'))
  if (setup) setup(join(dir, 'billing.sqlite'))
  const storage = new WebStorage({ billingDatabaseFile: join(dir, 'billing.sqlite'), sessionDatabaseFile: join(dir, 'sessions.sqlite'), defaultPrice: 30000 })
  try {
    for (const [id, name] of [[BUYER, 'buyer'], [FRIEND, 'friend'], [OTHER, 'other'], [ADMIN, 'admin']]) storage.ensureFreePlan(id, name)
    const state = storage.loadBilling(); state.users[BUYER].balance = 200000; storage.saveBilling(state)
    return run(storage)
  } finally { storage.close(); rmSync(dir, { recursive: true, force: true }) }
}
const plan = (storage, id) => storage.loadBilling().users[id].plan

test('buying with balance charges once per requestId and makes a 16 + 10 character link', () => withStorage(storage => {
  const first = storage.buyGift(BUYER, 'pterra', 'req-aaaaaaaaaaaaaaaa')
  assert.match(first.gift.id, /^[A-Za-z0-9]{16}$/)
  assert.match(first.gift.offerCode, /^[A-Za-z0-9]{10}$/)
  assert.equal(first.balance, 145000)
  const again = storage.buyGift(BUYER, 'pterra', 'req-aaaaaaaaaaaaaaaa')
  assert.equal(again.gift.id, first.gift.id)
  assert.equal(again.balance, 145000, 'same request does not charge twice')
  assert.equal(storage.loadBillingDebits(BUYER).filter(debit => debit.kind === 'gift').length, 1)
  assert.throws(() => storage.buyGift(BUYER, 'pgalaxy', 'req-bbbbbbbbbbbbbbbb'), status(400))
  assert.throws(() => storage.buyGift(FRIEND, 'pluna', 'req-cccccccccccccccc'), status(402))
  assert.equal(storage.listGifts(BUYER).length, 1)
}))

test('a buyer on Sol or Galaxy can still buy a Luna gift', () => withStorage(storage => {
  storage.adminChangePlan(BUYER, 'pgalaxy'); storage.adminSetPlanExpiresAt(BUYER, FREE_EXPIRES_AT)
  assert.equal(storage.buyGift(BUYER, 'pluna', 'req-dddddddddddddddd').gift.planId, 'pluna')
  assert.equal(plan(storage, BUYER).id, 'pgalaxy', 'buying a gift does not touch the buyer plan')
}))

test('claim: Free gets the plan and slots once; a second claim by anyone fails', () => withStorage(storage => {
  const { gift } = storage.buyGift(BUYER, 'pterra', 'req-eeeeeeeeeeeeeeee')
  const now = Date.now()
  const { state } = storage.claimGift(gift.id, gift.offerCode, FRIEND, 'friend', now)
  assert.equal(state.users[FRIEND].plan.id, 'pterra')
  assert.ok(Math.abs(state.users[FRIEND].plan.expiresAt - (now + 30 * DAY)) < 1000)
  assert.equal(state.users[FRIEND].slots.filter(slot => !slot.parked && slot.expiresAt > now).length, 4)
  assert.throws(() => storage.claimGift(gift.id, gift.offerCode, FRIEND, 'friend'), status(409))
  assert.throws(() => storage.claimGift(gift.id, gift.offerCode, OTHER, 'other'), status(409))
  const used = storage.findGift(gift.id, gift.offerCode)
  assert.equal(used.status, 'expired', 'a used link expires at once')
  assert.equal(used.claimedUsername, 'friend')
}))

test('claim: the same plan still running is extended by 30 days', () => withStorage(storage => {
  storage.adminChangePlan(FRIEND, 'pluna')
  const before = plan(storage, FRIEND).expiresAt
  const { gift } = storage.buyGift(BUYER, 'pluna', 'req-ffffffffffffffff')
  storage.claimGift(gift.id, gift.offerCode, FRIEND, 'friend')
  assert.equal(plan(storage, FRIEND).expiresAt, before + 30 * DAY)
}))

test('claim: a higher plan or Galaxy is refused and the gift stays active', () => withStorage(storage => {
  storage.adminChangePlan(FRIEND, 'psol')
  storage.adminChangePlan(ADMIN, 'pgalaxy'); storage.adminSetPlanExpiresAt(ADMIN, FREE_EXPIRES_AT)
  const { gift } = storage.buyGift(BUYER, 'pluna', 'req-gggggggggggggggg')
  assert.throws(() => storage.claimGift(gift.id, gift.offerCode, FRIEND, 'friend'), error => error.status === 409 && /Sol/.test(error.message))
  assert.throws(() => storage.claimGift(gift.id, gift.offerCode, ADMIN, 'admin'), status(409))
  assert.equal(storage.findGift(gift.id, gift.offerCode).status, 'active')
  assert.equal(plan(storage, FRIEND).id, 'psol')
  storage.claimGift(gift.id, gift.offerCode, OTHER, 'other')
  assert.equal(plan(storage, OTHER).id, 'pluna')
}))

test('claim: a wrong offer code is a 404', () => withStorage(storage => {
  const { gift } = storage.buyGift(BUYER, 'pluna', 'req-hhhhhhhhhhhhhhhh')
  assert.throws(() => storage.claimGift(gift.id, 'WRONGCODE1', FRIEND, 'friend'), status(404))
  assert.equal(storage.findGift(gift.id, 'WRONGCODE1'), null)
}))

test('admin gifts: free to create, custom days, revoked links cannot be claimed', () => withStorage(storage => {
  const gift = storage.createAdminGift('boss', 'psol', 7)
  assert.equal(gift.price, 0)
  assert.equal(gift.buyerId, 'admin')
  const now = Date.now()
  storage.claimGift(gift.id, gift.offerCode, FRIEND, 'friend', now)
  assert.ok(Math.abs(plan(storage, FRIEND).expiresAt - (now + 7 * DAY)) < 1000)
  const revoked = storage.createAdminGift('boss', 'pluna', 30)
  storage.revokeGift(revoked.id)
  assert.throws(() => storage.revokeGift(revoked.id), status(409))
  assert.throws(() => storage.claimGift(revoked.id, revoked.offerCode, OTHER, 'other'), status(409))
  assert.throws(() => storage.createAdminGift('boss', 'pgalaxy', 30), status(400))
}))

test('old databases: the debit table is rebuilt to accept gift debits without losing rows', () => withStorage(storage => {
  assert.equal(storage.loadBillingDebits(BUYER).length, 1, 'old buy debit kept')
  storage.buyGift(BUYER, 'pluna', 'req-iiiiiiiiiiiiiiii')
  assert.deepEqual(storage.loadBillingDebits(BUYER).map(debit => debit.kind).sort(), ['buy', 'gift'])
}, file => {
  const db = new DatabaseSync(file)
  db.exec("CREATE TABLE billing_users(id TEXT PRIMARY KEY, username TEXT NOT NULL, balance INTEGER NOT NULL DEFAULT 0, slot_limit INTEGER NOT NULL DEFAULT 1, disabled INTEGER NOT NULL DEFAULT 0); INSERT INTO billing_users(id,username,balance) VALUES('" + BUYER + "','buyer',0); CREATE TABLE billing_debits(id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL REFERENCES billing_users(id) ON DELETE CASCADE, amount INTEGER NOT NULL CHECK (amount > 0), kind TEXT NOT NULL CHECK (kind IN ('buy','renew')), detail TEXT NOT NULL, created_at INTEGER NOT NULL); INSERT INTO billing_debits(user_id,amount,kind,detail,created_at) VALUES('" + BUYER + "',35000,'buy','Luna - 30 ngày',1)")
  db.close()
}))
