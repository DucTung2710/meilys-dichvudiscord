// Build-time constants injected by Vite's `define` (see vite.config.ts).
// Values come from VITE_* env vars but are substituted as raw string literals
// so `import.meta.env.VITE_*` never appears in the shipped bundle.
declare const __API_BASE_URL__: string
declare const __CLIENT_TOKENS__: readonly string[]
declare const __TURNSTILE_SITEKEY__: string
declare const __REQUEST_TTL_SEC__: string
declare const __COMMIT_SHA__: string
declare const __DEV__: boolean
