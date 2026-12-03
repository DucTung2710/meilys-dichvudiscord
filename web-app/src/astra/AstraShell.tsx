import { Outlet } from "react-router-dom";
import { AnimatedBackground } from "@/astra/components/ui/AnimatedBackground";
import { MotionProvider } from "@/astra/components/ui/MotionProvider";
import { LanguageProvider } from "@/astra/lib/i18n";
import "@/astra/astra.css";

/** Root layout of the astra pages (Next's app/layout.tsx in the original). */
export default function AstraShell() {
  return (
    <div className="astra-root relative min-h-screen overflow-x-hidden bg-[#050507] text-white antialiased selection:bg-white selection:text-[#050507]">
      <AnimatedBackground />
      <LanguageProvider>
        <MotionProvider>
          <Outlet />
        </MotionProvider>
      </LanguageProvider>
    </div>
  );
}
