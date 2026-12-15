import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import Dateline from "@/components/shared/Dateline";
import Wordmark from "@/components/shared/Wordmark";

const currentYear = new Date().getFullYear();

interface AuthShellProps {
  title: string;
  description: string;
  children: ReactNode;
  footer: ReactNode;
}

/** Form on the left, a typeset Folio page on the sky panel to the right. */
export default function AuthShell({
  title,
  description,
  children,
  footer,
}: AuthShellProps) {
  return (
    <main className="flex min-h-svh w-full bg-background">
      <section className="flex w-full flex-col px-6 py-6 sm:px-10 lg:w-1/2 lg:px-16">
        <Link to="/" aria-label="Folio home" className="w-fit">
          <Wordmark />
        </Link>

        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
          <h1 className="font-serif text-[32px] leading-tight">{title}</h1>
          <p className="mt-2 text-[15px] leading-6 text-secondary-foreground">
            {description}
          </p>

          <div className="mt-8">{children}</div>

          <p className="mt-6 text-sm text-secondary-foreground">{footer}</p>
        </div>

        <p className="text-xs text-muted-foreground">
          © {currentYear} Folio
        </p>
      </section>

      <aside
        aria-hidden="true"
        className="relative hidden overflow-hidden bg-panel lg:flex lg:w-1/2 lg:flex-col lg:justify-center lg:px-16 xl:px-24"
      >
        <article className="mx-auto w-full max-w-md rounded-2xl bg-card px-10 pt-10 pb-16 shadow-[0_24px_48px_-24px_rgba(7,89,133,0.35)]">
          <Dateline parts={["14 Nov 2026", "6 min read"]} />
          <h2 className="mt-4 font-serif text-[34px] leading-[1.08]">
            The quiet hour before the city wakes
          </h2>
          <div className="mt-5 flex items-center gap-2.5">
            <span className="flex size-7 items-center justify-center rounded-full bg-accent text-xs font-medium text-accent-foreground">
              M
            </span>
            <span className="text-[13px] font-medium">Maya Okafor</span>
          </div>
          <div className="mt-6 space-y-4 border-t border-border pt-6 font-serif text-[16px] leading-[1.7] text-foreground/85">
            <p>
              Most of what I write starts on the 5:40 tram. The carriage is
              half empty, the windows still hold the night, and nobody expects
              anything of me yet.
            </p>
            <p className="border-l-2 border-link pl-4 text-foreground">
              A draft only has to be honest. It can be clear later.
            </p>
            <p className="text-foreground/50">
              By the time the river comes into view, the first paragraph is
            </p>
          </div>
        </article>

        <p className="mx-auto mt-10 w-full max-w-md text-[15px] leading-6 text-accent-foreground">
          Every story gets a clean reading page, related stories, and an
          assistant that answers questions from the text itself.
        </p>
      </aside>
    </main>
  );
}
