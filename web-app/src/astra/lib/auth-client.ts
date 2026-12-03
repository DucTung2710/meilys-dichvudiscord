import { useSyncExternalStore } from "react";
import { getMe, logout } from "@/astra/lib/meilys";

export interface AuthUser {
  id: string;
  username: string;
  globalName: string | null;
  avatarUrl: string;
  bannerUrl?: string | null;
  bannerColor?: string | null;
  signedInAt: number;
  admin?: boolean;
}

const listeners = new Set<() => void>();
let cachedUser: AuthUser | null | undefined = undefined;
let inflight: Promise<void> | null = null;

function notify() {
  for (const listener of listeners) listener();
}

function ensureSessionLoaded() {
  if (inflight || cachedUser !== undefined) return;
  inflight = getMe()
    .then((me) => {
      cachedUser = me.loggedIn && me.user
        ? {
            id: me.user.id,
            username: me.user.username,
            globalName: null,
            avatarUrl: me.user.avatar || "/astra/astra-avatar.png",
            signedInAt: Date.now(),
            admin: me.admin,
          }
        : null;
    })
    .catch(() => {
      cachedUser = null;
    })
    .finally(() => {
      inflight = null;
      notify();
    });
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  ensureSessionLoaded();
  return () => {
    listeners.delete(callback);
  };
}

/**
 * `undefined` while the Meilys session is being checked, `null` when signed out,
 * otherwise the Discord user from `/api/me`.
 */
export function useAuthSession(): AuthUser | null | undefined {
  return useSyncExternalStore(subscribe, () => cachedUser, () => undefined);
}

export async function logoutSession(): Promise<void> {
  try {
    await logout();
  } finally {
    cachedUser = null;
    notify();
  }
}
