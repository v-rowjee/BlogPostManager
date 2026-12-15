import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

const remarkPlugins = [remarkGfm];

const HEADING_CLASS = "text-sm font-medium text-foreground";

const components: Components = {
  h1: ({ children }) => <h4 className={HEADING_CLASS}>{children}</h4>,
  h2: ({ children }) => <h4 className={HEADING_CLASS}>{children}</h4>,
  h3: ({ children }) => <h4 className={HEADING_CLASS}>{children}</h4>,
  h4: ({ children }) => <h4 className={HEADING_CLASS}>{children}</h4>,
  h5: ({ children }) => <h4 className={HEADING_CLASS}>{children}</h4>,
  h6: ({ children }) => <h4 className={HEADING_CLASS}>{children}</h4>,
  ul: ({ children }) => (
    <ul className="list-disc space-y-1 pl-4 marker:text-muted-foreground">{children}</ul>
  ),
  ol: ({ children, start }) => (
    <ol
      start={start}
      className="list-decimal space-y-1 pl-5 marker:text-muted-foreground"
    >
      {children}
    </ol>
  ),
  a: ({ children, href }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-link underline underline-offset-2"
    >
      {children}
    </a>
  ),
  blockquote: ({ children }) => (
    <blockquote className="border-l-2 border-border pl-3 text-secondary-foreground">
      {children}
    </blockquote>
  ),
  code: ({ children }) => (
    <code className="inline rounded bg-muted px-1 py-0.5 font-mono text-xs text-foreground">
      {children}
    </code>
  ),
  pre: ({ children }) => (
    <pre className="overflow-x-auto rounded-lg bg-muted p-3 [&_code]:p-0">
      {children}
    </pre>
  ),
  table: ({ children }) => (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-xs [&_td]:border [&_td]:border-border [&_td]:px-2 [&_td]:py-1 [&_th]:border [&_th]:border-border [&_th]:px-2 [&_th]:py-1 [&_th]:text-left">
        {children}
      </table>
    </div>
  ),
  hr: () => <hr className="border-border" />,
};

/** Renders an assistant answer as formatted Markdown. Raw HTML is not rendered. */
export function ChatMarkdown({ children }: { children: string }) {
  return (
    <div className="flex flex-col gap-2 wrap-anywhere [&_li>ol]:mt-1 [&_li>ul]:mt-1">
      <ReactMarkdown remarkPlugins={remarkPlugins} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  );
}

/**
 * Renders a one-line Markdown snippet as plain text, dropping the syntax but
 * keeping the words. List and quote markers are removed up front because they
 * would leave stray whitespace, and `**` because a snippet can be cut mid-bold.
 */
export function MarkdownText({ children }: { children: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={remarkPlugins}
      allowedElements={[]}
      unwrapDisallowed
    >
      {children.replace(/^\s*(?:[-*+>]|\d+[.)])\s+/, "").replaceAll("**", "")}
    </ReactMarkdown>
  );
}
