// Console-script token pairing, fully in the browser: the /select tab keeps an AES key in
// localStorage, the script on discord.com encrypts the token with it and opens
// /register/callback, which decrypts it (same origin, same storage) and binds it via Meilys.
import { bindPersonalToken, type PersonalSlot } from "@/astra/lib/token-workspace";
import { MeilysError } from "@/astra/lib/meilys";
import type { VerifiedAccountDto } from "@/astra/components/select/AddTokenDialog";

const TTL_MS = 10 * 60 * 1000;
const keyOf = (state: string) => `astra_reg_${state}`;
const doneOf = (state: string) => `astra_reg_done_${state}`;

function toB64(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes));
}

function fromB64(text: string): Uint8Array<ArrayBuffer> {
  const b64 = text.replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4)), (c) => c.charCodeAt(0));
}

export function slotToAccount(slot: PersonalSlot): VerifiedAccountDto {
  return {
    discordId: slot.discordId || slot.id,
    username: slot.username,
    globalName: slot.displayName,
    avatar: null,
    avatarUrl: slot.avatarUrl,
    bannerUrl: slot.bannerUrl ?? null,
    bannerColor: slot.bannerColor ?? null,
    premiumType: slot.premiumType ?? null,
    tokenMask: slot.tokenMask,
  };
}

export function startRegistration(): { state: string; aesKeyB64: string; expiresAt: string } {
  const state = toB64(crypto.getRandomValues(new Uint8Array(18))).replace(/[+/=]/g, "x");
  const aesKeyB64 = toB64(crypto.getRandomValues(new Uint8Array(32)));
  const exp = Date.now() + TTL_MS;
  localStorage.setItem(keyOf(state), JSON.stringify({ key: aesKeyB64, exp }));
  return { state, aesKeyB64, expiresAt: new Date(exp).toISOString() };
}

export function readRegistrationDone(state: string): VerifiedAccountDto | null {
  try {
    return JSON.parse(localStorage.getItem(doneOf(state)) || "null");
  } catch {
    return null;
  }
}

/** Runs on /register/callback: decrypt the payload, bind the token, publish the account. */
export async function completeRegistration(state: string, payload: string): Promise<VerifiedAccountDto> {
  const raw = localStorage.getItem(keyOf(state));
  const entry = raw ? (JSON.parse(raw) as { key: string; exp: number }) : null;
  if (!entry || entry.exp < Date.now()) {
    throw new Error("Phiên lấy token đã hết hạn hoặc không mở từ trình duyệt này. Hãy tạo script mới.");
  }
  const bytes = fromB64(payload);
  const key = await crypto.subtle.importKey("raw", fromB64(entry.key), "AES-GCM", false, ["decrypt"]);
  const plain = await crypto.subtle
    .decrypt({ name: "AES-GCM", iv: bytes.slice(0, 12) }, key, bytes.slice(12))
    .catch(() => {
      throw new Error("Không giải mã được token.");
    });
  const slot = await bindPersonalToken(new TextDecoder().decode(plain)).catch((err: unknown) => {
    throw err instanceof MeilysError && err.message === "quota_exceeded"
      ? new Error("Gói hiện tại đã hết slot token. Hãy gia hạn hoặc nâng cấp gói.")
      : err;
  });
  const account = slotToAccount(slot);
  localStorage.removeItem(keyOf(state));
  localStorage.setItem(doneOf(state), JSON.stringify(account));
  return account;
}
