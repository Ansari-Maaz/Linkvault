import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Logo } from "@/components/brand/Logo";

export const LEGAL_CONTACT_EMAIL = "linkvault.support@gmail.com";
const LAST_UPDATED = "November 30, 2026";

export function LegalPage({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <main className="relative min-h-dvh overflow-x-hidden bg-background text-foreground">
      <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute inset-0 aurora opacity-35" />
        <div className="absolute inset-0 grid-lines opacity-[0.12] [mask-image:radial-gradient(ellipse_at_50%_0%,black,transparent_70%)]" />
      </div>

      <header className="relative mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-5 sm:px-7">
        <Link to="/" aria-label="LinkVault home">
          <Logo />
        </Link>
        <Link
          to="/auth"
          className="rounded-full border border-border/70 bg-card/60 px-4 py-2 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
        >
          Sign in
        </Link>
      </header>

      <article className="relative mx-auto w-full max-w-3xl px-5 pb-16 pt-6 sm:px-7 sm:pt-10">
        <div className="glass-strong rounded-3xl border border-border/70 p-6 shadow-card sm:p-9">
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-primary">
            LinkVault · Legal
          </p>
          <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight sm:text-5xl">
            {title}
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-muted-foreground">{description}</p>
          <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            Last updated {LAST_UPDATED}
          </p>
        </div>

        <div className="mt-8 space-y-7">{children}</div>

        <footer className="mt-10 flex flex-col gap-4 border-t border-border/60 pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>
            Questions or privacy requests?{" "}
            <a
              href={`mailto:${LEGAL_CONTACT_EMAIL}`}
              className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-primary"
            >
              {LEGAL_CONTACT_EMAIL}
            </a>
          </p>
          <nav aria-label="Legal pages" className="flex items-center gap-4">
            <Link to="/privacy" className="transition-colors hover:text-foreground">
              Privacy
            </Link>
            <Link to="/terms" className="transition-colors hover:text-foreground">
              Terms
            </Link>
            <Link to="/" className="transition-colors hover:text-foreground">
              Home
            </Link>
          </nav>
        </footer>
      </article>
    </main>
  );
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-border/60 bg-card/35 p-5 sm:p-6">
      <h2 className="font-display text-xl font-semibold tracking-tight">{title}</h2>
      <div className="mt-3 space-y-3 text-sm leading-7 text-muted-foreground">{children}</div>
    </section>
  );
}
