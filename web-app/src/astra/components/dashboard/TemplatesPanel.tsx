
import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "@/astra/next/image";
import { AnimatePresence, m } from "framer-motion";
import {
  ArrowRight,
  Check,
  Code2,
  Copy,
  Layers,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { SpotlightTiltCard } from "@/astra/components/dashboard/DashboardMotion";
import {
  BUILTIN_TEMPLATES,
  deleteCustomTemplate,
  saveCustomTemplate,
  updatePresenceConfig,
  type DashboardTemplate,
  type DashboardTemplateCategory,
  type DashboardWorkspaceData,
  type PresenceConfig,
} from "@/astra/lib/dashboard-store";
import { cn } from "@/astra/lib/cn";

type FilterCategory = "All" | DashboardTemplateCategory;

export interface TemplatesPanelProps {
  workspaceKey: string;
  data: DashboardWorkspaceData;
  lang: "vi" | "en";
  onAppliedToStudio: () => void;
}

function isPreviewSrc(url?: string): url is string {
  if (!url) return false;
  const clean = url.trim();
  return (
    clean.startsWith("/") ||
    clean.startsWith("https://") ||
    clean.startsWith("http://") ||
    clean.startsWith("data:image/")
  );
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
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

export function TemplatesPanel({
  workspaceKey,
  data,
  lang,
  onAppliedToStudio,
}: TemplatesPanelProps) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<FilterCategory>("All");
  const [importOpen, setImportOpen] = useState(false);
  const [importName, setImportName] = useState("");
  const [importJson, setImportJson] = useState("");
  const [importError, setImportError] = useState<string | null>(null);
  const [copiedJson, setCopiedJson] = useState(false);
  const [appliedId, setAppliedId] = useState<string | null>(null);
  const applyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (applyTimerRef.current !== null) {
        window.clearTimeout(applyTimerRef.current);
      }
    };
  }, []);

  const allTemplates: DashboardTemplate[] = [
    ...data.customTemplates,
    ...BUILTIN_TEMPLATES,
  ];

  const categories: Array<{ id: FilterCategory; label: string }> = [
    { id: "All", label: lang === "vi" ? "Tất cả" : "All" },
    { id: "Minimalist", label: "Minimalist" },
    { id: "Gaming", label: "Gaming" },
    { id: "Developer", label: "Developer" },
    { id: "Anime", label: "Anime" },
    { id: "Custom", label: lang === "vi" ? "Của tôi" : "Mine" },
  ];

  const q = search.trim().toLowerCase();
  const filtered = allTemplates.filter((tpl) => {
    const matchesCat = category === "All" || tpl.category === category;
    if (!matchesCat) return false;
    if (!q) return true;
    return (
      tpl.name.toLowerCase().includes(q) ||
      (tpl.config.title ?? "").toLowerCase().includes(q) ||
      (tpl.config.details ?? "").toLowerCase().includes(q)
    );
  });

  const handleApply = (tpl: DashboardTemplate) => {
    updatePresenceConfig(workspaceKey, { ...tpl.config, enabled: true });
    setAppliedId(tpl.id);
    if (applyTimerRef.current !== null) {
      window.clearTimeout(applyTimerRef.current);
    }
    applyTimerRef.current = window.setTimeout(() => {
      setAppliedId(null);
      onAppliedToStudio();
    }, 320);
  };

  const handleExportCurrent = async () => {
    const {
      activityKind,
      title,
      details,
      state,
      largeImageUrl,
      largeImageText,
      smallImageUrl,
      smallImageText,
      timestampMode,
      button1Label,
      button1Url,
      button2Label,
      button2Url,
    } = data.presence;

    const payload = JSON.stringify(
      {
        activityKind,
        title,
        details,
        state,
        largeImageUrl,
        largeImageText,
        smallImageUrl,
        smallImageText,
        timestampMode,
        button1Label,
        button1Url,
        button2Label,
        button2Url,
      },
      null,
      2
    );

    const ok = await copyText(payload);
    if (ok) {
      setCopiedJson(true);
      window.setTimeout(() => setCopiedJson(false), 1800);
    }
  };

  const handleImportSubmit = (e: FormEvent) => {
    e.preventDefault();
    setImportError(null);
    try {
      const parsed = JSON.parse(importJson) as Partial<PresenceConfig>;
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        setImportError(
          lang === "vi"
            ? "Dữ liệu JSON không hợp lệ."
            : "Invalid JSON preset object."
        );
        return;
      }

      saveCustomTemplate(workspaceKey, {
        name:
          importName.trim() ||
          parsed.title?.trim() ||
          (lang === "vi" ? "Template đã nhập" : "Imported Template"),
        category: "Custom",
        config: parsed,
      });

      setImportName("");
      setImportJson("");
      setImportOpen(false);
      setCategory("Custom");
    } catch {
      setImportError(
        lang === "vi"
          ? "Không thể đọc JSON — kiểm tra lại cú pháp dấu ngoặc nhọn."
          : "Invalid JSON syntax — please check formatting."
      );
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      {/* Compact Toolbar: Search + Category Pills + Share/Import JSON */}
      <div className="mono-card space-y-3 rounded-2xl border-white/15 bg-[#090a0f]/95 p-4">
        <div className="flex flex-col justify-between gap-2.5 md:flex-row md:items-center">
          <div className="relative flex-1 md:max-w-sm">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                lang === "vi"
                  ? "Tìm template theo tên, game, IDE..."
                  : "Search templates by title, game, IDE..."
              }
              className="h-9 w-full rounded-full border border-white/12 bg-black/55 pl-9 pr-4 text-xs text-white placeholder:text-zinc-500 focus:border-white/40 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCurrent}
              className="inline-flex h-8.5 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3.5 text-xs font-medium text-zinc-200 transition-colors hover:border-white/35 hover:bg-white/10 hover:text-white"
            >
              {copiedJson ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span>{lang === "vi" ? "Đã chép JSON" : "JSON Copied"}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {lang === "vi" ? "Xuất JSON" : "Export JSON"}
                  </span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setImportOpen((v) => !v)}
              className="inline-flex h-8.5 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-semibold text-[#050505] transition-colors hover:bg-zinc-200"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{lang === "vi" ? "Nhập JSON" : "Import JSON"}</span>
            </button>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={cn(
                  "relative rounded-full border px-3 py-1 text-[11px] font-medium transition-colors",
                  active
                    ? "border-transparent text-[#050505]"
                    : "border-white/12 bg-black/45 text-zinc-400 hover:border-white/30 hover:text-white"
                )}
              >
                {active && (
                  <m.span
                    layoutId="template-cat-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-white shadow-sm"
                  />
                )}
                <span className="relative z-10">{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Collapsible JSON Import Drawer */}
        <AnimatePresence>
          {importOpen && (
            <m.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              onSubmit={handleImportSubmit}
              className="overflow-hidden border-t border-white/10 pt-3"
            >
              <div className="space-y-2.5 rounded-xl border border-white/12 bg-black/60 p-3.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-white">
                  <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {lang === "vi"
                      ? "Dán JSON Template được chia sẻ"
                      : "Paste Shared Template JSON"}
                  </span>
                </div>

                <input
                  type="text"
                  value={importName}
                  onChange={(e) => setImportName(e.target.value)}
                  placeholder={
                    lang === "vi"
                      ? "Tên gợi nhớ cho Template (tùy chọn)"
                      : "Template display name (optional)"
                  }
                  className="h-8.5 w-full rounded-xl border border-white/12 bg-[#0a0b0f] px-3 text-xs text-white placeholder:text-zinc-500 focus:border-white/40 focus:outline-none"
                />

                <textarea
                  rows={3}
                  value={importJson}
                  onChange={(e) => setImportJson(e.target.value)}
                  placeholder='{"title": "Visual Studio Code", "details": "Coding 24/7"}'
                  className="astra-scrollbar w-full resize-none rounded-xl border border-white/12 bg-[#0a0b0f] px-3 py-2 font-mono text-xs text-white placeholder:text-zinc-600 focus:border-white/40 focus:outline-none"
                />

                {importError && (
                  <p role="alert" className="text-xs text-red-300">
                    {importError}
                  </p>
                )}

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setImportOpen(false)}
                    className="rounded-full border border-white/15 px-4 py-1 text-xs text-zinc-300 hover:bg-white/10"
                  >
                    {lang === "vi" ? "Hủy" : "Cancel"}
                  </button>
                  <button
                    type="submit"
                    disabled={!importJson.trim()}
                    className="rounded-full bg-white px-4 py-1 text-xs font-semibold text-[#050505] hover:bg-zinc-200 disabled:opacity-40"
                  >
                    {lang === "vi" ? "Lưu Template" : "Save Template"}
                  </button>
                </div>
              </div>
            </m.form>
          )}
        </AnimatePresence>
      </div>

      {/* Templates Grid */}
      {filtered.length === 0 ? (
        <div className="mono-card flex flex-col items-center justify-center rounded-2xl border-dashed border-white/15 py-12 text-center">
          <Layers className="mb-2.5 h-6 w-6 text-zinc-500" aria-hidden="true" />
          <p className="text-sm font-semibold text-white">
            {lang === "vi"
              ? "Không tìm thấy Template phù hợp"
              : "No matching templates found"}
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            {lang === "vi"
              ? "Thử từ khóa khác hoặc tạo mới từ RPC Studio."
              : "Try another search filter or save one from RPC Studio."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((tpl, idx) => {
            const art = isPreviewSrc(tpl.config.largeImageUrl)
              ? tpl.config.largeImageUrl
              : "/astra/astra-avatar.png";
            const buttons = [
              tpl.config.button1Label,
              tpl.config.button2Label,
            ].filter(Boolean);
            const isApplying = appliedId === tpl.id;

            return (
              <m.div
                key={tpl.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.25,
                  delay: Math.min(idx * 0.035, 0.2),
                }}
              >
                <SpotlightTiltCard className="flex h-full flex-col justify-between p-4">
                  <div className="relative z-10">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.05] px-2 py-0.5 font-mono text-[10px] text-zinc-300">
                          <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                          {tpl.category}
                        </span>
                        <h3 className="mt-1.5 truncate text-sm font-bold text-white">
                          {tpl.name}
                        </h3>
                      </div>

                      {!tpl.builtIn && (
                        <button
                          type="button"
                          aria-label={`Delete ${tpl.name}`}
                          onClick={() => deleteCustomTemplate(workspaceKey, tpl.id)}
                          className="rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-white/10 hover:text-white"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    {/* Mini Discord Activity Preview */}
                    <div className="mt-3 flex items-center gap-3 rounded-xl border border-white/10 bg-[#121318] p-2.5">
                      <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-white/15 bg-black">
                        <Image
                          src={art}
                          alt={tpl.name}
                          width={44}
                          height={44}
                          unoptimized
                          className="h-full w-full object-cover transition-transform duration-300 group-hover/spot:scale-105"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-mono text-[9px] uppercase tracking-wider text-zinc-400">
                          {tpl.config.activityKind || "playing"}
                        </p>
                        <p className="truncate text-xs font-semibold text-white">
                          {tpl.config.title || tpl.name}
                        </p>
                        <p className="truncate text-[11px] text-zinc-400">
                          {tpl.config.details || tpl.config.state}
                        </p>
                      </div>
                    </div>

                    {buttons.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {buttons.map((b, i) => (
                          <span
                            key={`${tpl.id}-btn-${i}`}
                            className="rounded-md border border-white/10 bg-black/50 px-2 py-0.5 text-[10px] text-zinc-300"
                          >
                            {b}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <m.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => handleApply(tpl)}
                    className={cn(
                      "relative z-10 mt-3.5 inline-flex h-8.5 w-full items-center justify-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-colors",
                      isApplying
                        ? "bg-emerald-400 text-[#050505] shadow-[0_0_24px_rgba(52,211,153,0.45)]"
                        : "bg-white text-[#050505] hover:bg-zinc-200"
                    )}
                  >
                    {isApplying ? (
                      <m.span
                        initial={{ scale: 0.5, opacity: 0 }}
                        animate={{ scale: 1.1, opacity: 1 }}
                        transition={{ type: "spring", stiffness: 500, damping: 20 }}
                        className="inline-flex items-center gap-1.5"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {lang === "vi" ? "Đã áp dụng!" : "Applied!"}
                        </span>
                      </m.span>
                    ) : (
                      <>
                        <span>
                          {lang === "vi"
                            ? "Áp dụng vào Studio"
                            : "Apply to Studio"}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </>
                    )}
                  </m.button>
                </SpotlightTiltCard>
              </m.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
