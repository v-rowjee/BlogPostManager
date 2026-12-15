import { cn } from "@/lib/utils";

export type SortOption = "latest" | "oldest";

const OPTIONS: { value: SortOption; label: string }[] = [
  { value: "latest", label: "Latest" },
  { value: "oldest", label: "Oldest" },
];

/** A two-way segmented control for story order. */
export default function SortToggle({
  value,
  onChange,
}: {
  value: SortOption;
  onChange: (value: SortOption) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Sort stories"
      className="flex h-9 shrink-0 items-center rounded-lg bg-muted p-0.5"
    >
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "h-8 rounded-md px-3 text-[13px] transition-colors duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
            value === option.value
              ? "bg-card font-medium text-foreground shadow-[0_1px_2px_rgba(15,29,43,0.08)]"
              : "text-secondary-foreground hover:text-foreground",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
