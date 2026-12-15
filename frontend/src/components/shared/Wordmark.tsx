import { cn } from "@/lib/utils";

/** "folio." with the full stop in sky ink. */
export default function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "font-serif text-[22px] leading-none font-medium text-foreground",
        className,
      )}
    >
      folio<span className="text-link">.</span>
    </span>
  );
}
