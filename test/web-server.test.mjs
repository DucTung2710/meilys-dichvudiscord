// Black-box tests of the built web server: run `npm test` (builds first).
// Each server runs in its own temp dir with no .env; Discord is mocked by fixtures/mock-discord.mjs, nothing leaves the machine.
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomBytes } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { WebStorage } from '../dist/web/storage.js'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const MOCK = new URL('./fixtures/mock-discord.mjs', import.meta.url).href
const BUYER = '111111111111111111', FRIEND = '222222222222222222', ADMIN = '444444444444444444'
const KEY = randomBytes(32).toString('hex')
const dirs = [], servers = []
after(async () => {
  // Windows keeps the data dir locked until the server has really exited.
  await Promise.all(servers.map(child => child.exitCode !== null || child.signalCode !== null ? null : new Promise(resolve => { child.once('exit', resolve); child.kill('SIGKILL') })))
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
})

const freePort = () => new Promise(resolve => { const s = createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)) }) })

function makeDataDir() {
  const dir = mkdtempSync(join(tmpdir(), 'su-web-')); dirs.push(dir)
  for (const sub of ['accounts', 'accounts-disabled', 'stream-users', 'media']) mkdirSync(join(dir, sub))
  const storage = new WebStorage({ billingDatabaseFile: join(dir, 'billing.sqlite'), sessionDatabaseFile: join(dir, 'sessions.sqlite'), defaultPrice: 30000 })
  for (const [id, name] of [[BUYER, 'buyer'], [FRIEND, 'friend'], [ADMIN, 'boss']]) {
    storage.ensureFreePlan(id, name)
    storage.saveSession('sid' + name, { id, username: name, avatar: null, allowed: true, expires: Date.now() + 3600000 })
  }
  const slots = Object.fromEntries(Object.entries(storage.loadBilling().users).map(([id, user]) => [id, user.slots[0].id]))
  storage.close()
  return { dir, slots }
}

// Resolves once the server listens, or with its exit code and output if it stops first.
async function startServer(dir, extraEnv = {}) {
  const port = await freePort()
  const env = {
    PATH: process.env.PATH, SYSTEMROOT: process.env.SYSTEMROOT, WEB_HOST: '127.0.0.1', WEB_PORT: String(port), WEB_ASSET_DIR: join(ROOT, 'src/web'),
    ADMIN_IDS: ADMIN, TOKEN_ENCRYPTION_KEY: KEY, TEST_CLOCK_FILE: join(dir, 'clock'),
    BOT_TOKEN: 'test-bot-token', DISCORD_CLIENT_SECRET: 'test-secret', DISCORD_REDIRECT_URI: `http://127.0.0.1:${port}/auth/discord/callback`, ...extraEnv,
  }
  const child = spawn(process.execPath, ['--import', MOCK, join(ROOT, 'dist/web/index.js')], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] })
  servers.push(child)
  let log = ''
  child.stdout.on('data', data => { log += data }); child.stderr.on('data', data => { log += data })
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('server did not start:\n' + log)), 15000)
    child.stdout.on('data', () => { if (log.includes('listening')) { clearTimeout(timer); resolve({ child, port, base: `http://127.0.0.1:${port}`, log: () => log }) } })
    child.once('exit', code => { clearTimeout(timer); resolve({ child, exitCode: code, log: () => log }) })
  })
}

const call = (base, path, { who, body, cookie } = {}) => fetch(base + path, {
  method: body ? 'POST' : 'GET', redirect: 'manual',
  headers: { ...(who || cookie ? { cookie: [who && 'web_session=sid' + who, cookie].filter(Boolean).join('; ') } : {}), ...(body ? { 'content-type': 'application/json' } : {}) },
  body: body ? JSON.stringify(body) : undefined,
})
const fakeToken = (id, name, extra = '') => `tok-${id}-${name}-${extra}padpadpadpadpad`

const data = makeDataDir()
const server = await startServer(data.dir)
const { base } = server

test('access control: no session, normal user on admin routes, another user\'s slot', async () => {
  assert.equal((await call(base, '/api/billing/bind', { body: { slotId: data.slots[BUYER], token: fakeToken(BUYER, 'buyer') } })).status, 401)
  assert.equal((await call(base, '/api/admin/gifts', { who: 'buyer' })).status, 403)
  assert.equal((await call(base, '/api/admin/gifts', { who: 'buyer', body: { planId: 'pluna', durationDays: 7 } })).status, 403)
  assert.equal((await call(base, '/api/billing/token', { who: 'buyer', body: { ownerId: FRIEND, slotId: data.slots[FRIEND], token: fakeToken(FRIEND, 'friend') } })).status, 403)
  const foreign = await call(base, '/api/billing/bind', { who: 'buyer', body: { ownerId: FRIEND, slotId: data.slots[FRIEND], token: fakeToken('777777777777777777', 'intruder') } })
  assert.equal(foreign.status, 403)
  assert.equal((await call(base, '/api/admin/gifts', { who: 'boss' })).status, 200, 'admin still allowed')
})

test('bind: rejects malformed and unknown tokens, binds a valid one encrypted, refuses a concurrent bind of the same slot', async () => {
  assert.equal((await call(base, '/api/billing/bind', { who: 'buyer', body: { slotId: data.slots[BUYER], token: 'short' } })).status, 400)
  assert.equal((await call(base, '/api/billing/bind', { who: 'buyer', body: { slotId: data.slots[BUYER], token: 'not-a-discord-token-xxxxxxxxxxxx' } })).status, 400, 'Discord says 401')

  const slow = fakeToken('666666666666666666', 'buyeralt', 'slow')
  const [first, second] = await Promise.all([
    call(base, '/api/billing/bind', { who: 'buyer', body: { slotId: data.slots[BUYER], token: slow } }),
    new Promise(resolve => setTimeout(resolve, 100)).then(() => call(base, '/api/billing/bind', { who: 'buyer', body: { slotId: data.slots[BUYER], token: fakeToken('888888888888888888', 'other') } })),
  ])
  assert.deepEqual([first.status, second.status], [200, 409])

  const [folder] = readdirSync(join(data.dir, 'accounts', 'buyer'))
  const stored = readFileSync(join(data.dir, 'accounts', 'buyer', folder, 'token.json'), 'utf8')
  assert.ok(!stored.includes(slow), 'token is not stored in clear text')
  assert.equal(JSON.parse(stored).algorithm, 'aes-256-gcm')

  const sameId = await call(base, '/api/billing/bind', { who: 'friend', body: { slotId: data.slots[FRIEND], token: fakeToken('666666666666666666', 'buyeralt') } })
  assert.equal(sameId.status, 409, 'one Discord account cannot be bound to two slots')
})

test('OAuth state: missing, wrong, reused and expired states are rejected', async () => {
  const start = async () => {
    const response = await call(base, '/auth/discord')
    assert.equal(response.status, 302)
    return new URL(response.headers.get('location')).searchParams.get('state')
  }
  const callback = (state, cookieState = state, code = 'good') => call(base, `/auth/discord/callback?code=${code}${state ? '&state=' + state : ''}`, { cookie: cookieState ? 'oauth_state=' + cookieState : '' })

  const state = await start()
  assert.equal((await callback(null, state)).status, 400, 'missing state')
  assert.equal((await callback('wrong-' + state, state)).status, 400, 'state not issued')
  assert.equal((await callback(state, 'other-cookie')).status, 400, 'state does not match its cookie')
  const ok = await callback(state)
  assert.equal(ok.status, 302)
  assert.match(ok.headers.get('set-cookie'), /web_session=[^;]+;/)
  assert.equal((await callback(state)).status, 400, 'state is single use')

  const late = await start()
  writeFileSync(join(data.dir, 'clock'), String(11 * 60 * 1000))
  try { assert.equal((await callback(late)).status, 400, 'state older than 10 minutes') } finally { writeFileSync(join(data.dir, 'clock'), '0') }
})

test('only one web process may use a data directory; a crashed one does not block the next start', async () => {
  const second = await startServer(data.dir)
  assert.equal(second.exitCode, 1)
  assert.match(second.log(), /Another web process already holds/)

  const other = makeDataDir()
  const crashed = await startServer(other.dir)
  assert.ok(crashed.port)
  crashed.child.kill('SIGKILL')
  await new Promise(resolve => crashed.child.once('exit', resolve))
  const restarted = await startServer(other.dir)
  assert.ok(restarted.port, 'starts again after a crash:\n' + restarted.log())
  restarted.child.kill()
})
