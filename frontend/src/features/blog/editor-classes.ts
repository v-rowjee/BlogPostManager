/** Classes for the TipTap writing surface, matched to how the story reads once published. */
export const EDITOR_CLASSES = [
  "min-h-[500px] text-[17px] leading-[1.75] text-foreground/90 outline-none sm:text-[18px]",
  "[&_:is(h1,h2,h3)]:font-serif [&_:is(h1,h2,h3)]:font-medium [&_:is(h1,h2,h3)]:leading-tight [&_:is(h1,h2,h3)]:text-foreground",
  "[&_h1]:mt-10 [&_h1]:mb-4 [&_h1]:text-[30px] [&_h2]:mt-10 [&_h2]:mb-4 [&_h2]:text-[26px] [&_h3]:mt-8 [&_h3]:mb-3 [&_h3]:text-[22px]",
  "[&_p]:mb-5 [&_li>p]:mb-1 [&_:is(ul,ol,pre)]:mb-5 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6",
  "[&_blockquote]:my-6 [&_blockquote]:border-l-2 [&_blockquote]:border-link [&_blockquote]:pl-5 [&_blockquote]:font-serif [&_blockquote]:text-[20px] [&_blockquote]:text-foreground",
].join(" ");
