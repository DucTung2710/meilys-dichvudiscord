/* eslint-disable react-refresh/only-export-components */
import * as React from "react"
import { useTranslation } from "react-i18next"
import { driver, type DriveStep } from "driver.js"
import "driver.js/dist/driver.css"

import { useAuth } from "@/lib/auth/context"
import { serverEpochSec } from "@/lib/clock"
import { getTourDone, markTourDone } from "@/lib/onboarding"

import "./dashboard-tour.css"

const NEW_USER_WINDOW_SEC = 7 * 24 * 60 * 60

export type TourStep = {
  selector?: string
  side?: "top" | "right" | "bottom" | "left"
  align?: "start" | "center" | "end"
  i18nKey: string
  /** Runs when this step becomes active — e.g. seed demo content. */
  onHighlight?: () => void
  /** Runs when Next is clicked ON THIS step, before advancing — use to reveal
   *  the NEXT step's target (e.g. open the mobile sidebar) since the reveal
   *  must happen before driver polls for that element. */
  onNext?: () => void
  /** Block clicks on the highlighted element (demo-only steps). */
  disableInteraction?: boolean
  /** Poll for the element up to N ms before highlighting — use when the step
   *  reveals its own target (e.g. opening the mobile sidebar sheet). */
  waitForElement?: number
}

type StepCopy = { title?: string; description?: string }

let activeDriver: ReturnType<typeof driver> | null = null

// Hide the popover while driver is still animating it into place, reveal it
// only once it stops moving. With smoothScroll on, driver repositions the
// popover on every scroll frame (that's why a manual scroll corrects it) — but
// the ~1s slide leaves it covering a tall anchor the whole time. Instead of
// killing the smooth scroll (which looks janky), we watch the popover's own
// top edge: once it holds still for a few frames the scroll has settled and the
// position is final, so we fade it in. A hard cap guarantees it always shows.
function revealWhenSettled(wrapper: HTMLElement) {
  wrapper.style.opacity = "0"
  wrapper.style.transition = "opacity 0.18s ease"

  let raf = 0
  let lastTop: number | null = null
  let stableFrames = 0
  const start = performance.now()

  const reveal = () => {
    cancelAnimationFrame(raf)
    wrapper.style.opacity = "1"
  }

  const tick = () => {
    if (!wrapper.isConnected) return
    const top = wrapper.getBoundingClientRect().top
    if (lastTop !== null && Math.abs(top - lastTop) < 0.5) {
      // ~6 still frames (~100ms) → scroll has come to rest.
      if (++stableFrames >= 6) return reveal()
    } else {
      stableFrames = 0
    }
    lastTop = top
    // Safety cap so an animated backdrop can't keep it hidden forever.
    if (performance.now() - start > 1500) return reveal()
    raf = requestAnimationFrame(tick)
  }
  raf = requestAnimationFrame(tick)
}

// The page scrolls at the document level under a sticky header. driver's own
// scroll (`g`) centers the anchor on the WHOLE viewport, so its top lands under
// the header ("half scrolled"). But `g` SKIPS scrolling when the element is
// already fully in view, and it runs synchronously right after this hook — so
// if we INSTANTLY scroll the anchor fully into the space below the header here,
// driver sees it in-view and leaves our position alone. Must be behavior:'auto'
// (a smooth scroll wouldn't have moved yet when driver re-checks this tick).
function centerAnchor(selector?: string) {
  if (!selector) return
  if (!window.matchMedia("(max-width: 639px)").matches) return
  const el = document.querySelector(selector) as HTMLElement | null
  if (!el) return
  const header = document.querySelector(
    "[data-slot='sidebar-inset'] header",
  ) as HTMLElement | null
  const headerH = header?.offsetHeight ?? 0
  const rect = el.getBoundingClientRect()
  const freeH = window.innerHeight - headerH
  const desiredTop =
    rect.height >= freeH ? headerH + 8 : headerH + (freeH - rect.height) / 2
  const delta = rect.top - desiredTop
  if (Math.abs(delta) < 2) return
  window.scrollBy({ top: delta, behavior: "auto" })
}

function buildSteps(
  t: ReturnType<typeof useTranslation>["t"],
  steps: TourStep[],
): DriveStep[] {
  return steps.map((step) => {
    const copy = (t(step.i18nKey, { returnObjects: true }) ?? {}) as StepCopy
    const title = copy.title ?? ""
    const description = copy.description ?? ""
    return {
      element: step.selector,
      disableActiveInteraction: step.disableInteraction,
      waitForElement: step.waitForElement,
      onHighlightStarted: () => {
        // Instant scroll BEFORE driver's own scroll runs (same tick) so it
        // sees the anchor already in view and doesn't re-center it too high.
        centerAnchor(step.selector)
        step.onHighlight?.()
      },
      popover: {
        ...(step.selector
          ? {
              title,
              description,
              side: step.side ?? "bottom",
              align: step.align ?? "start",
            }
          : { title, description }),
        // Reveal the next step's target (e.g. open mobile sidebar) before
        // advancing, then let driver poll for it via waitForElement.
        ...(step.onNext
          ? {
              onNextClick: (_el, _s, { driver }) => {
                step.onNext?.()
                driver.moveNext()
              },
            }
          : {}),
      },
    } satisfies DriveStep
  })
}

type Registry = {
  register: (fn: (() => void) | null) => void
  active: (() => void) | null
}
const TourRegistry = React.createContext<Registry | null>(null)

export function TourProvider({ children }: { children: React.ReactNode }) {
  const [active, setActive] = React.useState<(() => void) | null>(null)
  const register = React.useCallback((fn: (() => void) | null) => {
    setActive(() => fn)
  }, [])

  // When the user clicks a link inside a highlighted region (e.g. a sidebar
  // tab), tear the tour down FIRST — in the capture phase, before driver.js's
  // own document click handler runs — so its overlay is gone and react-router's
  // NavLink handles the navigation normally. Destroying on a route-change effect
  // was too late: driver's handler had already swallowed the click.
  React.useEffect(() => {
    const onClickCapture = (e: MouseEvent) => {
      if (!activeDriver) return
      const link = (e.target as HTMLElement | null)?.closest?.("a[href]")
      if (link) activeDriver.destroy()
    }
    document.addEventListener("click", onClickCapture, true)
    return () => document.removeEventListener("click", onClickCapture, true)
  }, [])
  const value = React.useMemo<Registry>(
    () => ({ register, active }),
    [register, active],
  )
  return (
    <TourRegistry.Provider value={value}>{children}</TourRegistry.Provider>
  )
}

export function useStartTour(): (() => void) | null {
  return React.useContext(TourRegistry)?.active ?? null
}

export function usePageTour({
  doneKey,
  steps,
  enabled = true,
  autoOpen = true,
  onStart,
  onExit,
}: {
  doneKey: string
  steps: TourStep[]
  enabled?: boolean
  autoOpen?: boolean
  /** Runs before the first step — seed any demo state so layout is stable
   *  before highlighting begins (avoids mid-tour height shifts). */
  onStart?: () => void
  /** Runs on every exit (finish/skip/close) — undo any demo state seeded. */
  onExit?: () => void
}): { start: () => void } {
  const { t } = useTranslation()
  const { status, user, accessToken } = useAuth()
  const registry = React.useContext(TourRegistry)
  // Keep the latest callbacks without re-creating `start` each render.
  const onStartRef = React.useRef(onStart)
  const onExitRef = React.useRef(onExit)
  React.useEffect(() => {
    onStartRef.current = onStart
    onExitRef.current = onExit
  })

  const start = React.useCallback(() => {
    if (steps.length === 0) return
    if (activeDriver) return
    const token = accessToken()
    const finish = () => {
      activeDriver = null
      onExitRef.current?.()
      const at = token ?? accessToken()
      if (at) void markTourDone(at, doneKey)
    }
    onStartRef.current?.()
    const d = driver({
      popoverClass: "meilys-tour",
      showProgress: true,
      allowClose: true,
      overlayOpacity: 0.65,
      // We handle scrolling ourselves in centerAnchor (accounting for the
      // sticky header); driver's own smooth scroll would fight it.
      smoothScroll: false,
      stagePadding: 6,
      stageRadius: 8,
      skipMissingElement: true,
      nextBtnText: t("tour.next"),
      prevBtnText: t("tour.back"),
      doneBtnText: t("tour.done"),
      progressText: t("tour.progress", {
        current: "{{current}}",
        total: "{{total}}",
      }),
      steps: buildSteps(t, steps),
      // Fade the popover in only after the smooth scroll has settled, so it
      // never sits over a tall anchor mid-animation.
      onPopoverRender: (popover) => revealWhenSettled(popover.wrapper),
      onDestroyed: finish,
    })
    activeDriver = d
    d.drive()
  }, [t, accessToken, steps, doneKey])

  React.useEffect(() => {
    if (!enabled || !registry) return
    registry.register(start)
    return () => registry.register(null)
  }, [enabled, registry, start])
  const autoTried = React.useRef(false)
  React.useEffect(() => {
    if (!enabled || !autoOpen || autoTried.current) return
    if (status !== "authed" || !user) return
    autoTried.current = true

    const token = accessToken()
    if (!token) return

    const createdSec = user.created_at
      ? Math.floor(new Date(user.created_at).getTime() / 1000)
      : 0
    const isNew =
      user.last_login_at === null ||
      (createdSec > 0 && serverEpochSec() - createdSec < NEW_USER_WINDOW_SEC)
    if (!isNew) return

    let cancelled = false
    void (async () => {
      const done = await getTourDone(token, doneKey)
      if (cancelled || done) return
      window.setTimeout(() => {
        if (!cancelled) start()
      }, 900)
    })()
    return () => {
      cancelled = true
    }
  }, [enabled, autoOpen, status, user, accessToken, doneKey, start])

  return { start }
}
