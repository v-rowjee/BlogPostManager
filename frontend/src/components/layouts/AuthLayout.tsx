import type { ReactNode } from "react";
import { BookOpenText, PenLine, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";

interface AuthLayoutProps {
  children: ReactNode;
  eyebrow: string;
  title: string;
  description: string;
  footerPrompt: string;
  footerLinkLabel: string;
  footerLinkTo: string;
}

export function AuthLayout({
  children,
  eyebrow,
  title,
  description,
  footerPrompt,
  footerLinkLabel,
  footerLinkTo,
}: AuthLayoutProps) {
  return (
    <main className="relative flex min-h-svh flex-1 overflow-hidden bg-[#f7f6f2] text-[#1d1a24]">
      <section className="relative hidden w-[46%] overflow-hidden bg-[#241d37] px-12 py-10 text-[#f9f7ff] lg:flex lg:flex-col">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_18%,rgba(203,164,255,0.24),transparent_25%),radial-gradient(circle_at_86%_80%,rgba(99,230,190,0.16),transparent_23%)]" />
        <div className="relative flex items-center gap-2.5 text-sm font-semibold tracking-[-0.02em]">
          <span className="grid size-8 place-items-center rounded-lg bg-[#c8ff8d] text-[#241d37]">
            <PenLine className="size-4" strokeWidth={2.5} />
          </span>
          Fintrellis
        </div>

        <div className="relative my-auto max-w-md pb-12 pt-20">
          <p className="mb-5 font-mono text-[11px] font-medium tracking-[0.18em] text-[#c8ff8d]">
            A CALMER PLACE TO PUBLISH
          </p>
          <h2 className="max-w-sm text-4xl font-medium leading-[1.06] tracking-[-0.055em] text-white xl:text-5xl">
            Keep a record of the ideas worth returning to.
          </h2>
          <p className="mt-6 max-w-sm text-base leading-7 text-[#d4cde2]">
            Write, edit, and share without the noise of a crowded feed.
          </p>

          <div className="mt-12 max-w-sm rounded-2xl border border-white/10 bg-white/[0.07] p-5 shadow-2xl shadow-black/10 backdrop-blur-sm">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-mono text-[11px] tracking-[0.14em] text-[#d4cde2]">DRAFT 07</span>
              <Sparkles className="size-4 text-[#c8ff8d]" />
            </div>
            <div className="space-y-2.5">
              <div className="h-2 w-4/5 rounded-full bg-white/85" />
              <div className="h-2 w-full rounded-full bg-white/20" />
              <div className="h-2 w-2/3 rounded-full bg-white/20" />
            </div>
            <div className="mt-6 flex items-center gap-2 text-xs text-[#d4cde2]">
              <BookOpenText className="size-3.5" />
              Saved to your reading garden
            </div>
          </div>
        </div>

        <p className="relative font-mono text-[11px] tracking-[0.08em] text-[#a9a0bb]">
          YOUR THOUGHTS, IN FULL
        </p>
      </section>

      <section className="flex w-full items-center justify-center px-5 py-10 sm:px-8 lg:w-[54%] lg:px-12">
        <div className="w-full max-w-[25rem]">
          <Link
            to="/"
            className="mb-14 inline-flex items-center gap-2 text-sm font-semibold tracking-[-0.02em] text-[#312a3f] lg:hidden"
          >
            <span className="grid size-8 place-items-center rounded-lg bg-[#2b233d] text-[#c8ff8d]">
              <PenLine className="size-4" strokeWidth={2.5} />
            </span>
            Fintrellis
          </Link>

          <p className="font-mono text-[11px] font-medium tracking-[0.15em] text-[#7b7189]">{eyebrow}</p>
          <h1 className="mt-3 text-4xl font-semibold leading-tight tracking-[-0.055em] text-[#211a2c] sm:text-[2.65rem]">
            {title}
          </h1>
          <p className="mt-3 text-[15px] leading-6 text-[#72697e]">{description}</p>

          <div className="mt-8">{children}</div>

          <p className="mt-7 text-center text-sm text-[#72697e]">
            {footerPrompt}{" "}
            <Link
              to={footerLinkTo}
              className="font-semibold text-[#4f3178] underline decoration-[#b5a2ca] underline-offset-4 transition-colors hover:text-[#2d174c]"
            >
              {footerLinkLabel}
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
