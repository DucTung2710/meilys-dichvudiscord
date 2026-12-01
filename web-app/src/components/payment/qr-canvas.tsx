import * as React from "react"
import QRCode from "qrcode"

import { cn } from "@/lib/utils"

const SIZE = 512
// White QR sits inset from the frame edge; the overlay frame is drawn on top at
// full size as a watermark. 48px keeps the quiet-zone clear of the frame art.
const QR_INSET = 48
const OVERLAY_URL = "/assets/qr-frame/blank.png"

/** Renders a 512×512 canvas: a white-background QR of `content` inset inside the
 *  frame, with the CDN overlay image composited on top. The overlay is optional
 *  — if it fails to load, the QR still renders. */
export function QrCanvas({
  content,
  className,
}: {
  content: string
  className?: string
}) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null)

  React.useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || /^https?:\/\//.test(content)) return
    let cancelled = false

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    ;(async () => {
      // Layer 1: white background + the QR itself, inset from the frame edge.
      ctx.clearRect(0, 0, SIZE, SIZE)
      ctx.fillStyle = "#ffffff"
      ctx.fillRect(0, 0, SIZE, SIZE)

      const qrSize = SIZE - QR_INSET * 2
      try {
        const qrCanvas = document.createElement("canvas")
        await QRCode.toCanvas(qrCanvas, content, {
          width: qrSize,
          margin: 1,
          errorCorrectionLevel: "M",
          color: { dark: "#000000", light: "#ffffff" },
        })
        if (cancelled) return
        ctx.drawImage(qrCanvas, QR_INSET, QR_INSET, qrSize, qrSize)
      } catch {
        // QR generation failed — leave the white background.
      }

      // Layer 2: the frame overlay (watermark) on top at full size. Best-effort.
      await new Promise<void>((resolve) => {
        const img = new Image()
        img.crossOrigin = "anonymous"
        img.onload = () => {
          if (!cancelled) ctx.drawImage(img, 0, 0, SIZE, SIZE)
          resolve()
        }
        img.onerror = () => resolve()
        img.src = OVERLAY_URL
      })
    })()

    return () => {
      cancelled = true
    }
  }, [content])

  // Meilys hands out a ready VietQR image URL instead of the raw EMV payload.
  if (/^https?:\/\//.test(content)) {
    return (
      <img
        src={content}
        alt="Mã QR chuyển khoản"
        className={cn("h-auto w-full max-w-[288px] rounded-xl bg-white", className)}
      />
    )
  }

  return (
    <canvas
      ref={canvasRef}
      width={SIZE}
      height={SIZE}
      className={cn("h-auto w-full max-w-[288px] rounded-xl", className)}
    />
  )
}
