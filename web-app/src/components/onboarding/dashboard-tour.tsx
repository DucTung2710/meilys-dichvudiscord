import * as React from "react"

import { useScopeOptional } from "@/lib/scope/scope-context"
import { useSidebar } from "@/components/ui/sidebar"
import { FEATURES_DEMO_EVENT } from "@/components/dashboard/features-grid"
import { DASHBOARD_TOUR_KEY } from "@/lib/onboarding"
import { usePageTour, type TourStep } from "@/components/onboarding/tour"

/** Registers the dashboard/overview onboarding tour. Account scope only —
 *  the group overview has a different layout. Renders nothing. */
export function DashboardTour() {
  const scope = useScopeOptional()
  const { isMobile, setOpenMobile } = useSidebar()

  // MUST be memoized: usePageTour derives a `start` callback from `steps`, and
  // an unstable steps array would loop the register effect (infinite renders).
  const steps = React.useMemo<TourStep[]>(
    () => [
      { i18nKey: "tour.dashboard.welcome" },
      { selector: '[data-tour="user-card"]', side: "bottom", i18nKey: "tour.dashboard.userCard" },
      { selector: '[data-tour="selfbot-toggle"]', side: "bottom", i18nKey: "tour.dashboard.selfbot" },
      {
        selector: '[data-tour="features-grid"]',
        // The grid sits right under the sticky header, so `side: top` has no
        // room above and driver clamps the popover down over the grid it's
        // highlighting. Anchor below the grid instead — geometrically it can't
        // overlap the element sitting above it.
        side: "bottom",
        align: "center",
        i18nKey: "tour.dashboard.features",
        // On mobile the features are a carousel — auto-slide one full loop so
        // the user sees every card without swiping.
        onHighlight: isMobile
          ? () => window.dispatchEvent(new Event(FEATURES_DEMO_EVENT))
          : undefined,
      },
      {
        selector: '[data-tour="activity-row"]',
        side: "top",
        i18nKey: "tour.dashboard.log",
        // On mobile the sidebar is an offcanvas sheet — open it before the final
        // step so its nav (the step's target) exists in the DOM to highlight.
        onNext: isMobile ? () => setOpenMobile(true) : undefined,
      },
      {
        // Final step highlights the whole sidebar nav (all tabs at once).
        selector: '[data-tour="sidebar-nav"]',
        side: isMobile ? "bottom" : "right",
        i18nKey: "tour.dashboard.sidebar",
        // Give the mobile sheet time to mount before driver highlights it.
        waitForElement: isMobile ? 1000 : undefined,
      },
    ],
    [isMobile, setOpenMobile],
  )

  usePageTour({
    doneKey: DASHBOARD_TOUR_KEY,
    steps,
    enabled: scope?.kind === "account",
    // Close the mobile sheet again when the tour ends.
    onExit: isMobile ? () => setOpenMobile(false) : undefined,
  })
  return null
}
