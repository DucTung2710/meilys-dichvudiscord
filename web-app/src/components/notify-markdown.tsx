import Markdown from "react-markdown";

/**
 * Inline-only, sanitized markdown for notify banners. No `rehype-raw`, so any
 * raw HTML in a message is escaped rather than rendered — a message containing
 * `<img onerror=…>` or `<script>` shows as inert text. `allowedElements` +
 * `unwrapDisallowed` strip anything outside the inline whitelist (headings,
 * images, lists, blockquotes) down to their text. Links always open in a new
 * tab with `rel="noreferrer noopener"`.
 */
export function NotifyMarkdown({ children }: { children: string }) {
  return (
    <Markdown
      allowedElements={["p", "a", "strong", "em", "code", "del", "br"]}
      unwrapDisallowed
      components={{
        p: ({ children }) => <span>{children}</span>,
        a: ({ children, href }) => (
          <a
            href={href}
            target="_blank"
            rel="noreferrer noopener"
            className="underline underline-offset-2 hover:opacity-80"
          >
            {children}
          </a>
        ),
      }}
    >
      {children}
    </Markdown>
  );
}
