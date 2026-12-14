import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

const remarkPlugins = [remarkGfm];

// Global `p` and `code` styles are unlayered, so overriding them needs `!`.
const HEADING_CLASS = "m-0 text-sm font-semibold tracking-normal text-[#0c2d48]";

const components: Components = {
  h1: ({ children }) => <h4 className={HEADING_CLASS}>{children}</h4>,
  h2: ({ children }) => <h4 className={HEADING_CLASS}>{children}</h4>,
  h3: ({ children }) => <h4 className={HEADING_CLASS}>{children}</h4>,
  h4: ({ children }) => <h4 className={HEADING_CLASS}>{children}</h4>,
  h5: ({ children }) => <h4 className={HEADING_CLASS}>{children}</h4>,
  h6: ({ children }) => <h4 className={HEADING_CLASS}>{children}</h4>,
  ul: ({ children }) => (
    <ul className="list-disc space-y-1 pl-4 marker:text-sky-700">{children}</ul>
  ),
  ol: ({ children, start }) => (
    <ol
      start={start}
      className="list-decimal space-y-1 pl-5 marker:text-sky-700"
    >
      {children}
    </ol>
  ),
  a: ({ children, href }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-sky-700 underline underline-offset-2 hover:text-sky-900"
    >
      {children}
    </a>
  ),
  blockquote: ({ children }) => (
    <blockquote className="border-l-2 border-sky-300 pl-3 text-slate-600">
      {children}
    </blockquote>
  ),
  code: ({ children }) => (
    <code className="inline! bg-sky-100! px-1! py-0.5! text-xs! text-[#0c2d48]!">
      {children}
    </code>
  ),
  pre: ({ children }) => (
    <pre className="overflow-x-auto rounded-lg bg-sky-100 p-2.5 [&_code]:p-0!">
      {children}
    </pre>
  ),
  table: ({ children }) => (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-xs [&_td]:border [&_td]:border-sky-200 [&_td]:px-2 [&_td]:py-1 [&_th]:border [&_th]:border-sky-200 [&_th]:px-2 [&_th]:py-1 [&_th]:text-left">
        {children}
      </table>
    </div>
  ),
  hr: () => <hr className="border-sky-200" />,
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
