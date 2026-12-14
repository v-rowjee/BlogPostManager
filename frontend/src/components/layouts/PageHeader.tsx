import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { cn } from "cn";

import { SidebarTrigger } from "@/components/ui/sidebar";

interface PageHeaderProps {
  children?: ReactNode;
  className?: string;
  showBrand?: boolean;
}

/** Sticky top bar with the menu button. Hidden once the sidebar is visible. */
export default function PageHeader({
  children,
  className,
  showBrand = true,
}: PageHeaderProps) {
  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex min-h-14 items-center gap-2 border-b border-sky-100 bg-white/90 px-4 py-2 backdrop-blur md:hidden",
        className,
      )}
    >
      <SidebarTrigger className="size-9 text-slate-600 hover:bg-sky-100 md:hidden" />
      {showBrand && (
        <Link
          to="/"
          className="text-xl font-bold tracking-tight text-slate-900 md:hidden"
        >
          folio<span className="text-sky-600">.</span>
        </Link>
      )}
      {children}
    </header>
  );
}
