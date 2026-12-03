import Image from "@/astra/next/image";
import { cn } from "@/astra/lib/cn";

interface BrandMarkProps {
  className?: string;
}

export function BrandMark({ className }: BrandMarkProps) {
  return (
    <span
      className={cn(
        "inline-flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/25 bg-[#050505] shadow-[0_0_20px_rgba(255,255,255,0.16)]",
        className
      )}
      aria-hidden="true"
    >
      <Image
        src="/meilys-avatar.png"
        alt=""
        width={48}
        height={48}
        className="h-full w-full object-cover"
      />
    </span>
  );
}
