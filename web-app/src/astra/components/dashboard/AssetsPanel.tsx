
import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from "react";
import Image from "@/astra/next/image";
import { AnimatePresence, m } from "framer-motion";
import {
  Check,
  Copy,
  ImagePlus,
  Link2,
  Trash2,
} from "lucide-react";
import { SpotlightTiltCard } from "@/astra/components/dashboard/DashboardMotion";
import {
  addDashboardAsset,
  BUILTIN_ASSETS,
  deleteDashboardAsset,
  updatePresenceConfig,
  type DashboardAsset,
  type DashboardWorkspaceData,
} from "@/astra/lib/dashboard-store";
import { cn } from "@/astra/lib/cn";

export interface AssetsPanelProps {
  workspaceKey: string;
  data: DashboardWorkspaceData;
  lang: "vi" | "en";
}

const MAX_FILE_BYTES = 1.5 * 1024 * 1024; // 1.5MB localStorage safety limit

function isRenderableAssetUrl(url: string): boolean {
  const clean = url.trim();
  return (
    clean.startsWith("/") ||
    clean.startsWith("https://") ||
    clean.startsWith("http://") ||
    clean.startsWith("data:image/")
  );
}

async function copyAssetUrl(url: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(url);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = url;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

export function AssetsPanel({ workspaceKey, data, lang }: AssetsPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [urlName, setUrlName] = useState("");
  const [urlValue, setUrlValue] = useState("");
  const [assetError, setAssetError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const allAssets: DashboardAsset[] = [...data.customAssets, ...BUILTIN_ASSETS];

  const notifyFeedback = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 2200);
  };

  const processFile = (file: File) => {
    setAssetError(null);
    if (!file.type.startsWith("image/")) {
      setAssetError(
        lang === "vi"
          ? "Vui lòng chọn file ảnh (PNG, JPG, WEBP, GIF)."
          : "Please choose a valid image file (PNG, JPG, WEBP, GIF)."
      );
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setAssetError(
        lang === "vi"
          ? "Ảnh vượt quá 1.5MB — hãy chọn ảnh nhỏ hơn hoặc dán URL ảnh."
          : "Image exceeds 1.5MB limit — use a smaller file or external URL."
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        addDashboardAsset(workspaceKey, {
          name: file.name.replace(/\.[^/.]+$/, ""),
          url: reader.result,
          kind: "upload",
        });
        notifyFeedback(
          lang === "vi" ? "Đã tải ảnh lên kho Assets!" : "Asset uploaded!"
        );
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    e.target.value = "";
  };

  const handleDrop = (e: DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const handleAddExternalUrl = (e: FormEvent) => {
    e.preventDefault();
    setAssetError(null);
    const cleanUrl = urlValue.trim();
    if (!isRenderableAssetUrl(cleanUrl)) {
      setAssetError(
        lang === "vi"
          ? "URL phải bắt đầu bằng https:// hoặc http://"
          : "URL must start with https:// or http://"
      );
      return;
    }
    addDashboardAsset(workspaceKey, {
      name:
        urlName.trim() ||
        cleanUrl.split("/").pop()?.split("?")[0] ||
        "External Art",
      url: cleanUrl,
      kind: "url",
    });
    setUrlName("");
    setUrlValue("");
    notifyFeedback(
      lang === "vi" ? "Đã thêm URL ảnh vào kho!" : "Image URL added!"
    );
  };

  const handleAssignLarge = (asset: DashboardAsset) => {
    updatePresenceConfig(workspaceKey, {
      largeImageUrl: asset.url,
      largeImageText: asset.name,
    });
    notifyFeedback(
      lang === "vi"
        ? `Đã đặt "${asset.name}" làm Ảnh lớn RPC`
        : `Set "${asset.name}" as Large RPC Image`
    );
  };

  const handleAssignSmall = (asset: DashboardAsset) => {
    updatePresenceConfig(workspaceKey, {
      smallImageUrl: asset.url,
      smallImageText: asset.name,
    });
    notifyFeedback(
      lang === "vi"
        ? `Đã đặt "${asset.name}" làm Ảnh nhỏ RPC`
        : `Set "${asset.name}" as Small RPC Image`
    );
  };

  const handleCopy = async (asset: DashboardAsset) => {
    const ok = await copyAssetUrl(asset.url);
    if (ok) {
      setCopiedId(asset.id);
      window.setTimeout(() => setCopiedId(null), 1600);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      {/* Compact Single-Row Dual Bar: Upload Dropzone + Paste External URL */}
      <div className="mono-card rounded-2xl border-white/15 bg-[#090a0f]/95 p-3.5">
        <div className="grid grid-cols-1 items-center gap-3 lg:grid-cols-12">
          {/* Compact Drag & Click Upload Trigger */}
          <div className="lg:col-span-5">
            <m.button
              type="button"
              whileHover={{ scale: 1.008 }}
              whileTap={{ scale: 0.99 }}
              animate={{ scale: dragOver ? 1.015 : 1 }}
              transition={{ type: "spring", stiffness: 360, damping: 24 }}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              className={cn(
                "flex h-11 w-full items-center justify-between gap-2.5 rounded-xl border border-dashed px-3.5 text-left transition-colors",
                dragOver
                  ? "border-emerald-400 bg-emerald-500/12 text-emerald-300 shadow-[0_0_24px_rgba(16,185,129,0.2)]"
                  : "border-white/20 bg-black/55 text-zinc-300 hover:border-white/45 hover:text-white"
              )}
            >
              <span className="flex min-w-0 items-center gap-2">
                <ImagePlus className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate text-xs font-medium">
                  {lang === "vi"
                    ? "Tải ảnh lên (Kéo thả / Chọn 1:1)"
                    : "Upload 1:1 Artwork (Drop / Click)"}
                </span>
              </span>
              <span className="shrink-0 font-mono text-[10px] text-zinc-500">
                1.5MB
              </span>
            </m.button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {/* Inline External URL Bar */}
          <form
            onSubmit={handleAddExternalUrl}
            className="flex flex-wrap items-center gap-2 lg:col-span-7"
          >
            <div className="relative min-w-[130px] flex-1 sm:max-w-[160px]">
              <input
                type="text"
                value={urlName}
                onChange={(e) => setUrlName(e.target.value)}
                placeholder={lang === "vi" ? "Tên ảnh..." : "Label..."}
                className="h-11 w-full rounded-xl border border-white/12 bg-black/55 px-3 text-xs text-white placeholder:text-zinc-500 focus:border-white/40 focus:outline-none"
              />
            </div>

            <div className="relative min-w-[180px] flex-[2]">
              <Link2
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500"
                aria-hidden="true"
              />
              <input
                type="url"
                value={urlValue}
                onChange={(e) => setUrlValue(e.target.value)}
                placeholder="https://cdn.discordapp.com/..."
                className="h-11 w-full rounded-xl border border-white/12 bg-black/55 pl-8 pr-3 font-mono text-xs text-white placeholder:text-zinc-600 focus:border-white/40 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={!urlValue.trim()}
              className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl bg-white px-4 text-xs font-semibold text-[#050505] transition-colors hover:bg-zinc-200 disabled:opacity-40"
            >
              {lang === "vi" ? "Dán URL" : "Save URL"}
            </button>
          </form>
        </div>
      </div>

      {/* Feedback / Error Banners */}
      {assetError && (
        <p
          role="alert"
          className="rounded-xl border border-red-500/35 bg-red-500/10 px-4 py-2 text-xs text-red-200"
        >
          {assetError}
        </p>
      )}
      <AnimatePresence>
        {feedback && (
          <m.p
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 360, damping: 24 }}
            className="flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/12 px-4 py-2 text-xs font-medium text-emerald-300"
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{feedback}</span>
          </m.p>
        )}
      </AnimatePresence>

      {/* Square 1:1 Asset Gallery Grid with Spring Slide-Up Hover Actions */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
        {allAssets.map((asset, idx) => {
          if (!isRenderableAssetUrl(asset.url)) return null;
          const isLarge = data.presence.largeImageUrl === asset.url;
          const isSmall = data.presence.smallImageUrl === asset.url;

          return (
            <m.div
              key={asset.id}
              layout
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.22, delay: Math.min(idx * 0.035, 0.2) }}
            >
              <SpotlightTiltCard disableTilt className="p-0">
                <div className="relative aspect-square w-full overflow-hidden bg-black">
                  <Image
                    src={asset.url}
                    alt={asset.name}
                    fill
                    unoptimized
                    className="object-cover transition-transform duration-500 group-hover/spot:scale-105"
                  />

                  {/* Active Usage Pill */}
                  {(isLarge || isSmall) && (
                    <span className="absolute left-2.5 top-2.5 z-10 rounded-full bg-white px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-[#050505] shadow">
                      {isLarge ? "LARGE" : "SMALL"}
                    </span>
                  )}

                  {!asset.builtIn && (
                    <button
                      type="button"
                      aria-label={`Delete ${asset.name}`}
                      onClick={() => deleteDashboardAsset(workspaceKey, asset.id)}
                      className="absolute right-2.5 top-2.5 z-10 rounded-lg bg-black/75 p-1.5 text-zinc-300 backdrop-blur-sm transition-colors hover:bg-red-500/80 hover:text-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}

                  {/* Spring Slide-Up Hover Action Overlay */}
                  <div className="absolute inset-x-0 bottom-0 z-10 flex translate-y-2 flex-col gap-1.5 bg-gradient-to-t from-black/95 via-black/80 to-transparent p-2.5 opacity-95 transition-all duration-300 ease-out sm:translate-y-4 sm:opacity-0 sm:group-hover/spot:translate-y-0 sm:group-hover/spot:opacity-100 sm:group-focus-within/spot:translate-y-0 sm:group-focus-within/spot:opacity-100">
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleAssignLarge(asset)}
                        className="rounded-lg bg-white px-2 py-1.5 text-[10px] font-semibold text-[#050505] hover:bg-zinc-200"
                      >
                        {lang === "vi" ? "Ảnh lớn" : "Set Large"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAssignSmall(asset)}
                        className="rounded-lg border border-white/25 bg-black/80 px-2 py-1.5 text-[10px] font-semibold text-white hover:bg-white/15"
                      >
                        {lang === "vi" ? "Ảnh nhỏ" : "Set Small"}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="relative z-10 flex items-center justify-between gap-2 border-t border-white/[0.07] px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-white">
                      {asset.name}
                    </p>
                    <p className="font-mono text-[10px] uppercase text-zinc-500">
                      {asset.builtIn
                        ? "Meilys Preset"
                        : asset.kind === "upload"
                          ? "Upload"
                          : "URL"}
                    </p>
                  </div>

                  <button
                    type="button"
                    aria-label={`Copy URL for ${asset.name}`}
                    onClick={() => void handleCopy(asset)}
                    className="shrink-0 rounded-lg border border-white/12 bg-white/[0.04] p-1.5 text-zinc-300 transition-colors hover:border-white/35 hover:text-white"
                  >
                    {copiedId === asset.id ? (
                      <Check
                        className="h-3.5 w-3.5 text-emerald-400"
                        aria-hidden="true"
                      />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </SpotlightTiltCard>
            </m.div>
          );
        })}
      </div>
    </div>
  );
}
