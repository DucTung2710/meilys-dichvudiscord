import { cn } from "@/lib/utils"

export function LoadingSpinner({
  size = 40,
  className,
}: {
  size?: number
  className?: string
}) {
  return (
    <div
      className={cn("relative", className)}
      style={{ width: size, height: size }}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 rounded-full bg-white/15 blur-md animate-pulse [animation-duration:2.4s]"
      />
      <img
        src="/meilys-avatar.jpg"
        alt="Meilys"
        aria-hidden="true"
        style={{ width: size, height: size }}
        className="relative rounded-full object-cover ring-1 ring-white/20 animate-spin [animation-duration:3s]"
      />
    </div>
  )
}

export function LoadingOverlay({
  title = "own your presence, command the night.",
  description,
  size = 56,
}: {
  title?: string
  description?: string
  size?: number
}) {
  return (
    <div className="flex min-h-svh w-full items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-4 text-center">
        <LoadingSpinner size={size} />
        <div>
          <div className="text-base font-semibold">{title}</div>
          {description && (
            <p className="mt-1 text-sm text-muted-foreground">{description}</p>
          )}
        </div>
      </div>
    </div>
  )
}