// Run after `npm run build`.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { readStoredToken, serializeToken } from '../dist/token-store.js'

const TOKEN = 'mfa.test-token-value.not-real'
const withKey = (key, run) => { const old = process.env.TOKEN_ENCRYPTION_KEY; process.env.TOKEN_ENCRYPTION_KEY = key; try { return run() } finally { if (old === undefined) delete process.env.TOKEN_ENCRYPTION_KEY; else process.env.TOKEN_ENCRYPTION_KEY = old } }
const KEY = randomBytes(32).toString('hex')

test('encrypts with a fresh IV and decrypts back', () => withKey(KEY, () => {
  const a = serializeToken(TOKEN), b = serializeToken(TOKEN)
  assert.ok(!a.includes(TOKEN))
  assert.notEqual(a, b, 'random IV per write')
  assert.equal(readStoredToken(a), TOKEN)
}))

test('tampered ciphertext, tag or IV fails instead of returning garbage', () => withKey(KEY, () => {
  const envelope = JSON.parse(serializeToken(TOKEN))
  for (const field of ['ciphertext', 'tag', 'iv']) {
    const bytes = Buffer.from(envelope[field], 'base64'); bytes[0] ^= 1
    assert.throws(() => readStoredToken(JSON.stringify({ ...envelope, [field]: bytes.toString('base64') })), /Token decryption failed/, field)
  }
  assert.throws(() => readStoredToken(JSON.stringify({ ...envelope, iv: 'not base64!' })), /Token decryption failed/)
}))

test('wrong or malformed key is refused', () => {
  const stored = withKey(KEY, () => serializeToken(TOKEN))
  withKey(randomBytes(32).toString('hex'), () => assert.throws(() => readStoredToken(stored), /Token decryption failed/))
  withKey('abc', () => assert.throws(() => serializeToken(TOKEN), /TOKEN_ENCRYPTION_KEY/))
})

test('older plain formats still load', () => withKey(KEY, () => {
  assert.equal(readStoredToken(TOKEN + '\n'), TOKEN, 'bare token file')
  assert.equal(readStoredToken(JSON.stringify({ token: ' ' + TOKEN + ' ' })), TOKEN, '{ token } file')
  assert.equal(readStoredToken('  '), '')
}))
