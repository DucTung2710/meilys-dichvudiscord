// Client-side Discord user-token structural check — UX ONLY. Mirrors the
// backend `token_parse::parse_token` shape so the add-tokens modal can grey out
// obviously-malformed rows before submit. The backend re-validates every token
// server-side; never trust this for anything but hints.

function b64urlDecode(s: string): Uint8Array | null {
  try {
    const norm = s.replace(/-/g, "+").replace(/_/g, "/").replace(/=+$/, "")
    const bin = atob(norm)
    const out = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
    return out
  } catch {
    return null
  }
}

/** Parse the leading segment into a decimal discord_id, or null if the token
 *  isn't structurally a 3-part token with a decodable ascii id. */
export function parseTokenId(token: string): string | null {
  const parts = token.split(".")
  if (parts.length !== 3) return null
  const idBytes = b64urlDecode(parts[0])
  if (!idBytes || idBytes.length === 0) return null
  let did = ""
  for (const b of idBytes) {
    if (b > 0x7f) return null // non-ascii
    did += String.fromCharCode(b)
  }
  if (!/^\d+$/.test(did)) return null
  return did
}

export function isStructurallyValidToken(token: string): boolean {
  return parseTokenId(token) !== null
}

const DISCORD_EPOCH = 1420070400000

/** Base64url-encode an ASCII string (no padding), matching how a token's first
 *  segment encodes the decimal discord_id. */
function b64urlEncodeAscii(s: string): string {
  let bin = ""
  for (let i = 0; i < s.length; i++) bin += String.fromCharCode(s.charCodeAt(i))
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

/** Build a fake snowflake for `whenMs`, offset by `seq` ms so a batch of them
 *  differ. The exact bit layout doesn't matter — this is only a placeholder to
 *  show the user the *shape* of a token's leading segment. */
function fakeSnowflake(whenMs: number, seq: number): string {
  const ms = BigInt(Math.floor(whenMs) - DISCORD_EPOCH + seq)
  // (timestamp << 22) | random worker/process/increment bits.
  const rand = BigInt(Math.floor(Math.random() * (1 << 22)))
  const id = (ms << 22n) | rand
  return id.toString()
}

/** Generate an `n`-line placeholder of realistic-looking token *first segments*
 *  (base64url of a current-timestamp snowflake). UX-only — shows the paste box's
 *  expected format without displaying any real token. */
export function sampleTokenPlaceholder(now: number, n = 3): string {
  const lines: string[] = []
  for (let i = 0; i < n; i++) {
    lines.push(`${b64urlEncodeAscii(fakeSnowflake(now, i))}...`)
  }
  return lines.join("\n")
}
