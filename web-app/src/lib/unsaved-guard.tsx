import * as React from "react"
import { useLocation } from "react-router-dom"
import { toast } from "sonner"

type UnsavedGuardContextValue = {
  dirty: boolean
  setDirty: (next: boolean) => void
  shakeTick: number
  triggerGuardAlert: () => void
}

const UnsavedGuardContext = React.createContext<UnsavedGuardContextValue>({
  dirty: false,
  setDirty: () => {},
  shakeTick: 0,
  triggerGuardAlert: () => {},
})

export function UnsavedGuardProvider({ children }: { children: React.ReactNode }) {
  const location = useLocation()
  const [dirty, setDirty] = React.useState(false)
  const [shakeTick, setShakeTick] = React.useState(0)
  const lockedUrlRef = React.useRef(`${location.pathname}${location.search}`)

  React.useEffect(() => {
    if (!dirty) {
      lockedUrlRef.current = `${location.pathname}${location.search}`
    }
  }, [dirty, location.pathname, location.search])

  const triggerGuardAlert = React.useCallback(() => {
    setShakeTick((n) => n + 1)
    toast.warning("Bạn có thay đổi chưa lưu — hãy bấm Lưu hoặc Hủy trước khi chuyển tab!", {
      id: "unsaved-guard-toast",
      duration: 2400,
    })
  }, [])

  React.useEffect(() => {
    if (!dirty) return

    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ""
    }

    const onDocumentClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null
      if (!target) return
      const anchor = target.closest("a[href]") as HTMLAnchorElement | null
      if (!anchor) return
      const href = anchor.getAttribute("href")
      if (!href || href.startsWith("#") || anchor.target === "_blank") return
      // Same route: allow; different route / tab: block and shake dock
      const currentFull = `${window.location.pathname}${window.location.search}`
      try {
        const dest = new URL(anchor.href, window.location.origin)
        const destFull = `${dest.pathname}${dest.search}`
        if (dest.origin === window.location.origin && destFull === currentFull) return
      } catch {
        // Non-URL href, allow
        return
      }
      e.preventDefault()
      e.stopPropagation()
      e.stopImmediatePropagation()
      triggerGuardAlert()
    }

    const onPopState = () => {
      const nowUrl = `${window.location.pathname}${window.location.search}`
      if (nowUrl !== lockedUrlRef.current) {
        window.history.pushState(null, "", lockedUrlRef.current)
        triggerGuardAlert()
      }
    }

    window.addEventListener("beforeunload", onBeforeUnload)
    document.addEventListener("click", onDocumentClick, { capture: true })
    window.addEventListener("popstate", onPopState)
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload)
      document.removeEventListener("click", onDocumentClick, { capture: true })
      window.removeEventListener("popstate", onPopState)
    }
  }, [dirty, triggerGuardAlert])

  const value = React.useMemo(
    () => ({ dirty, setDirty, shakeTick, triggerGuardAlert }),
    [dirty, shakeTick, triggerGuardAlert],
  )

  return (
    <UnsavedGuardContext.Provider value={value}>
      {children}
    </UnsavedGuardContext.Provider>
  )
}

export function useUnsavedGuard() {
  return React.useContext(UnsavedGuardContext)
}
