/* eslint-disable react-refresh/only-export-components */
import * as React from "react"

export type ScopeKind = "account" | "group"

export type Scope = {
  kind: ScopeKind
  id: number
}

const ScopeContext = React.createContext<Scope | undefined>(undefined)

export function ScopeProvider({
  scope,
  children,
}: {
  scope: Scope
  children: React.ReactNode
}) {
  const value = React.useMemo(() => scope, [scope.kind, scope.id])
  return <ScopeContext.Provider value={value}>{children}</ScopeContext.Provider>
}

/** The active account/group scope, derived from the URL by the scope layout.
 *  Throws if used outside a scope layout — every feature page lives under one. */
export function useScope(): Scope {
  const ctx = React.useContext(ScopeContext)
  if (!ctx) throw new Error("useScope must be used within a ScopeProvider")
  return ctx
}

/** Like `useScope` but returns `null` outside a scope layout. Used by shared
 *  chrome (e.g. the sidebar) that also renders on scope-less pages like /admin. */
export function useScopeOptional(): Scope | null {
  return React.useContext(ScopeContext) ?? null
}

/** The URL base for the current scope, e.g. `/account/42` or `/group/7`. */
export function scopeBase(scope: Scope): string {
  return `/${scope.kind}/${scope.id}`
}

export function useScopeBase(): string {
  return scopeBase(useScope())
}
