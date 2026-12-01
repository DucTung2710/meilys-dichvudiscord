import React, { useEffect, useMemo, useRef, useState } from "react"

type Position = "top" | "bottom" | "left" | "right"
type Curve = "linear" | "bezier" | "ease-in" | "ease-out" | "ease-in-out"

export interface GradualBlurProps {
  position?: Position
  strength?: number
  height?: string
  width?: string
  divCount?: number
  exponential?: boolean
  zIndex?: number
  animated?: boolean | "scroll"
  duration?: string
  easing?: string
  opacity?: number
  curve?: Curve
  responsive?: boolean
  target?: "parent" | "page"
  className?: string
  style?: React.CSSProperties
  preset?: string
  hoverIntensity?: number
  onAnimationComplete?: () => void
  mobileHeight?: string
  tabletHeight?: string
  desktopHeight?: string
  mobileWidth?: string
  tabletWidth?: string
  desktopWidth?: string
}

type Config = GradualBlurProps & Record<string, unknown>

const DEFAULT_CONFIG: Config = {
  position: "bottom",
  strength: 2,
  height: "6rem",
  divCount: 5,
  exponential: false,
  zIndex: 1000,
  animated: false,
  duration: "0.3s",
  easing: "ease-out",
  opacity: 1,
  curve: "linear",
  responsive: false,
  target: "parent",
  className: "",
  style: {},
}

const PRESETS: Record<string, Config> = {
  top: { position: "top", height: "6rem" },
  bottom: { position: "bottom", height: "6rem" },
  left: { position: "left", height: "6rem" },
  right: { position: "right", height: "6rem" },
  subtle: { height: "4rem", strength: 1, opacity: 0.8, divCount: 3 },
  intense: { height: "10rem", strength: 4, divCount: 8, exponential: true },
  smooth: { height: "8rem", curve: "bezier", divCount: 10 },
  sharp: { height: "5rem", curve: "linear", divCount: 4 },
  header: { position: "top", height: "8rem", curve: "ease-out" },
  footer: { position: "bottom", height: "8rem", curve: "ease-out" },
  sidebar: { position: "left", height: "6rem", strength: 2.5 },
  "page-header": { position: "top", height: "10rem", target: "page", strength: 3 },
  "page-footer": { position: "bottom", height: "10rem", target: "page", strength: 3 },
}

const CURVE_FUNCTIONS: Record<Curve, (p: number) => number> = {
  linear: (p) => p,
  bezier: (p) => p * p * (3 - 2 * p),
  "ease-in": (p) => p * p,
  "ease-out": (p) => 1 - Math.pow(1 - p, 2),
  "ease-in-out": (p) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2),
}

const mergeConfigs = (...configs: Config[]): Config =>
  configs.reduce((acc, c) => ({ ...acc, ...c }), {} as Config)

const getGradientDirection = (position: string): string => {
  const directions: Record<string, string> = {
    top: "to top",
    bottom: "to bottom",
    left: "to left",
    right: "to right",
  }
  return directions[position] || "to bottom"
}

const debounce = <A extends unknown[]>(fn: (...a: A) => void, wait: number) => {
  let t: ReturnType<typeof setTimeout>
  return (...a: A) => {
    clearTimeout(t)
    t = setTimeout(() => fn(...a), wait)
  }
}

const useResponsiveDimension = (responsive: boolean, config: Config, key: "height" | "width") => {
  const [val, setVal] = useState<unknown>(config[key])
  useEffect(() => {
    if (!responsive) return
    const cap = key[0].toUpperCase() + key.slice(1)
    const calc = () => {
      const w = window.innerWidth
      let v = config[key] as string | undefined
      if (w <= 480 && config["mobile" + cap]) v = config["mobile" + cap] as string
      else if (w <= 768 && config["tablet" + cap]) v = config["tablet" + cap] as string
      else if (w <= 1024 && config["desktop" + cap]) v = config["desktop" + cap] as string
      setVal(v)
    }
    const deb = debounce(calc, 100)
    calc()
    window.addEventListener("resize", deb)
    return () => window.removeEventListener("resize", deb)
  }, [responsive, config, key])
  return responsive ? val : config[key]
}

const useIntersectionObserver = (ref: React.RefObject<HTMLDivElement | null>, shouldObserve = false) => {
  const [isVisible, setIsVisible] = useState(!shouldObserve)

  useEffect(() => {
    if (!shouldObserve || !ref.current) return

    const observer = new IntersectionObserver(([entry]) => setIsVisible(entry.isIntersecting), {
      threshold: 0.1,
    })

    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [ref, shouldObserve])

  return isVisible
}

const GradualBlur = (props: GradualBlurProps) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const [isHovered, setIsHovered] = useState(false)

  const config = useMemo<Config>(() => {
    const presetConfig = props.preset && PRESETS[props.preset] ? PRESETS[props.preset] : {}
    return mergeConfigs(DEFAULT_CONFIG, presetConfig, props as Config)
  }, [props])

  const responsiveHeight = useResponsiveDimension(config.responsive as boolean, config, "height")
  const responsiveWidth = useResponsiveDimension(config.responsive as boolean, config, "width")
  const isVisible = useIntersectionObserver(containerRef, config.animated === "scroll")

  const blurDivs = useMemo(() => {
    const divs: React.ReactElement[] = []
    const divCount = config.divCount as number
    const increment = 100 / divCount
    const strength = config.strength as number
    const currentStrength =
      isHovered && config.hoverIntensity ? strength * (config.hoverIntensity as number) : strength

    const curveFunc = CURVE_FUNCTIONS[config.curve as Curve] || CURVE_FUNCTIONS.linear

    for (let i = 1; i <= divCount; i++) {
      let progress = i / divCount
      progress = curveFunc(progress)

      let blurValue: number
      if (config.exponential) {
        blurValue = Math.pow(2, progress * 4) * 0.0625 * currentStrength
      } else {
        blurValue = 0.0625 * (progress * divCount + 1) * currentStrength
      }
      const p1 = Math.round((increment * i - increment) * 10) / 10
      const p2 = Math.round(increment * i * 10) / 10
      const p3 = Math.round((increment * i + increment) * 10) / 10
      const p4 = Math.round((increment * i + increment * 2) * 10) / 10
      let gradient = `transparent ${p1}%, black ${p2}%`
      if (p3 <= 100) gradient += `, black ${p3}%`
      if (p4 <= 100) gradient += `, transparent ${p4}%`

      const direction = getGradientDirection(config.position as string)

      const divStyle: React.CSSProperties = {
        position: "absolute",
        inset: "0",
        maskImage: `linear-gradient(${direction}, ${gradient})`,
        WebkitMaskImage: `linear-gradient(${direction}, ${gradient})`,
        backdropFilter: `blur(${blurValue.toFixed(3)}rem)`,
        WebkitBackdropFilter: `blur(${blurValue.toFixed(3)}rem)`,
        opacity: config.opacity as number,
        transition:
          config.animated && config.animated !== "scroll"
            ? `backdrop-filter ${config.duration} ${config.easing}`
            : undefined,
      }

      divs.push(<div key={i} style={divStyle} />)
    }

    return divs
  }, [config, isHovered])

  const containerStyle = useMemo<React.CSSProperties>(() => {
    const isVertical = ["top", "bottom"].includes(config.position as string)
    const isHorizontal = ["left", "right"].includes(config.position as string)
    const isPageTarget = config.target === "page"

    const baseStyle: Record<string, unknown> = {
      position: isPageTarget ? "fixed" : "absolute",
      pointerEvents: config.hoverIntensity ? "auto" : "none",
      opacity: isVisible ? 1 : 0,
      transition: config.animated ? `opacity ${config.duration} ${config.easing}` : undefined,
      zIndex: isPageTarget ? (config.zIndex as number) + 100 : (config.zIndex as number),
      ...(config.style as React.CSSProperties),
    }

    if (isVertical) {
      baseStyle.height = responsiveHeight
      baseStyle.width = responsiveWidth || "100%"
      baseStyle[config.position as string] = 0
      baseStyle.left = 0
      baseStyle.right = 0
    } else if (isHorizontal) {
      baseStyle.width = responsiveWidth || responsiveHeight
      baseStyle.height = "100%"
      baseStyle[config.position as string] = 0
      baseStyle.top = 0
      baseStyle.bottom = 0
    }

    return baseStyle as React.CSSProperties
  }, [config, responsiveHeight, responsiveWidth, isVisible])

  const { hoverIntensity, animated, onAnimationComplete, duration } = config
  useEffect(() => {
    if (isVisible && animated === "scroll" && onAnimationComplete) {
      const t = setTimeout(() => (onAnimationComplete as () => void)(), parseFloat(duration as string) * 1000)
      return () => clearTimeout(t)
    }
  }, [isVisible, animated, onAnimationComplete, duration])

  return (
    <div
      ref={containerRef}
      className={`gradual-blur ${config.target === "page" ? "gradual-blur-page" : "gradual-blur-parent"} ${config.className}`}
      style={containerStyle}
      onMouseEnter={hoverIntensity ? () => setIsHovered(true) : undefined}
      onMouseLeave={hoverIntensity ? () => setIsHovered(false) : undefined}
    >
      <div className="gradual-blur-inner relative h-full w-full">{blurDivs}</div>
    </div>
  )
}

const GradualBlurMemo = React.memo(GradualBlur)
GradualBlurMemo.displayName = "GradualBlur"
export default GradualBlurMemo
