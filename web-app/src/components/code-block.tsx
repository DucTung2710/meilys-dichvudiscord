import * as React from "react"
import { Check, Copy, Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type CodeBlockProps = {
  language: string
  code: string
  onCopy?: () => Promise<void> | void
  copyLabel?: React.ReactNode
  copyLoading?: boolean
  copyDisabled?: boolean
  maxHeight?: number | string
  className?: string
}

const JS_KEYWORDS = new Set([
  "const", "let", "var", "function", "return", "if", "else", "for", "while",
  "do", "switch", "case", "break", "continue", "new", "in", "of", "typeof",
  "instanceof", "try", "catch", "finally", "throw", "async", "await", "class",
  "extends", "this", "super", "import", "export", "from", "as", "default",
  "true", "false", "null", "undefined", "void", "delete", "yield",
])

type Tok = { text: string; cls?: string }

function tokenizeJs(src: string): Tok[] {
  const out: Tok[] = []
  let i = 0
  const push = (text: string, cls?: string) => {
    if (text) out.push({ text, cls })
  }
  while (i < src.length) {
    const ch = src[i]
    const rest = src.slice(i)
    // line comment
    if (ch === "/" && src[i + 1] === "/") {
      const nl = src.indexOf("\n", i)
      const end = nl === -1 ? src.length : nl
      push(src.slice(i, end), "tok-comment")
      i = end
      continue
    }
    // block comment
    if (ch === "/" && src[i + 1] === "*") {
      const end = src.indexOf("*/", i + 2)
      const stop = end === -1 ? src.length : end + 2
      push(src.slice(i, stop), "tok-comment")
      i = stop
      continue
    }
    // string (single/double/backtick)
    if (ch === '"' || ch === "'" || ch === "`") {
      const quote = ch
      let j = i + 1
      while (j < src.length) {
        if (src.charCodeAt(j) === 92) { j += 2; continue }
        if (src[j] === quote) { j++; break }
        j++
      }
      push(src.slice(i, j), "tok-string")
      i = j
      continue
    }
    // number
    if (/[0-9]/.test(ch)) {
      const m = /^[0-9]+(\.[0-9]+)?/.exec(rest)
      if (m) {
        push(m[0], "tok-number")
        i += m[0].length
        continue
      }
    }
    // identifier / keyword
    if (/[A-Za-z_$]/.test(ch)) {
      const m = /^[A-Za-z0-9_$]+/.exec(rest)!
      const word = m[0]
      if (JS_KEYWORDS.has(word)) push(word, "tok-keyword")
      else if (/^[A-Z]/.test(word)) push(word, "tok-class")
      else push(word)
      i += word.length
      continue
    }
    push(ch)
    i++
  }
  return out
}

function highlightLine(line: string, language: string): React.ReactNode {
  if (language.toLowerCase() !== "javascript" && language.toLowerCase() !== "js") {
    return line || "​"
  }
  const toks = tokenizeJs(line)
  return toks.map((t, idx) =>
    t.cls ? (
      <span key={idx} className={t.cls}>{t.text}</span>
    ) : (
      <React.Fragment key={idx}>{t.text}</React.Fragment>
    )
  )
}

export function CodeBlock({
  language,
  code,
  onCopy,
  copyLabel,
  copyLoading,
  copyDisabled,
  maxHeight,
  className,
}: CodeBlockProps) {
  const [copied, setCopied] = React.useState(false)
  const copiedTimer = React.useRef<number | null>(null)

  React.useEffect(() => {
    return () => {
      if (copiedTimer.current) window.clearTimeout(copiedTimer.current)
    }
  }, [])

  const handleCopy = async () => {
    if (copyDisabled || copyLoading) return
    try {
      if (onCopy) {
        await onCopy()
      }
      else {
        await navigator.clipboard.writeText(code)
        console.log("[meilys] script copied")
      }
      setCopied(true)
      if (copiedTimer.current) window.clearTimeout(copiedTimer.current)
      copiedTimer.current = window.setTimeout(() => setCopied(false), 1500)
    } catch {
      // ignore
    }
  }

  const lines = React.useMemo(() => code.split("\n"), [code])
  const lineNumWidth = String(lines.length).length
  const masked = maxHeight !== undefined

  return (
    <div
      className={cn(
        "rounded-xl border bg-card overflow-hidden flex flex-col",
        "[--code-fg:theme(colors.foreground)]",
        "[&_.tok-keyword]:text-violet-500 dark:[&_.tok-keyword]:text-violet-300",
        "[&_.tok-string]:text-emerald-600 dark:[&_.tok-string]:text-emerald-300",
        "[&_.tok-comment]:text-muted-foreground/70 [&_.tok-comment]:italic",
        "[&_.tok-number]:text-amber-600 dark:[&_.tok-number]:text-amber-300",
        "[&_.tok-class]:text-sky-600 dark:[&_.tok-class]:text-sky-300",
        className
      )}
    >
      <div className="flex items-center justify-between border-b bg-muted/40 px-3 py-1.5">
        <span className="text-xs font-medium text-muted-foreground">{language}</span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleCopy}
          disabled={copyDisabled || copyLoading}
          className="h-7 gap-1.5 text-xs"
        >
          {copyLoading ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : copied ? (
            <Check className="size-3.5" />
          ) : (
            <Copy className="size-3.5" />
          )}
          {copyLabel ?? (copied ? "Copied!" : "Copy")}
        </Button>
      </div>
      <div className="relative">
        <div className="overflow-hidden" style={{ maxHeight }}>
          <pre className="font-mono text-xs leading-relaxed py-2">
            {lines.map((line, i) => (
              <div key={i} className="flex">
                <span
                  className="select-none pr-3 pl-3 text-right text-muted-foreground/60 tabular-nums"
                  style={{ minWidth: `${lineNumWidth + 2}ch` }}
                >
                  {i + 1}
                </span>
                <span className="whitespace-pre overflow-hidden">
                  {highlightLine(line, language)}
                </span>
              </div>
            ))}
          </pre>
        </div>
        {masked && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-b from-transparent to-card backdrop-blur-[2px] [mask-image:linear-gradient(to_bottom,transparent,black_60%)]"
          />
        )}
      </div>
    </div>
  )
}

export default CodeBlock