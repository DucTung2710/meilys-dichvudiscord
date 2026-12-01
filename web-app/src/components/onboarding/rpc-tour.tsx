import { RPC_TOUR_KEY } from "@/lib/onboarding"
import { usePageTour, type TourStep } from "@/components/onboarding/tour"

// Module-level constant: a stable reference is required — usePageTour derives
// `start` from `steps`, and a per-render array would loop the register effect.
const RPC_STEPS: TourStep[] = [
  { i18nKey: "tour.rpc.welcome" },
  { selector: '[data-tour="rpc-general"]', side: "bottom", i18nKey: "tour.rpc.general" },
  { selector: '[data-tour="rpc-rich-grid"]', side: "top", i18nKey: "tour.rpc.richGrid" },
  // Anchor the SHORT editor header, not the full-height sticky panel — a
  // taller-than-viewport target forces driver.js to scroll and mis-place.
  { selector: '[data-tour="rpc-editor-head"]', side: "left", align: "start", i18nKey: "tour.rpc.editor" },
  { selector: '[data-tour="rpc-preview"]', side: "top", i18nKey: "tour.rpc.preview" },
]

/** Registers the Rich Presence page tour. Plays once when the user first opens
 *  the tab; replayable via the header "?" button. Renders nothing.
 *
 *  A sample config is seeded into the editor at tour START (via `onSeedDemo`)
 *  so the layout is stable before highlighting — seeding mid-tour shifted the
 *  panel height and broke driver.js's scroll/position math. `onExit` clears it
 *  (it's never saved). `enabled` lets the page skip the tour. */
export function RpcTour({
  enabled = true,
  onSeedDemo,
  onExit,
}: {
  enabled?: boolean
  onSeedDemo?: () => void
  onExit?: () => void
}) {
  usePageTour({
    doneKey: RPC_TOUR_KEY,
    steps: RPC_STEPS,
    enabled,
    onStart: onSeedDemo,
    onExit,
  })
  return null
}
