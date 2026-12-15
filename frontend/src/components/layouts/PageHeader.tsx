import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import Wordmark from "@/components/shared/Wordmark";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  children?: ReactNode;
  className?: string;
  showBrand?: boolean;
}

/** Sticky top bar with the menu button. Hidden on desktop unless a page adds its own actions. */
export default function PageHeader({
  children,
  className,
  showBrand = true,
}: PageHeaderProps) {
  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-background px-4 md:hidden",
        className,
      )}
    >
      <SidebarTrigger className="size-9 text-secondary-foreground hover:bg-muted md:hidden" />
      {showBrand && (
        <Link to="/" className="md:hidden" aria-label="Folio home">
          <Wordmark className="text-xl" />
        </Link>
      )}
      {children}
    </header>
  );
}
