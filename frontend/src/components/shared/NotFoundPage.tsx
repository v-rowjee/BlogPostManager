import { ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

import AppShell from "@/components/layouts/AppShell";
import PageHeader from "@/components/layouts/PageHeader";
import { Button } from "@/components/ui/button";

interface NotFoundPageProps {
  embedded?: boolean;
}

export default function NotFoundPage({ embedded = false }: NotFoundPageProps) {
  const navigate = useNavigate();

  const content = (
    <section aria-labelledby="not-found-title" className="w-full max-w-lg">
      <p className="font-mono text-xs text-muted-foreground">Error 404</p>
      <h1
        id="not-found-title"
        className="mt-4 font-serif text-[40px] leading-[1.08] sm:text-5xl"
      >
        Page not found
      </h1>
      <p className="mt-4 max-w-md text-[15px] leading-6 text-secondary-foreground">
        This page or story does not exist. The link may be out of date, or the
        story may have been deleted.
      </p>

      <Button className="mt-8 h-10 px-4" onClick={() => navigate("/")}>
        Explore stories
        <ArrowRight className="size-4" aria-hidden="true" />
      </Button>
    </section>
  );

  if (embedded) return content;

  return (
    <AppShell>
      <PageHeader />
      <main className="flex flex-1 items-center px-5 py-16 sm:px-8 lg:px-12">
        <div className="mx-auto w-full max-w-3xl">{content}</div>
      </main>
    </AppShell>
  );
}
