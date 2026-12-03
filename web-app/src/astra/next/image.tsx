// Stand-in for next/image: a plain <img>; `fill` stretches it over the positioned parent.
import type { CSSProperties, ImgHTMLAttributes } from "react"

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> & {
  src: string | { src: string }
  fill?: boolean
  priority?: boolean
  unoptimized?: boolean
  quality?: number
}

export default function Image({ src, fill, priority, unoptimized: _u, quality: _q, style, ...rest }: Props) {
  const fillStyle: CSSProperties = fill ? { position: "absolute", inset: 0, width: "100%", height: "100%" } : {}
  return <img src={typeof src === "string" ? src : src.src} loading={priority ? "eager" : "lazy"} decoding="async" style={{ ...fillStyle, ...style }} {...rest} />
}
