import { ArrowDown } from "lucide-react";
import { useEffect, useState, type RefObject } from "react";

import { Button } from "@/components/ui/button";

interface ScrollDownButtonProps {
  contentRef: RefObject<HTMLElement | null>;
  hasContent: boolean;
}

export default function ScrollDownButton({
  contentRef,
  hasContent,
}: ScrollDownButtonProps) {
  const [hasMoreContentBelow, setHasMoreContentBelow] = useState(false);

  useEffect(() => {
    const updateContentHint = () => {
      const content = contentRef.current;
      setHasMoreContentBelow(
        Boolean(
          hasContent &&
            content &&
            content.getBoundingClientRect().bottom > window.innerHeight,
        ),
      );
    };

    window.addEventListener("scroll", updateContentHint, { passive: true });
    window.addEventListener("resize", updateContentHint);
    const resizeObserver = contentRef.current
      ? new ResizeObserver(updateContentHint)
      : null;
    if (contentRef.current) resizeObserver?.observe(contentRef.current);
    updateContentHint();

    return () => {
      window.removeEventListener("scroll", updateContentHint);
      window.removeEventListener("resize", updateContentHint);
      resizeObserver?.disconnect();
    };
  }, [contentRef, hasContent]);

  if (!hasMoreContentBelow) return null;

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      aria-label="Scroll down to see more text"
      onClick={() =>
        window.scrollBy({
          top: window.innerHeight * 0.75,
          behavior: "smooth",
        })
      }
      className="fixed bottom-6 right-6 z-30 size-11 rounded-xl border-sky-200 bg-white/95 text-sky-800 shadow-lg backdrop-blur hover:bg-sky-50"
    >
      <ArrowDown className="size-5" />
    </Button>
  );
}
