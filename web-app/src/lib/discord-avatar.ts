// Discord avatar URL helpers, shared across account/group/member displays.

/** Custom avatar URL from a discord id + avatar hash. Returns null when there
 *  is no custom avatar (caller should fall back to `defaultAvatarUrl`). */
export function customAvatarUrl(
  discordId: string,
  hash: string | null | undefined,
  size = 64,
): string | null {
  if (!hash) return null
  const ext = hash.startsWith("a_") ? "gif" : "png"
  return `https://cdn.discordapp.com/avatars/${discordId}/${hash}.${ext}?size=${size}`
}

/** Default Discord avatar. For migrated (pomelo) accounts — discriminator "0" —
 *  the index is `(id >> 22) % 6`; legacy accounts use `discriminator % 5`.
 *  Mirrors discord.py's `User.default_avatar`. */
export function defaultAvatarUrl(
  discordId: string,
  discriminator?: string | null,
): string {
  let index: number
  if (!discriminator || discriminator === "0" || discriminator === "0000") {
    // (id >> 22) % 6 — use BigInt since ids exceed 2^53.
    try {
      index = Number((BigInt(discordId) >> 22n) % 6n)
    } catch {
      index = 0
    }
  } else {
    index = (parseInt(discriminator, 10) || 0) % 5
  }
  return `https://cdn.discordapp.com/embed/avatars/${index}.png`
}

/** Best avatar URL: the custom one if present, else the computed default. */
export function avatarUrlOrDefault(
  discordId: string,
  hash: string | null | undefined,
  discriminator?: string | null,
  size = 64,
): string {
  return customAvatarUrl(discordId, hash, size) ?? defaultAvatarUrl(discordId, discriminator)
}

/** `src` + `fallbackSrc` pair for `<AvatarImage>`. `src` is the custom avatar
 *  (which can 404 when a cached hash goes stale); `fallbackSrc` is the always-
 *  present default embed avatar the component swaps to on load error. */
export function avatarSrcPair(
  discordId: string,
  hash: string | null | undefined,
  discriminator?: string | null,
  size = 64,
): { src: string; fallbackSrc: string } {
  return {
    src: avatarUrlOrDefault(discordId, hash, discriminator, size),
    fallbackSrc: defaultAvatarUrl(discordId, discriminator),
  }
}
