
import type { ReactNode } from "react";
import { domAnimation, LazyMotion, MotionConfig } from "framer-motion";
import { ScrollProgress } from "@/astra/components/ui/ScrollProgress";

export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion="user">
        <ScrollProgress />
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}
