import { Suspense } from "react";
import { AuthCard } from "@/astra/components/auth/AuthCard";

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-xs text-zinc-400">
          Loading authentication gate...
        </div>
      }
    >
      <AuthCard />
    </Suspense>
  );
}
