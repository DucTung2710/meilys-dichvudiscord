// Preloaded into the test web server (node --import): no request leaves the machine.
// Discord answers are canned; TEST_CLOCK_FILE holds a millisecond offset so tests can move time forward.
import { readFileSync } from 'node:fs'

const realNow = Date.now
if (process.env.TEST_CLOCK_FILE) Date.now = () => { let offset = 0; try { offset = Number(readFileSync(process.env.TEST_CLOCK_FILE, 'utf8')) || 0 } catch {} return realNow() + offset }

const realFetch = globalThis.fetch
globalThis.fetch = async (input, init = {}) => {
  const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url)
  if (url.hostname === '127.0.0.1') return realFetch(input, init)
  if (url.hostname !== 'discord.com') throw new TypeError('test: outbound request blocked to ' + url.hostname)
  const auth = new Headers(init.headers).get('authorization') || ''
  if (url.pathname === '/api/v10/oauth2/token') {
    return String(init.body).includes('code=good') ? Response.json({ access_token: 'oauth-access' }) : Response.json({ error: 'invalid_grant' }, { status: 400 })
  }
  if (url.pathname === '/api/v10/users/@me') {
    if (auth === 'Bearer oauth-access') return Response.json({ id: '555555555555555555', username: 'oauthuser', avatar: null })
    // Fake user tokens look like tok-<discord id>-<username>-<padding>; "slow" ones answer after 400 ms.
    const match = /^tok-(\d{17,20})-([a-z]+)-/.exec(auth)
    if (match) {
      if (auth.includes('slow')) await new Promise(resolve => setTimeout(resolve, 400))
      return Response.json({ id: match[1], username: match[2] })
    }
    return Response.json({ message: '401: Unauthorized' }, { status: 401 })
  }
  // One owned guild with one voice channel, so voice pickers have something to list.
  if (/^tok-/.test(auth)) {
    if (url.pathname === '/api/v10/users/@me/guilds') return Response.json([{ id: '900000000000000001', name: 'Test Guild', icon: null, owner: true, permissions: '8' }])
    if (url.pathname === '/api/v10/guilds/900000000000000001/channels') return Response.json([{ id: '900000000000000002', name: 'voice-test', type: 2, parent_id: null, permission_overwrites: [] }])
    if (url.pathname === '/api/v10/users/@me/guilds/900000000000000001/member') return Response.json({ roles: [] })
    if (url.pathname === '/api/v10/channels/900000000000000002') return Response.json({ id: '900000000000000002', guild_id: '900000000000000001', type: 2 })
    if (url.pathname.startsWith('/api/v10/users/@me/settings')) return Response.json({})
  }
  return Response.json({ message: 'not mocked' }, { status: 404 })
}
