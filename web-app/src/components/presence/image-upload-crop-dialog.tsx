import * as React from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { Loader2, Crop, ZoomIn } from "lucide-react"

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { TurnstileWidget } from "@/components/turnstile-widget"
import { challengeApi } from "@/lib/api/challenge"
import { assetsApi, type UserAsset } from "@/lib/api/assets"
import { useAuth } from "@/lib/auth/context"
import { ApiError } from "@/lib/api/client"

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  file: File | null
  onSuccess: (url: string, asset?: UserAsset) => void
}

export function ImageUploadCropDialog({
  open,
  onOpenChange,
  file,
  onSuccess,
}: Props) {
  const { t } = useTranslation()
  const { accessToken } = useAuth()

  const [imgSrc, setImgSrc] = React.useState<string>("")
  const [zoom, setZoom] = React.useState<number>(1)
  const [offset, setOffset] = React.useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  })
  const [isDragging, setIsDragging] = React.useState(false)
  const [dragStart, setDragStart] = React.useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  })

  const [turnstileToken, setTurnstileToken] = React.useState<string | null>(
    null
  )
  const [uploading, setUploading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const imageRef = React.useRef<HTMLImageElement | null>(null)
  const resetRef = React.useRef<(() => void) | null>(null)

  // Reset local state when dialog opens/closes/file changes
  React.useEffect(() => {
    if (open && file) {
      const reader = new FileReader()
      reader.addEventListener("load", () => {
        setImgSrc(reader.result as string)
      })
      reader.readAsDataURL(file)
      setZoom(1)
      setOffset({ x: 0, y: 0 })
      setTurnstileToken(null)
      setError(null)
      setUploading(false)
    } else {
      setImgSrc("")
    }
  }, [open, file])

  const clampOffset = React.useCallback(
    (x: number, y: number, currentZoom: number) => {
      const image = imageRef.current
      if (!image) return { x, y }

      const containerSize = 250
      const imgAspect = image.naturalWidth / image.naturalHeight
      let dispW = containerSize
      let dispH = containerSize
      if (imgAspect > 1) {
        dispH = containerSize / imgAspect
      } else {
        dispW = containerSize * imgAspect
      }

      const w = dispW * currentZoom
      const h = dispH * currentZoom

      let minX = 0
      let maxX = 0
      if (w > containerSize) {
        minX = (containerSize - w) / 2
        maxX = (w - containerSize) / 2
      }

      let minY = 0
      let maxY = 0
      if (h > containerSize) {
        minY = (containerSize - h) / 2
        maxY = (h - containerSize) / 2
      }

      return {
        x: Math.max(minX, Math.min(maxX, x)),
        y: Math.max(minY, Math.min(maxY, y)),
      }
    },
    []
  )

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault()
    setIsDragging(true)
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y })
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return
    const targetX = e.clientX - dragStart.x
    const targetY = e.clientY - dragStart.y
    setOffset(clampOffset(targetX, targetY, zoom))
  }

  const handleMouseUp = () => {
    setIsDragging(false)
  }

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      setIsDragging(true)
      setDragStart({
        x: e.touches[0].clientX - offset.x,
        y: e.touches[0].clientY - offset.y,
      })
    }
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    if (isDragging && e.touches.length === 1) {
      const targetX = e.touches[0].clientX - dragStart.x
      const targetY = e.touches[0].clientY - dragStart.y
      setOffset(clampOffset(targetX, targetY, zoom))
    }
  }

  const handleTouchEnd = () => {
    setIsDragging(false)
  }

  const handleUpload = async () => {
    const token = accessToken()
    if (!token) return
    if (!imageRef.current) return
    if (!turnstileToken) {
      setError(
        t("assets.errors.captchaRequired", {
          defaultValue: "Please complete captcha verification",
        })
      )
      return
    }

    setUploading(true)
    setError(null)

    try {
      // 1. Solve Captcha -> Get challenge token
      let challengeToken = ""
      try {
        const mint = await challengeApi.submit(turnstileToken)
        challengeToken = mint.challenge_token
      } catch (err) {
        resetRef.current?.()
        setTurnstileToken(null)
        throw err
      }

      // 2. Crop via canvas — but a <canvas> can only ever encode a single
      // static frame, so cropping a GIF would flatten its animation into a
      // still PNG. Upload GIFs verbatim to preserve the animation; only
      // still formats go through the crop path.
      let uploadFile: File
      if (file && file.type === "image/gif") {
        uploadFile = file
      } else {
        const croppedBlob = await new Promise<Blob>((resolve, reject) => {
          const image = imageRef.current!
          const canvas = document.createElement("canvas")
          canvas.width = 512
          canvas.height = 512
          const ctx = canvas.getContext("2d")
          if (!ctx) return reject(new Error("Could not create canvas context"))

          const containerSize = 250
          const ratio = 512 / containerSize

          const imgAspect = image.naturalWidth / image.naturalHeight
          let dispW = containerSize
          let dispH = containerSize
          if (imgAspect > 1) {
            dispH = containerSize / imgAspect
          } else {
            dispW = containerSize * imgAspect
          }

          const finalW = dispW * zoom * ratio
          const finalH = dispH * zoom * ratio
          const finalOffsetX = offset.x * ratio
          const finalOffsetY = offset.y * ratio

          ctx.clearRect(0, 0, 512, 512)
          ctx.drawImage(
            image,
            256 - finalW / 2 + finalOffsetX,
            256 - finalH / 2 + finalOffsetY,
            finalW,
            finalH
          )

          canvas.toBlob((blob) => {
            if (blob) resolve(blob)
            else reject(new Error("Canvas crop failed"))
          }, "image/png")
        })
        uploadFile = new File([croppedBlob], file?.name || "image.png", {
          type: "image/png",
        })
      }

      // 3. Upload file
      const row = await assetsApi.upload(token, uploadFile, challengeToken)
      toast.success(t("assets.toast.uploaded", { defaultValue: "Uploaded." }))
      onSuccess(row.url, row)
      onOpenChange(false)
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === "captcha_failed") {
          setError(
            t("login.captcha.errors.verifyFailed", {
              defaultValue: "Verification failed. Please try again.",
            })
          )
        } else if (err.code === "limit_reached") {
          setError(
            t("assets.errors.limitReached", {
              defaultValue:
                "Storage full — delete an asset to free up space.",
            })
          )
        } else {
          setError(err.message || String(err))
        }
      } else {
        setError(err instanceof Error ? err.message : String(err))
      }
    } finally {
      setUploading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !uploading && onOpenChange(v)}>
      <DialogContent className="rounded-2xl border border-border/30 bg-card p-6 shadow-2xl sm:max-w-md">
        <DialogHeader className="gap-1.5 text-left">
          <DialogTitle className="flex items-center gap-2 text-xl font-bold">
            <Crop className="size-5 text-primary" />
            {t("assets.uploadConfirm.title", {
              defaultValue: "Confirm Upload & Crop",
            })}
          </DialogTitle>
          <DialogDescription>
            {t("assets.uploadConfirm.desc", {
              defaultValue:
                "Drag to position the image inside the crop frame, adjust zoom.",
            })}
          </DialogDescription>
        </DialogHeader>

        {imgSrc && (
          <div className="flex flex-col items-center gap-6 py-4">
            {/* Crop window wrapper */}
            <div className="relative flex h-[250px] w-[250px] items-center justify-center overflow-hidden rounded-lg border border-border bg-neutral-950 select-none">
              <img
                ref={imageRef}
                src={imgSrc}
                alt="Upload preview"
                className="pointer-events-none max-h-full max-w-full object-contain"
                style={{
                  transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
                  transition: isDragging ? "none" : "transform 0.1s ease-out",
                }}
              />
              {/* Overlay styling for dragging */}
              <div
                className="absolute inset-0 cursor-grab active:cursor-grabbing"
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
              />
              {/* Highlight Crop frame */}
              <div className="pointer-events-none absolute inset-0 rounded-lg border-2 border-primary/50" />
            </div>

            {/* Zoom Slider */}
            <div className="flex w-full max-w-[250px] items-center gap-3">
              <ZoomIn className="size-4 text-muted-foreground" />
              <input
                type="range"
                min={1}
                max={3}
                step={0.01}
                value={zoom}
                onChange={(e) => {
                  const newZoom = parseFloat(e.target.value)
                  setZoom(newZoom)
                  setOffset((prev) => clampOffset(prev.x, prev.y, newZoom))
                }}
                className="h-1 w-full cursor-pointer appearance-none rounded-lg bg-white/10 accent-white focus:outline-none"
              />
              <span className="w-8 text-right font-mono text-xs text-muted-foreground">
                {zoom.toFixed(1)}x
              </span>
            </div>

            {/* Captcha */}
            <div className="flex min-h-[80px] w-full flex-col items-center justify-center pt-2">
              <TurnstileWidget
                onToken={setTurnstileToken}
                resetRef={resetRef}
              />
              {error && (
                <p
                  className="mt-2 max-w-[280px] text-center text-xs font-medium text-destructive"
                  role="alert"
                >
                  {error}
                </p>
              )}
            </div>
          </div>
        )}

        <DialogFooter className="mt-2 gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            disabled={uploading}
            onClick={() => onOpenChange(false)}
          >
            {t("common.cancel", { defaultValue: "Cancel" })}
          </Button>
          <Button
            type="button"
            disabled={!turnstileToken || uploading}
            onClick={handleUpload}
            className="gap-2"
          >
            {uploading && <Loader2 className="size-4 animate-spin" />}
            {t("assets.uploadConfirm.confirm", {
              defaultValue: "Upload",
            })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
