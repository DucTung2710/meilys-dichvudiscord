import { Link, Navigate } from "react-router-dom"

import DarkVeil from "@/components/dark-veil"
import { LoginForm } from "@/components/login-form"
import { useAuth } from "@/lib/auth/context"

export function LoginPage() {
  const { status, devLogin } = useAuth()
  if (status === "authed") return <Navigate to="/dashboard" replace />

  return (
    <div className="relative isolate flex min-h-svh flex-col items-center justify-center gap-8 overflow-hidden p-6">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <DarkVeil hueShift={0} noiseIntensity={0} scanlineIntensity={0} speed={0.5} scanlineFrequency={0} warpAmount={0} />
      </div>
      <Link to="/" className="group/brand flex select-none items-center gap-2">
        <span className="relative inline-flex size-8 items-center justify-center">
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full bg-white/15 blur-md opacity-0 transition-opacity duration-300 group-hover/brand:opacity-100 group-hover/brand:animate-pulse [animation-duration:2.4s]"
          />
          <img
            src="/meilys-avatar.jpg"
            alt="Meilys"
            className="relative size-8 rounded-full object-cover ring-1 ring-white/20 group-hover/brand:animate-spin group-hover/brand:[animation-duration:3s]"
          />
        </span>
        <span className="font-mono text-lg font-semibold tracking-wide">Meilys</span>
      </Link>
      <LoginForm className="w-full max-w-3xl" />
      {__DEV__ && status === "anon" && (
        <button
          type="button"
          onClick={devLogin}
          className="text-xs text-amber-500/80 underline underline-offset-4 transition-colors hover:text-amber-400"
        >
          dev
        </button>
      )}
    </div>
  )
}

export default LoginPage