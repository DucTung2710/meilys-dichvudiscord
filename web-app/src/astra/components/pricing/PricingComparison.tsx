
import { useState } from "react";
import { AnimatePresence, m } from "framer-motion";
import { Check, ChevronDown, Minus } from "lucide-react";
import { ScrollReveal } from "@/astra/components/ui/ScrollReveal";
import { useLanguage } from "@/astra/lib/i18n";
import { cn } from "@/astra/lib/cn";

function CellValue({ val }: { val: string | boolean }) {
  if (typeof val === "boolean") {
    return val ? (
      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white text-[#050505]">
        <Check className="h-3 w-3" aria-label="Supported" />
      </span>
    ) : (
      <Minus className="mx-auto h-4 w-4 text-zinc-600" aria-label="Not included" />
    );
  }
  return <span className="text-xs font-medium text-zinc-200">{val}</span>;
}

export function PricingComparison() {
  const { lang } = useLanguage();
  const [tableTab, setTableTab] = useState<"personal" | "group">("personal");
  const [openId, setOpenId] = useState<string | null>("token-role");

  const personalRows =
    lang === "vi"
      ? [
          { label: "Token Discord", values: ["1 Token", "2 Token", "4 Token", "6 Token"] },
          { label: "RPC chạy cùng lúc / token", values: [false, "1", "3", "5"] },
          { label: "Dòng Custom Status", values: [false, "5", "15", "25"] },
          { label: "Auto Quest 24/7", values: [true, true, true, true] },
          { label: "Treo voice, SuperUtils", values: [false, true, true, true] },
          { label: "Dung lượng ảnh", values: [false, "10MB", "20MB", "30MB"] },
        ]
      : [
          { label: "Discord tokens", values: ["1 Token", "2 Tokens", "4 Tokens", "6 Tokens"] },
          { label: "Live RPCs per token", values: [false, "1", "3", "5"] },
          { label: "Custom status lines", values: [false, "5", "15", "25"] },
          { label: "Auto Quest 24/7", values: [true, true, true, true] },
          { label: "Voice camping, SuperUtils", values: [false, true, true, true] },
          { label: "Media storage", values: [false, "10MB", "20MB", "30MB"] },
        ];

  const groupRows =
    lang === "vi"
      ? [
          {
            label: "Số lượng Token nhóm",
            values: ["20 Token", "35 Token", "50 Token"],
          },
          {
            label: "Thêm 1 Token vào nhóm",
            values: ["10k / Token", "10k / Token", "10k / Token"],
          },
          {
            label: "Quản lý nhóm tại /select",
            values: [true, true, true],
          },
          {
            label: "Preset dùng chung toàn team",
            values: [true, true, true],
          },
          {
            label: "Rotating RPC & Auto-Switch",
            values: [true, true, true],
          },
          {
            label: "Webhook & OBS API nhóm",
            values: [false, true, true],
          },
          {
            label: "Hỗ trợ ưu tiên",
            values: ["Tiêu chuẩn", "Ưu tiên", "VIP 24/7"],
          },
        ]
      : [
          {
            label: "Group Token Quota",
            values: ["20 Tokens", "35 Tokens", "50 Tokens"],
          },
          {
            label: "Extra Group Token Add-on",
            values: ["10k / Token", "10k / Token", "10k / Token"],
          },
          {
            label: "Team Batch Control (/select)",
            values: [true, true, true],
          },
          {
            label: "Shared Team Presets",
            values: [true, true, true],
          },
          {
            label: "Rotating RPC & Auto-Switch",
            values: [true, true, true],
          },
          {
            label: "Group Webhook & OBS API",
            values: [false, true, true],
          },
          {
            label: "Support Tier",
            values: ["Standard", "Priority", "24/7 VIP"],
          },
        ];

  const faqs =
    lang === "vi"
      ? [
          {
            id: "token-role",
            question: "Token trong gói dùng để làm gì?",
            answer:
              "Mỗi slot Token gắn một tài khoản Discord (bằng token của tài khoản đó). Server Meilys chạy Rich Presence, Custom Status và Auto Quest 24/7 trên cloud cho tài khoản đó, không cần bật máy.",
          },
          {
            id: "duration",
            question: "Gói dùng được bao lâu?",
            answer:
              "Mỗi gói có hạn 30 ngày, thanh toán bằng số dư ví trên web. Hết hạn thì RPC dừng cho tới khi gia hạn.",
          },
          {
            id: "upgrade",
            question: "Muốn thêm tài khoản thì làm sao?",
            answer: "Nâng lên gói cao hơn để có thêm slot Token.",
          },
        ]
      : [
          {
            id: "token-role",
            question: "What is a Token slot for?",
            answer:
              "Each Token slot links one Discord account (via that account's token). Meilys runs its Rich Presence, Custom Status and Auto Quest 24/7 in the cloud, no PC needed.",
          },
          {
            id: "duration",
            question: "How long does a plan last?",
            answer:
              "Each plan lasts 30 days and is paid from your web wallet balance. When it expires, RPC stops until you renew.",
          },
          {
            id: "upgrade",
            question: "How do I add more accounts?",
            answer: "Upgrade to a bigger plan for more Token slots.",
          },
        ];

  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
      <ScrollReveal className="mt-8">
        <div className="mb-6 flex flex-col items-center justify-between gap-4 sm:flex-row">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-zinc-400">
              {lang === "vi" ? "So sánh chi tiết" : "Comparison"}
            </p>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {lang === "vi"
                ? "Đối chiếu tính năng từng gói"
                : "Compare Plans Side by Side"}
            </h2>
          </div>

          <div className="inline-flex items-center rounded-full border border-white/15 bg-black/65 p-1">
            {(
              [
                {
                  id: "personal" as const,
                  label: lang === "vi" ? "Cá nhân" : "Personal",
                },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTableTab(t.id)}
                className={cn(
                  "rounded-full px-4 py-1.5 text-xs font-medium transition-colors",
                  tableTab === t.id
                    ? "bg-white text-[#050505]"
                    : "text-zinc-400 hover:text-white"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mono-card overflow-x-auto rounded-2xl">
          {tableTab === "personal" ? (
            <table className="w-full min-w-[640px] border-collapse text-left">
              <thead>
                <tr className="border-b border-white/10 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  <th className="px-5 py-4">
                    {lang === "vi" ? "Tính năng" : "Feature"}
                  </th>
                  <th className="px-4 py-4 text-center">Free · 0đ</th>
                  <th className="px-4 py-4 text-center">Luna · 35k</th>
                  <th className="px-4 py-4 text-center text-white">
                    Terra · 55k
                  </th>
                  <th className="px-4 py-4 text-center">Sol · 80k</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {personalRows.map((row) => (
                  <tr
                    key={row.label}
                    className="transition-colors hover:bg-white/[0.04]"
                  >
                    <td className="px-5 py-3.5 text-xs font-medium text-zinc-300 sm:text-sm">
                      {row.label}
                    </td>
                    {row.values.map((val, idx) => (
                      <td
                        key={idx}
                        className={`px-4 py-3.5 text-center ${
                          idx === 2 ? "bg-white/[0.03]" : ""
                        }`}
                      >
                        <CellValue val={val} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full min-w-[560px] border-collapse text-left">
              <thead>
                <tr className="border-b border-white/10 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  <th className="px-5 py-4">
                    {lang === "vi" ? "Tính năng nhóm" : "Group Feature"}
                  </th>
                  <th className="px-4 py-4 text-center">Nhóm Plus · 150k</th>
                  <th className="px-4 py-4 text-center text-white">
                    Nhóm Pro · 250k
                  </th>
                  <th className="px-4 py-4 text-center">Nhóm Max · 300k</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {groupRows.map((row) => (
                  <tr
                    key={row.label}
                    className="transition-colors hover:bg-white/[0.04]"
                  >
                    <td className="px-5 py-3.5 text-xs font-medium text-zinc-300 sm:text-sm">
                      {row.label}
                    </td>
                    {row.values.map((val, idx) => (
                      <td
                        key={idx}
                        className={`px-4 py-3.5 text-center ${
                          idx === 1 ? "bg-white/[0.03]" : ""
                        }`}
                      >
                        <CellValue val={val} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </ScrollReveal>

      <ScrollReveal className="mx-auto mt-20 max-w-3xl">
        <h2 className="text-center text-2xl font-bold tracking-tight text-white">
          {lang === "vi" ? "Câu hỏi về gói & Token" : "Pricing & Token FAQ"}
        </h2>

        <div className="mt-8 space-y-3">
          {faqs.map((item) => {
            const isOpen = openId === item.id;
            const panelId = `pricing-faq-${item.id}`;
            return (
              <div
                key={item.id}
                className="mono-card overflow-hidden rounded-xl transition-colors hover:border-white/25"
              >
                <h3>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenId(isOpen ? null : item.id)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium text-white transition-colors hover:bg-white/[0.03]"
                  >
                    <span>{item.question}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-white" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </h3>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <m.div
                      id={panelId}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-white/10 px-5 py-4 text-sm leading-relaxed text-zinc-400">
                        {item.answer}
                      </div>
                    </m.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </ScrollReveal>
    </div>
  );
}
