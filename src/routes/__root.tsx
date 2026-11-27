import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { type ReactNode } from "react";

import appCss from "../styles.css?url";
import { AuthProvider } from "@/hooks/use-auth";
import { ThemeProvider, themeInitScript } from "@/hooks/use-theme";
import { DesignProvider } from "@/hooks/use-design";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SITE } from "@/lib/site";

function Backdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
      <div className="absolute inset-0 aurora opacity-45" />
      <div className="absolute inset-0 grid-lines opacity-[0.18] [mask-image:radial-gradient(ellipse_at_50%_0%,black,transparent_70%)]" />
      <div className="absolute -left-32 top-1/3 size-[420px] rounded-full bg-aurora-1/10 blur-[120px]" />
      <div className="absolute -right-32 bottom-0 size-[380px] rounded-full bg-aurora-3/10 blur-[120px]" />
    </div>
  );
}

function NotFoundComponent() {
  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-background px-6 text-center">
      <Backdrop />
      <div className="relative">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary">
          A dead end, beautifully lit
        </p>
        <h1 className="mt-4 font-display text-[clamp(5rem,18vw,12rem)] font-semibold leading-none tracking-[-0.06em] text-gradient">
          404
        </h1>
        <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight">
          This page slipped out of the vault.
        </h2>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
          The link is broken, the note was misplaced, or it simply never existed. Your saved things
          are still safe.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-2">
          <Link
            to="/dashboard"
            className="inline-flex h-11 items-center justify-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-ember transition-transform hover:-translate-y-0.5"
          >
            Back to the vault
          </Link>
          <Link
            to="/"
            className="inline-flex h-11 items-center justify-center rounded-full border border-border bg-card/60 px-6 text-sm font-medium text-foreground transition-colors hover:border-primary/40"
          >
            Visit the homepage
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-background px-6 text-center">
      <Backdrop />
      <div className="relative max-w-md">
        <span className="grid size-14 place-items-center rounded-2xl border border-destructive/25 bg-destructive/10 text-destructive mx-auto">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            className="size-6"
          >
            <path d="M12 8v5M12 16.5v.01" />
            <path d="M10.3 3.8 2.6 17a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 3.8a2 2 0 0 0-3.4 0Z" />
          </svg>
        </span>
        <h1 className="mt-6 font-display text-3xl font-semibold tracking-tight">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          A wiring hiccup on our end. Try again — if it persists, refresh the page and your vault
          will be waiting.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex h-11 items-center justify-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-ember transition-transform hover:-translate-y-0.5"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex h-11 items-center justify-center rounded-full border border-border bg-card/60 px-6 text-sm font-medium text-foreground transition-colors hover:border-primary/40"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: SITE.title },
      { name: "description", content: SITE.description },
      { name: "theme-color", content: "#17110e" },
      { property: "og:site_name", content: SITE.name },
      { property: "og:title", content: SITE.title },
      { property: "og:description", content: SITE.tagline },
      { property: "og:type", content: "website" },
      { property: "og:image", content: SITE.image },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: SITE.imageAlt },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: SITE.title },
      { name: "twitter:description", content: SITE.tagline },
      { name: "twitter:image", content: SITE.image },
      { name: "twitter:image:alt", content: SITE.imageAlt },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "icon", href: "/favicon.ico", sizes: "32x32" },
      { rel: "icon", href: "/favicon-64.png", type: "image/png", sizes: "64x64" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png", sizes: "180x180" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
    ],
    scripts: [{ children: themeInitScript }],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <ThemeProvider>
        <DesignProvider>
          <AuthProvider>
            <TooltipProvider delayDuration={200}>
              <Outlet />
              <Toaster position="top-center" />
            </TooltipProvider>
          </AuthProvider>
        </DesignProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
