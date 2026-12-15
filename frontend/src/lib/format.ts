const shortDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const longDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

/** 12 Dec 2026 */
export const formatDate = (date: string) => shortDate.format(new Date(date));

/** 12 December 2026 */
export const formatLongDate = (date: string) => longDate.format(new Date(date));

/** Whole minutes at 200 words a minute, never less than one. */
export const getReadingTime = (content: string) =>
  Math.max(1, Math.ceil(content.trim().split(/\s+/).length / 200));

/** Turns Markdown into plain text for a preview. */
export const getExcerpt = (markdown: string, length = 400) =>
  markdown
    .replace(/```[\s\S]*?```/g, " ") // code blocks
    .replace(/^#{1,6}\s.*$/gm, " ") // headings
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ") // images
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1") // links, keep the text
    .replace(/<\/?[a-z][^>]*>/gi, " ") // HTML tags
    .replace(/^\s*(>|[-*+]\s|\d+\.\s)\s*/gm, "") // quotes and lists
    .replace(/(\*\*|__|~~)(.+?)\1/g, "$2") // bold, strikethrough
    .replace(/(^|\W)[*_]([^*_\n]+)[*_](?=\W|$)/g, "$1$2") // italics
    .replace(/`([^`]*)`/g, "$1") // inline code
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, length);
