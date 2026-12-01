import { createHash, randomUUID } from "node:crypto"

/**
 * Generates Discord executable_fingerprint for a given user ID.
 * Matches Discord client-side PE binary fingerprint algorithm:
 * 146 bytes containing flags, PE timestamp, size, sha256 hashes, and XOR obfuscation.
 */
export function generateExecutableFingerprint(userId: string, machineGuid?: string): string {
  const guid = machineGuid || randomUUID()
  const enc = (str: string) => Buffer.from(str, "utf8")
  const sha256 = (data: Buffer) => createHash("sha256").update(data).digest()

  const machineUserHash = sha256(enc(guid + userId))
  const headerHash = sha256(enc("pe_header_" + userId))
  const sectionHash = sha256(enc("pe_section_" + userId))
  const certHash = sha256(enc("pe_cert_" + userId))

  const buf = Buffer.alloc(146)
  buf[0] = 1
  buf[1] = 1
  buf.writeBigUInt64LE(65432100n, 2)
  buf.writeUInt32LE(1690000000, 10)
  buf.writeUInt32LE(0x02500000, 14)
  headerHash.copy(buf, 18)
  machineUserHash.copy(buf, 50)
  sectionHash.copy(buf, 82)
  certHash.copy(buf, 114)

  const key = sha256(enc(userId + "https://discord.com/careers"))
  for (let i = 1; i < buf.length; i++) {
    buf[i] ^= key[(i - 1) & 31]
  }

  return buf.toString("base64")
}
