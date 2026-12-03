
import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "@/astra/next/navigation";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { useLanguage } from "@/astra/lib/i18n";
import { completeRegistration } from "@/astra/lib/token-register";

const AUTO_CLOSE_SEC = 2;

type Phase =
  | { kind: "loading" }
  | { kind: "success"; username: string }
  | { kind: "error"; message: string };

function RegisterCallbackContent() {
  const { lang } = useLanguage();
  const params = useSearchParams();
  const state = params.get("state");
  const tok = params.get("t");
  const hasValidParams = Boolean(state && tok);

  const [phase, setPhase] = useState<Phase>({ kind: "loading" });
  const [remaining, setRemaining] = useState(AUTO_CLOSE_SEC);
  const firedRef = useRef(false);

  useEffect(() => {
    if (!state || !tok) return;
    if (firedRef.current) return;
    firedRef.current = true;

    (async () => {
      try {
        const account = await completeRegistration(state, tok);
        const data = { account };

        // Notify the original /select tab immediately over BroadcastChannel & storage
        try {
          const ch = new BroadcastChannel("astra_token_sync");
          ch.postMessage({ type: "synced", state, account: data.account });
          ch.close();
        } catch {
          // Ignore if BroadcastChannel is unsupported
        }

        try {
          window.localStorage.setItem(
            "astra_token_sync_event",
            JSON.stringify({
              state,
              account: data.account,
              ts: Date.now(),
            })
          );
        } catch {
          // Ignore storage write errors
        }

        setPhase({
          kind: "success",
          username: data.account.username,
        });
      } catch (err) {
        setPhase({
          kind: "error",
          message:
            err instanceof Error
              ? err.message
              : lang === "vi"
                ? "Lỗi kết nối máy chủ."
                : "Network connection error.",
        });
      }
    })();
  }, [state, tok, lang]);

  useEffect(() => {
    if (phase.kind !== "success") return;
    const id = window.setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          window.clearInterval(id);
          try {
            window.close();
          } catch {
            // Browsers may block closing non-script-opened tabs
          }
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase.kind]);

  const effectivePhase: Phase = hasValidParams
    ? phase
    : {
        kind: "error",
        message:
          lang === "vi"
            ? "Thiếu tham số state hoặc payload đồng bộ."
            : "Missing state or encrypted token parameter.",
      };

  const handleCloseNow = () => {
    try {
      window.close();
    } catch {
      // Ignore if browser restricts programmatic window close
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#090a0e] px-4 text-white">
      <div className="mono-card flex w-full max-w-sm flex-col items-center gap-4 rounded-2xl border border-white/15 bg-[#0c0d12]/95 p-6 text-center shadow-[0_24px_70px_rgba(0,0,0,0.85)]">
        {effectivePhase.kind === "loading" && (
          <>
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-white/[0.04]">
              <Loader2 className="h-6 w-6 animate-spin text-emerald-400" />
            </div>
            <div>
              <h1 className="text-sm font-semibold text-white">
                {lang === "vi"
                  ? "Đang đồng bộ tài khoản..."
                  : "Syncing Discord account..."}
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                {lang === "vi"
                  ? "Đang giải mã AES-256-GCM và chuyển về trang chính."
                  : "Decrypting AES-256-GCM payload and sending to main page."}
              </p>
            </div>
          </>
        )}

        {effectivePhase.kind === "success" && (
          <>
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-emerald-500/35 bg-emerald-500/12 text-emerald-400">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-sm font-semibold text-white">
                {lang === "vi"
                  ? "Đã đồng bộ xong!"
                  : "Sync Complete!"}
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                {lang === "vi"
                  ? `Đã gửi @${effectivePhase.username} về trang chính MEILYS. Đang tự đóng sau ${remaining}s...`
                  : `Sent @${effectivePhase.username} to main MEILYS page. Closing in ${remaining}s...`}
              </p>
            </div>

            <button
              type="button"
              onClick={handleCloseNow}
              className="inline-flex h-9 w-full items-center justify-center rounded-full bg-white px-4 text-xs font-semibold text-[#050505] transition-colors hover:bg-zinc-200"
            >
              {lang === "vi"
                ? `Đóng ngay (${remaining}s)`
                : `Close Now (${remaining}s)`}
            </button>
          </>
        )}

        {effectivePhase.kind === "error" && (
          <>
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-red-500/35 bg-red-500/12 text-red-400">
              <XCircle className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-sm font-semibold text-white">
                {lang === "vi"
                  ? "Không thể đồng bộ token"
                  : "Token Sync Failed"}
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-red-300">
                {effectivePhase.message}
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function RegisterCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen w-full items-center justify-center bg-[#090a0e] px-4 text-xs text-zinc-400">
          Loading callback...
        </div>
      }
    >
      <RegisterCallbackContent />
    </Suspense>
  );
}
