import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Folio's signature: the mono dateline set above or below every story title,
 * like "12 Dec 2026 · 6 min read". Pass the parts; empty ones are skipped.
 */
export default function Dateline({
  parts,
  className,
}: {
  parts: ReactNode[];
  className?: string;
}) {
  const visible = parts.filter(
    (part) => part !== null && part !== undefined && part !== false && part !== "",
  );

  return (
    <p
      className={cn(
        "font-mono text-xs leading-4 text-muted-foreground tabular-nums",
        className,
      )}
    >
      {visible.map((part, index) => (
        <span key={index}>
          {index > 0 && <span aria-hidden="true"> · </span>}
          {part}
        </span>
      ))}
    </p>
  );
}
