import { ArrowRight, BookOpen } from "lucide-react";
import { useNavigate } from "react-router-dom";

import AppSidebar from "@/components/layouts/AppSidebar";
import { Button } from "@/components/ui/button";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";

interface NotFoundPageProps {
  embedded?: boolean;
}

export default function NotFoundPage({ embedded = false }: NotFoundPageProps) {
  const navigate = useNavigate();

  const content = (
    <section
      aria-labelledby="not-found-title"
      className="w-full max-w-xl rounded-3xl border border-sky-100 bg-white/80 px-6 py-12 text-center shadow-sm sm:px-12 sm:py-16"
    >
      <div className="mx-auto mb-6 flex size-14 items-center justify-center rounded-2xl bg-sky-100 text-sky-800">
        <BookOpen className="size-7" aria-hidden="true" />
      </div>

      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-sky-700">
        Oops!
      </p>
      <h1
        id="not-found-title"
        className="mt-4 text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl"
      >
        Page not found.
      </h1>
      <p className="mx-auto mt-4 max-w-md text-sm leading-6 text-slate-500 sm:text-base">
        We couldn&apos;t find the page or story you&apos;re looking for. The
        link may be out of date, or the address might have a typo. Let&apos;s
        get you back to the good stuff.
      </p>

      <Button
        className="mt-8 h-11 bg-sky-800 px-5 text-white hover:bg-sky-900"
        onClick={() => navigate("/")}
      >
        Explore stories
        <ArrowRight className="size-4" aria-hidden="true" />
      </Button>
    </section>
  );

  if (embedded) return content;

  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "17rem",
          "--sidebar-width-icon": "4.5rem",
        } as React.CSSProperties
      }
    >
      <AppSidebar />

      <SidebarInset className="min-w-0 bg-[#edf5fa]">
        <header className="sticky top-0 z-20 flex h-14 items-center border-b border-sky-100 bg-[#edf5fa]/90 px-4 backdrop-blur-xl sm:px-6 md:bg-transparent md:backdrop-blur-none">
          <SidebarTrigger className="mr-3 text-slate-600 hover:bg-sky-100 md:hidden" />
        </header>

        <main className="flex min-h-[calc(100svh-3.5rem)] items-center justify-center px-5 py-12">
          {content}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
