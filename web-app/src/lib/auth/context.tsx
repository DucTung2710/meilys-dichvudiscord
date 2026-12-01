/* eslint-disable react-refresh/only-export-components */
import * as React from "react"

import {
  accountsApi,
  authApi,
  type Account,
  type ApiUser,
  type DiscordProfile,
} from "@/lib/api/auth"
import { ApiError, bindAuth } from "@/lib/api/client"
import { reportMetricsOnce } from "@/lib/api/metrics"
import { systemApi, type SystemStatus } from "@/lib/api/system"
import { autoDetectGeo } from "@/lib/auto-detect-geo"

type Status = "loading" | "authed" | "anon"

type AuthContextValue = {
  status: Status
  user: ApiUser | null
  discordProfile: DiscordProfile | null
  accounts: Account[]
  accountsLoaded: boolean
  refreshAccounts: () => Promise<void>
  systemStatus: SystemStatus | null
  refreshSystemStatus: () => Promise<void>
  accessToken: () => string | null
  /** Re-fetch `/auth/me` and update `user` — e.g. after a plan purchase so the
   *  effective tier reflects immediately without a full reload. */
  refreshUser: () => Promise<void>
  startDiscordLogin: (challengeToken: string) => Promise<void>
  completeDiscordLogin: (code: string, state: string) => Promise<void>
  logout: () => Promise<void>
  devLogin: () => void
  isAdmin: boolean
}

const AuthContext = React.createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<ApiUser | null>(null)
  const [discordProfile, setDiscordProfile] = React.useState<DiscordProfile | null>(null)
  const [accounts, setAccounts] = React.useState<Account[]>([])
  const [accountsLoaded, setAccountsLoaded] = React.useState(false)
  const [systemStatus, setSystemStatus] = React.useState<SystemStatus | null>(null)
  const [status, setStatus] = React.useState<Status>("loading")
  const tokenRef = React.useRef<string | null>(null)
  const bootstrapped = React.useRef(false)

  const isAdmin = React.useMemo(() => {
    if (!user || user.flags === undefined) return false
    return (user.flags & (1 << 11)) !== 0
  }, [user])

  const loadDiscordProfile = React.useCallback(async () => {
    const token = tokenRef.current
    if (!token) return
    try {
      const profile = await authApi.discordProfile(token)
      setDiscordProfile(profile)
    } catch {
      setDiscordProfile(null)
    }
  }, [])

  const refreshAccounts = React.useCallback(async () => {
    const token = tokenRef.current
    if (!token) {
      setAccounts([])
      setAccountsLoaded(true)
      return
    }
    try {
      const list = await accountsApi.list(token)
      setAccounts(list)
      setAccountsLoaded(true)
    } catch {
      setAccounts([])
      setAccountsLoaded(true)
    }
  }, [])

  const refreshSystemStatus = React.useCallback(async () => {
    const token = tokenRef.current
    if (!token) {
      setSystemStatus(null)
      return
    }
    try {
      const s = await systemApi.status(token)
      setSystemStatus(s)
    } catch {
      setSystemStatus(null)
    }
  }, [])

  React.useEffect(() => {
    bindAuth(tokenRef, () => {
      tokenRef.current = null
      setUser(null)
      setDiscordProfile(null)
      setAccounts([])
      setAccountsLoaded(false)
      setSystemStatus(null)
      setStatus("anon")
    })
    if (bootstrapped.current) return
    bootstrapped.current = true
    ;(async () => {
      try {
        const bundle = await authApi.refresh()
        tokenRef.current = bundle.access_token
        setUser(bundle.user)
        setStatus("authed")
        void loadDiscordProfile()
        void refreshAccounts()
        void refreshSystemStatus()
        void reportMetricsOnce(bundle.access_token)
        void autoDetectGeo(bundle.access_token)
      } catch {
        tokenRef.current = null
        setUser(null)
        setDiscordProfile(null)
        setAccounts([])
        setSystemStatus(null)
        setStatus("anon")
      }
    })()
  }, [loadDiscordProfile, refreshAccounts, refreshSystemStatus])

  const startDiscordLogin = React.useCallback(async (challengeToken: string) => {
    const { authorize_url } = await authApi.start(challengeToken)
    window.location.href = authorize_url
  }, [])

  const completeDiscordLogin = React.useCallback(
    async (code: string, state: string) => {
      const bundle = await authApi.callback(code, state)
      tokenRef.current = bundle.access_token
      setUser(bundle.user)
      setStatus("authed")
      void loadDiscordProfile()
      void refreshAccounts()
      void refreshSystemStatus()
      void reportMetricsOnce(bundle.access_token)
    },
    [loadDiscordProfile, refreshAccounts, refreshSystemStatus]
  )

  const logout = React.useCallback(async () => {
    const token = tokenRef.current
    if (token) {
      try {
        await authApi.logout(token)
      } catch (e) {
        if (!(e instanceof ApiError)) throw e
      }
    }
    tokenRef.current = null
    setUser(null)
    setDiscordProfile(null)
    setAccounts([])
    setAccountsLoaded(false)
    setSystemStatus(null)
    setStatus("anon")
  }, [])

  const accessToken = React.useCallback(() => tokenRef.current, [])

  const refreshUser = React.useCallback(async () => {
    const token = tokenRef.current
    if (!token) return
    try {
      const fresh = await authApi.me(token)
      setUser(fresh)
    } catch {
      /* leave the cached user in place on a transient failure */
    }
  }, [])

  const devLogin = React.useCallback(() => {
    if (!__DEV__) return
    tokenRef.current = "dev-mode-token"
    setUser({
      id: 0,
      discord_id: "dev",
      email: "dev@local",
      username: "dev",
      avatar: null,
      premium: false,
      plan: "free",
      created_at: new Date().toISOString(),
      last_login_at: null,
      flags: 1 << 11,
    })
    setAccounts([
      {
        id: 0,
        discord_id: "dev",
        username: "dev-account",
        global_name: null,
        avatar: null,
        premium_type: null,
        platform: "discord",
        created_at: new Date().toISOString(),
      },
    ])
    setAccountsLoaded(true)
    setStatus("authed")
  }, [])

  const value = React.useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      discordProfile,
      accounts,
      accountsLoaded,
      refreshAccounts,
      systemStatus,
      refreshSystemStatus,
      accessToken,
      refreshUser,
      startDiscordLogin,
      completeDiscordLogin,
      logout,
      devLogin,
      isAdmin,
    }),
    [
      status,
      user,
      discordProfile,
      accounts,
      accountsLoaded,
      refreshAccounts,
      systemStatus,
      refreshSystemStatus,
      accessToken,
      refreshUser,
      startDiscordLogin,
      completeDiscordLogin,
      logout,
      devLogin,
      isAdmin,
    ]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used within AuthProvider")
  return ctx
}