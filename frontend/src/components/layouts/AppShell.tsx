import type { CSSProperties, ReactNode } from "react";

import AppSidebar from "@/components/layouts/AppSidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

/** The sidebar and the page beside it. Every signed-in or reading page sits in one. */
export default function AppShell({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider
      style={{ "--sidebar-width": "16rem" } as CSSProperties}
    >
      <AppSidebar />
      <SidebarInset className="min-w-0 bg-background">{children}</SidebarInset>
    </SidebarProvider>
  );
}
