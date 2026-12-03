import fontsData from "@/astra/lib/data/fonts.json";

interface RawFont {
  id: string;
  name: string;
  position: number;
  map: Record<string, string>;
}

export interface FontOption {
  id: string;
  name: string;
  /** 1-based numeric id for inline `{font:N}` overrides. */
  num: number;
}

const FONTS = fontsData as RawFont[];
const BY_ID = new Map(FONTS.map((f) => [f.id, f]));
const BY_NUM = new Map(FONTS.map((f) => [f.position + 1, f]));

/** Ordered Unicode font selector options. */
export const FONT_OPTIONS: FontOption[] = FONTS.map((f) => ({
  id: f.id,
  name: f.id === "Default" ? f.name : applyFont(f.id, f.name),
  num: f.position + 1,
}));

/** Transform `text` into `fontId`, passing unmapped chars through unchanged. */
export function applyFont(fontId: string, text: string): string {
  if (!fontId || fontId.toLowerCase() === "default") return text;
  const font = BY_ID.get(fontId);
  if (!font) return text;
  let out = "";
  for (const ch of text) {
    out += font.map[ch] ?? ch;
  }
  return out;
}

interface Segment {
  fontId: string | null;
  text: string;
}

function splitSegments(text: string): Segment[] {
  const segments: Segment[] = [{ fontId: null, text: "" }];
  let rest = text;
  for (;;) {
    const idx = rest.indexOf("{font:");
    if (idx === -1) break;
    const after = rest.slice(idx + "{font:".length);
    const close = after.indexOf("}");
    if (close === -1) break;
    const numStr = after.slice(0, close).trim();
    const isNum = numStr.length > 0 && /^\d+$/.test(numStr);
    if (isNum) {
      segments[segments.length - 1].text += rest.slice(0, idx);
      const f = BY_NUM.get(Number(numStr));
      segments.push({ fontId: f ? f.id : null, text: "" });
      rest = after.slice(close + 1);
    } else {
      segments[segments.length - 1].text += rest.slice(
        0,
        idx + "{font:".length
      );
      rest = after;
    }
  }
  segments[segments.length - 1].text += rest;
  return segments;
}

/** Apply field font while honoring inline `{font:N}` tokens. */
export function applyFieldFont(globalId: string, text: string): string {
  if (!text || !text.includes("{font:")) return applyFont(globalId, text);
  const segments = splitSegments(text);
  const nonEmpty = segments.filter((s) => s.text.length > 0).length;
  if (nonEmpty > 1) {
    return segments
      .map((s) => applyFont(s.fontId ?? globalId, s.text))
      .join("");
  }
  const whole = segments.map((s) => s.text).join("");
  const fontId = segments.find((s) => s.fontId !== null)?.fontId ?? globalId;
  return applyFont(fontId, whole);
}
