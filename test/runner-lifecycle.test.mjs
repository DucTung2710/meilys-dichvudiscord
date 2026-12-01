// Run after `npm run build`. Covers the runner's pure stop decision and child cleanup; the sync loop itself lives in src/multi/index.ts.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { shouldStopMissingUnit } from '../dist/multi/unit-lifecycle.js'
import { terminateChildren } from '../dist/multi/child-shutdown.js'

test('a missing unit stops at once when disabled or stream/status, otherwise after 5 missed scans', () => {
  assert.equal(shouldStopMissingUnit('a/b:rpc', 1, true), true, 'explicitly disabled')
  assert.equal(shouldStopMissingUnit('a/b:stream', 1), true)
  assert.equal(shouldStopMissingUnit('a/b:status', 1), true)
  assert.equal(shouldStopMissingUnit('a/b:rpc', 4), false, 'a config being rewritten is not stopped')
  assert.equal(shouldStopMissingUnit('a/b:rpc', 5), true)
})

test('terminateChildren ends live children, escalates past SIGTERM, and skips exited ones', async () => {
  const node = code => spawn(process.execPath, ['-e', code], { stdio: 'ignore' })
  const polite = node('setInterval(() => {}, 1000)')
  const stubborn = node("process.on('SIGTERM', () => {}); setInterval(() => {}, 1000)")
  const done = node('')
  await new Promise(resolve => done.once('exit', resolve))
  await new Promise(resolve => setTimeout(resolve, 200))
  const started = Date.now()
  await terminateChildren([polite, stubborn, done, polite], 300)
  assert.ok(Date.now() - started < 5000)
  for (const child of [polite, stubborn]) assert.ok(child.exitCode !== null || child.signalCode !== null, 'child ended')
})
