import { Suspense } from "react";
import { TokenSelectWorkspace } from "@/astra/components/select/TokenSelectWorkspace";

export default function SelectPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-xs text-zinc-400">
          Loading Token Workspace...
        </div>
      }
    >
      <TokenSelectWorkspace />
    </Suspense>
  );
}
