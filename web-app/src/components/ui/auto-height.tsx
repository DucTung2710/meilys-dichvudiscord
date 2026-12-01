import * as React from "react"

import { cn } from "@/lib/utils"

type Props = {
  children: React.ReactNode
  className?: string
  /** Transition duration in ms. */
  duration?: number
}

/** Animates its own height to match its content whenever that content's size
 *  changes, then releases back to `height: auto` at rest so nothing is ever
 *  clipped (important with async content like a QR canvas + entrance
 *  animations). Inside a vertically-centered dialog the growth reads as
 *  expanding both up and down. */
export function AutoHeight({ children, className, duration = 340 }: Props) {
  const outerRef = React.useRef<HTMLDivElement | null>(null)
  const innerRef = React.useRef<HTMLDivElement | null>(null)
  // null = "auto" (let content define height, no clipping). A number means a
  // transition is in flight toward that pixel height.
  const [pinned, setPinned] = React.useState<number | null>(null)
  const lastHeight = React.useRef<number | null>(null)
  const firstRef = React.useRef(true)

  React.useLayoutEffect(() => {
    const inner = innerRef.current
    const outer = outerRef.current
    if (!inner || !outer) return

    const ro = new ResizeObserver(() => {
      const next = inner.getBoundingClientRect().height
      const prev = lastHeight.current
      lastHeight.current = next

      // First measure (dialog open) or no real change → snap, no animation.
      if (firstRef.current || prev === null || Math.abs(next - prev) < 0.5) {
        firstRef.current = false
        return
      }

      // Freeze at the previous height, then on the next frame animate to the
      // new one — two committed values are required for the CSS transition.
      outer.style.transition = "none"
      setPinned(prev)
      requestAnimationFrame(() => {
        outer.style.transition = `height ${duration}ms cubic-bezier(0.22, 1, 0.36, 1)`
        setPinned(next)
      })
    })
    ro.observe(inner)
    return () => ro.disconnect()
  }, [duration])

  // When the height transition finishes, release back to auto so the content
  // can't be clipped at rest (its true height may differ by a sub-pixel).
  const onTransitionEnd = (e: React.TransitionEvent) => {
    if (e.propertyName === "height") setPinned(null)
  }

  return (
    <div
      ref={outerRef}
      onTransitionEnd={onTransitionEnd}
      className={cn(pinned !== null && "overflow-hidden", className)}
      style={{ height: pinned !== null ? pinned : undefined }}
    >
      <div ref={innerRef}>{children}</div>
    </div>
  )
}
