// Stand-in for next/navigation on top of react-router.
import { useMemo } from "react"
import { useLocation, useNavigate, useSearchParams as useRouterSearchParams } from "react-router-dom"

export function useRouter() {
  const navigate = useNavigate()
  return useMemo(
    () => ({
      push: (href: string) => navigate(href),
      replace: (href: string) => navigate(href, { replace: true }),
      back: () => navigate(-1),
      refresh: () => window.location.reload(),
      prefetch: () => {},
    }),
    [navigate],
  )
}

export function useSearchParams() {
  return useRouterSearchParams()[0]
}

export function usePathname() {
  return useLocation().pathname
}
