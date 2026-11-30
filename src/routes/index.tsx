import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AnimatePresence,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Check,
  ChevronDown,
  Command,
  Copy,
  Folder,
  GripVertical,
  Hash,
  Layers,
  Link2,
  Lock,
  Menu,
  MousePointer2,
  Pin,
  Play,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  X,
  Zap,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/hooks/use-theme";
import { SITE } from "@/lib/site";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: SITE.title },
      { name: "description", content: SITE.description },
      { property: "og:site_name", content: SITE.name },
      { property: "og:title", content: SITE.title },
      { property: "og:description", content: SITE.tagline },
      { property: "og:type", content: "website" },
      { property: "og:image", content: SITE.image },
      { property: "og:image:alt", content: SITE.imageAlt },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: SITE.title },
      { name: "twitter:description", content: SITE.tagline },
      { name: "twitter:image", content: SITE.image },
    ],
  }),
  component: Landing,
});

/* --------------------------------------------------------------------------
 * Motion language
 * -------------------------------------------------------------------------- */

const EASE = [0.22, 1, 0.36, 1] as const;
const SPRING = { type: "spring" as const, stiffness: 320, damping: 26 };

const fadeUp = {
  hidden: { opacity: 0, y: 26, filter: "blur(6px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)" },
};

function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : "hidden"}
      whileInView="show"
      viewport={{ once: true, margin: "-90px" }}
      variants={fadeUp}
      transition={{ duration: 0.8, delay: reduce ? 0 : delay, ease: EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function Magnetic({
  children,
  className,
  strength = 0.24,
}: {
  children: ReactNode;
  className?: string;
  strength?: number;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 18, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 220, damping: 18, mass: 0.4 });

  return (
    <motion.div
      ref={ref}
      className={className}
      style={reduce ? undefined : { x: sx, y: sy }}
      onPointerMove={(e) => {
        if (reduce || !ref.current) return;
        const rect = ref.current.getBoundingClientRect();
        x.set((e.clientX - (rect.left + rect.width / 2)) * strength);
        y.set((e.clientY - (rect.top + rect.height / 2)) * strength);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.div>
  );
}

/** Word-by-word curtain reveal for the headline. */
function Words({ text, delay = 0 }: { text: string; delay?: number }) {
  const reduce = useReducedMotion();
  const words = text.split(" ");
  if (reduce) return <>{text}</>;
  return (
    <>
      {words.map((word, i) => (
        <span key={word + i} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
          <motion.span
            className="inline-block"
            initial={{ y: "115%", rotate: 4 }}
            animate={{ y: "0%", rotate: 0 }}
            transition={{ duration: 0.9, delay: delay + i * 0.055, ease: EASE }}
          >
            {word}
            {i < words.length - 1 ? "\u00A0" : ""}
          </motion.span>
        </span>
      ))}
    </>
  );
}

function Counter({
  to,
  suffix = "",
  prefix = "",
}: {
  to: number;
  suffix?: string;
  prefix?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const reduce = useReducedMotion();
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!inView) return;
    if (reduce) {
      setValue(to);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const duration = 1500;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setValue(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, to, reduce]);

  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {value.toLocaleString()}
      {suffix}
    </span>
  );
}

function ManifestoWord({
  progress,
  start,
  accent,
  children,
}: {
  progress: MotionValue<number>;
  start: number;
  accent?: boolean;
  children: ReactNode;
}) {
  const reduce = useReducedMotion();
  const opacity = useTransform(progress, [start, Math.min(1, start + 0.16)], [0.16, 1]);
  const y = useTransform(progress, [start, Math.min(1, start + 0.16)], [10, 0]);
  return (
    <motion.span
      style={reduce ? undefined : { opacity, y }}
      className={cn("mr-[0.26em] inline-block", accent && "text-gradient-violet")}
    >
      {children}
    </motion.span>
  );
}

function Manifesto() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.92", "end 0.5"] });
  const words =
    "You save things because you mean to come back. LinkVault keeps that promise — quietly, beautifully, always yours.".split(
      " ",
    );
  const line = useTransform(scrollYProgress, [0, 1], [0.04, 1]);

  return (
    <section ref={ref} className="relative overflow-hidden py-24 sm:py-32">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-1/2 size-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/8 blur-[150px]" />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-border to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-border to-transparent" />
      </div>
      <div className="relative mx-auto max-w-5xl px-5">
        <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-primary">
          <span className="size-1.5 rounded-full bg-primary shadow-[0_0_12px_var(--primary)]" />
          The quiet promise
        </div>
        <p className="mt-8 font-display text-[clamp(1.85rem,4.5vw,3.6rem)] font-medium leading-[1.1] tracking-[-0.045em]">
          {words.map((word, i) => (
            <ManifestoWord
              key={word + i}
              progress={scrollYProgress}
              start={(i / words.length) * 0.86}
              accent={i >= words.length - 2}
            >
              {word}
            </ManifestoWord>
          ))}
        </p>
        <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
          <div className="h-px flex-1 overflow-hidden bg-border/70">
            <motion.div
              style={reduce ? undefined : { scaleX: line }}
              className="h-px origin-left bg-gradient-to-r from-primary via-aurora-3 to-transparent"
            />
          </div>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            A quieter corner of the internet
          </p>
        </div>
      </div>
    </section>
  );
}

function ThemeToggleLocal() {
  const { setMode } = useTheme();
  return (
    <button
      type="button"
      aria-label="Toggle light or dark theme"
      onClick={() =>
        setMode(document.documentElement.classList.contains("dark") ? "light" : "dark")
      }
      className="group relative grid size-9 place-items-center rounded-full border border-border/60 bg-card/40 text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
    >
      <svg
        viewBox="0 0 24 24"
        className="size-4 dark:hidden"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
      <svg
        viewBox="0 0 24 24"
        className="hidden size-4 dark:block"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a6.6 6.6 0 0 0 9.8 9.8Z" />
      </svg>
    </button>
  );
}

function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 130, damping: 26, restDelta: 0.001 });
  return (
    <motion.div
      aria-hidden
      style={{ scaleX }}
      className="fixed inset-x-0 top-0 z-[80] h-[2px] origin-left bg-gradient-to-r from-aurora-4 via-aurora-1 to-aurora-3"
    />
  );
}

function Spotlight() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const on = (e: PointerEvent) => {
      const el = ref.current;
      if (!el) return;
      el.style.setProperty("--mx", e.clientX + "px");
      el.style.setProperty("--my", e.clientY + "px");
    };
    window.addEventListener("pointermove", on, { passive: true });
    return () => window.removeEventListener("pointermove", on);
  }, []);
  return (
    <div
      ref={ref}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0 hidden opacity-80 md:block"
      style={{
        background:
          "radial-gradient(560px circle at var(--mx, 50%) var(--my, 18%), color-mix(in oklch, var(--primary) 12%, transparent), transparent 72%)",
      }}
    />
  );
}

function SectionHead({
  eyebrow,
  title,
  body,
  align = "center",
}: {
  eyebrow: string;
  title: ReactNode;
  body?: string;
  align?: "center" | "left";
}) {
  return (
    <Reveal className={cn("max-w-2xl", align === "center" ? "mx-auto text-center" : "text-left")}>
      <span className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/50 px-3 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-primary backdrop-blur">
        <span className="size-1.5 rounded-full bg-primary shadow-[0_0_12px_var(--primary)]" />
        {eyebrow}
      </span>
      <h2 className="mt-5 font-display text-[clamp(2.1rem,4.4vw,3.6rem)] font-semibold leading-[1.02] tracking-[-0.04em] text-balance">
        {title}
      </h2>
      {body && (
        <p className="mx-auto mt-4 max-w-xl text-[0.95rem] leading-7 text-muted-foreground">
          {body}
        </p>
      )}
    </Reveal>
  );
}

/* --------------------------------------------------------------------------
 * Data
 * -------------------------------------------------------------------------- */

const navLinks = [
  ["#features", "Features"],
  ["#how", "How it works"],
  ["#love", "Loved by"],
];

const marqueeWords = [
  "Articles",
  "Repos",
  "Videos",
  "Docs",
  "Tweets",
  "Recipes",
  "Papers",
  "Podcasts",
  "Tools",
  "Courses",
  "Snippets",
  "Threads",
];

const features = [
  {
    icon: Lock,
    title: "Private by default",
    text: "Every vault is personal. No feeds, no sharing, no audience.",
  },
  {
    icon: Zap,
    title: "Instant capture",
    text: "Paste a link once. Titles, icons and previews fill themselves in.",
  },
  {
    icon: Copy,
    title: "Duplicate radar",
    text: "Spots the same link even after www. or a trail of tracking junk.",
  },
  {
    icon: GripVertical,
    title: "Your order sticks",
    text: "Drag anything anywhere. It stays exactly where you left it.",
  },
  {
    icon: Command,
    title: "Search everything",
    text: "Hit Command-K and land on any link, note or tag in seconds.",
  },
  {
    icon: Hash,
    title: "Tags that tidy",
    text: "Folders, tags and favorites that keep the whole archive calm.",
  },
];

const previewRows = [
  {
    title: "Refactoring UI",
    domain: "refactoringui.com",
    tag: "design",
    mark: "R",
    tone: "from-aurora-1/60 via-aurora-4/20 to-transparent",
  },
  {
    title: "The Rust Book",
    domain: "doc.rust-lang.org",
    tag: "dev",
    mark: "R",
    tone: "from-aurora-2/60 via-aurora-3/20 to-transparent",
  },
  {
    title: "Figma Config",
    domain: "figma.com",
    tag: "talks",
    mark: "F",
    tone: "from-aurora-4/60 via-aurora-1/20 to-transparent",
  },
  {
    title: "Linear Method",
    domain: "linear.app",
    tag: "product",
    mark: "L",
    tone: "from-aurora-3/60 via-aurora-2/20 to-transparent",
  },
];

const testimonials = [
  {
    quote:
      "I used to keep forty tabs open for later. Now everything lives in one place and I actually find it.",
    name: "Amara M.",
    role: "Product designer",
    initials: "AM",
    tone: "from-aurora-1 to-aurora-4",
  },
  {
    quote:
      "The command palette ruined every other bookmarking app for me. It is just faster than my own memory.",
    name: "Jonas R.",
    role: "Staff engineer",
    initials: "JR",
    tone: "from-aurora-2 to-aurora-3",
  },
  {
    quote:
      "It feels less like a tool and more like a quiet room for the good parts of the internet.",
    name: "Priya N.",
    role: "Writer & researcher",
    initials: "PN",
    tone: "from-aurora-4 to-aurora-1",
  },
];

const footerColumns = [
  {
    title: "Product",
    links: [
      ["Features", "#features"],
      ["How it works", "#how"],
      ["Sign in", "/auth"],
      ["Start free", "/auth"],
    ],
  },
  {
    title: "Explore",
    links: [
      ["Loved by", "#love"],
      ["Changelog", "#features"],
      ["Roadmap", "#how"],
    ],
  },
];

/* --------------------------------------------------------------------------
 * Hero product preview
 * -------------------------------------------------------------------------- */

function HeroPreview() {
  const reduce = useReducedMotion();
  const tiltRef = useRef<HTMLDivElement>(null);
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 120, damping: 18 });
  const sry = useSpring(ry, { stiffness: 120, damping: 18 });

  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (reduce || !tiltRef.current) return;
    const rect = tiltRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    ry.set(px * 10);
    rx.set(-py * 7);
  };

  return (
    <div className="relative mx-auto mt-16 w-full max-w-6xl sm:mt-20 [perspective:1800px]">
      <div
        aria-hidden
        className="absolute inset-x-10 top-10 bottom-6 rounded-[40px] bg-primary/25 blur-[90px]"
      />
      <div
        aria-hidden
        className="absolute inset-x-24 top-24 bottom-10 rounded-[40px] bg-aurora-3/20 blur-[80px]"
      />

      <motion.div
        ref={tiltRef}
        onPointerMove={onMove}
        onPointerLeave={() => {
          rx.set(0);
          ry.set(0);
        }}
        style={{
          rotateX: reduce ? 0 : srx,
          rotateY: reduce ? 0 : sry,
          transformStyle: "preserve-3d",
        }}
        className="relative"
      >
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 70, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 1.1, delay: 0.35, ease: EASE }}
          className="relative overflow-hidden rounded-[26px] border border-border/80 bg-card/80 shadow-lift backdrop-blur-2xl"
        >
          {/* top chrome */}
          <div className="flex items-center gap-3 border-b border-border/70 bg-background/50 px-4 py-3">
            <div className="flex gap-1.5" aria-hidden>
              <span className="size-2.5 rounded-full bg-destructive/70" />
              <span className="size-2.5 rounded-full bg-gold/80" />
              <span className="size-2.5 rounded-full bg-success/80" />
            </div>
            <div className="mx-auto flex h-8 w-full max-w-sm items-center justify-center gap-2 rounded-lg border border-border/60 bg-background/60 px-3 font-mono text-[10px] text-muted-foreground">
              <Lock className="size-3 text-success" />
              linkvault.app/vault
            </div>
            <div className="flex items-center gap-2">
              <kbd className="hidden rounded-md border border-border/70 bg-muted/70 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:block">
                CMD K
              </kbd>
              <span
                className="size-6 rounded-full bg-gradient-to-br from-aurora-1 to-aurora-3"
                aria-hidden
              />
            </div>
          </div>

          {/* body */}
          <div className="grid min-h-[390px] grid-cols-1 sm:grid-cols-[200px_1fr]">
            <aside
              aria-hidden
              className="hidden border-r border-border/60 bg-background/30 p-3 sm:block"
            >
              <div className="flex items-center gap-2 px-2 py-2 text-xs font-semibold">
                <span className="grid size-6 place-items-center rounded-lg bg-gradient-to-br from-aurora-1 to-aurora-3 font-display text-[10px] text-primary-foreground">
                  L
                </span>
                My vault
              </div>
              <div className="mt-2 space-y-0.5 text-[11px]">
                <div className="flex items-center gap-2 rounded-lg bg-primary/12 px-2 py-2 font-medium text-primary">
                  <Layers className="size-3.5" /> All items{" "}
                  <span className="ml-auto font-mono text-[10px]">128</span>
                </div>
                <div className="flex items-center gap-2 px-2 py-2 text-muted-foreground">
                  <Star className="size-3.5" /> Favorites{" "}
                  <span className="ml-auto font-mono text-[10px]">18</span>
                </div>
                <div className="flex items-center gap-2 px-2 py-2 text-muted-foreground">
                  <Pin className="size-3.5" /> Pinned{" "}
                  <span className="ml-auto font-mono text-[10px]">7</span>
                </div>
                <div className="flex items-center gap-2 px-2 py-2 text-muted-foreground">
                  <Folder className="size-3.5" /> Folders{" "}
                  <span className="ml-auto font-mono text-[10px]">9</span>
                </div>
              </div>
              <p className="mt-5 px-2 pb-1 font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground">
                Collections
              </p>
              <div className="space-y-0.5 text-[11px] text-muted-foreground">
                {["Design systems", "Reading list", "Dev tools"].map((f) => (
                  <div key={f} className="flex items-center gap-2 px-2 py-1.5">
                    <span className="size-1.5 rounded-full bg-aurora-1/70" />
                    <span className="truncate">{f}</span>
                  </div>
                ))}
              </div>
              <div className="mt-6 rounded-xl border border-border/60 bg-muted/40 p-2.5">
                <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
                  This week
                </p>
                <p className="mt-1 font-display text-lg font-semibold leading-none">
                  12{" "}
                  <span className="font-sans text-[10px] font-normal text-muted-foreground">
                    saved
                  </span>
                </p>
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-border">
                  <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-aurora-1 to-aurora-3" />
                </div>
              </div>
            </aside>

            <div className="min-w-0 p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground">
                    Thursday · 14:32
                  </p>
                  <h3 className="mt-0.5 font-display text-lg font-semibold tracking-tight">
                    Good afternoon
                  </h3>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card/70 px-2.5 py-1 font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
                  <span className="size-1.5 animate-pulse-soft rounded-full bg-success" /> Synced
                </span>
              </div>

              <div className="mt-4 flex h-9 items-center gap-2 rounded-xl border border-border/70 bg-background/50 px-3 text-[11px] text-muted-foreground">
                <Search className="size-3.5" />
                <span>Search your vault</span>
                <kbd className="ml-auto rounded border border-border/60 px-1.5 py-0.5 font-mono text-[9px]">
                  CMD K
                </kbd>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {previewRows.map((row) => (
                  <div
                    key={row.title}
                    className="group/card overflow-hidden rounded-xl border border-border/60 bg-card/80"
                  >
                    <div
                      className={cn(
                        "relative aspect-[16/10] overflow-hidden bg-gradient-to-br",
                        row.tone,
                      )}
                    >
                      <div className="absolute inset-0 dot-grid opacity-30" />
                      <span className="absolute left-2 top-2 grid size-5 place-items-center rounded-md bg-background/80 font-display text-[9px] font-bold backdrop-blur">
                        {row.mark}
                      </span>
                      <span className="absolute right-1.5 top-1.5 text-favorite">
                        <Star className="size-3" />
                      </span>
                      <span className="absolute inset-x-2 bottom-2 truncate font-mono text-[8px] uppercase tracking-wider text-foreground/70">
                        {row.domain}
                      </span>
                    </div>
                    <div className="p-2">
                      <p className="truncate text-[10px] font-semibold">{row.title}</p>
                      <p className="mt-0.5 truncate font-mono text-[8px] text-muted-foreground">
                        #{row.tag}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-3 space-y-1.5">
                {[
                  ["The shape of a great product", "linear.app", "product", "L"],
                  ["A better way to take notes", "readwise.io", "reading", "A"],
                ].map(([title, domain, tag, mark], i) => (
                  <div
                    key={title}
                    className="flex items-center gap-2.5 rounded-lg border border-border/50 bg-background/40 p-2"
                  >
                    <span className="grid size-6 shrink-0 place-items-center rounded-md bg-primary/15 font-display text-[9px] font-bold text-primary">
                      {mark}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[10px] font-medium">{title}</span>
                      <span className="block truncate font-mono text-[8px] text-muted-foreground">
                        {domain}
                      </span>
                    </span>
                    <span className="hidden rounded-full bg-muted px-1.5 py-0.5 font-mono text-[8px] text-muted-foreground sm:block">
                      #{tag}
                    </span>
                    <span
                      className={cn(
                        "size-1.5 rounded-full",
                        i === 0 ? "bg-success" : "bg-aurora-1",
                      )}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-card/90 to-transparent"
          />
        </motion.div>

        {/* floating chips */}
        <motion.div
          aria-hidden
          initial={reduce ? false : { opacity: 0, scale: 0.8, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ delay: 0.9, duration: 0.5, ease: EASE }}
          className="glass absolute -left-3 top-24 hidden items-center gap-2 rounded-2xl border border-border/70 px-3 py-2.5 shadow-lift lg:flex"
        >
          <span className="grid size-7 place-items-center rounded-lg bg-primary/15 text-primary">
            <Sparkles className="size-3.5" />
          </span>
          <span>
            <span className="block font-mono text-[8px] uppercase tracking-[0.16em] text-muted-foreground">
              Auto preview
            </span>
            <span className="block text-[10px] font-medium">Title filled in</span>
          </span>
        </motion.div>

        <motion.div
          aria-hidden
          initial={reduce ? false : { opacity: 0, scale: 0.8, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ delay: 1.1, duration: 0.5, ease: EASE }}
          className="glass absolute -right-4 top-1/3 hidden items-center gap-2 rounded-2xl border border-border/70 px-3 py-2.5 shadow-lift lg:flex"
        >
          <span className="grid size-7 place-items-center rounded-lg bg-aurora-3/15 text-aurora-3">
            <ShieldCheck className="size-3.5" />
          </span>
          <span>
            <span className="block font-mono text-[8px] uppercase tracking-[0.16em] text-muted-foreground">
              Visibility
            </span>
            <span className="block text-[10px] font-medium">Only you</span>
          </span>
        </motion.div>

        <motion.div
          aria-hidden
          initial={reduce ? false : { opacity: 0, scale: 0.8, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ delay: 1.3, duration: 0.5, ease: EASE }}
          className="glass absolute -bottom-5 left-8 hidden items-center gap-2 rounded-2xl border border-border/70 px-3 py-2.5 shadow-lift sm:flex"
        >
          <span className="grid size-7 place-items-center rounded-lg bg-gold/20 text-gold">
            <Zap className="size-3.5" />
          </span>
          <span>
            <span className="block font-mono text-[8px] uppercase tracking-[0.16em] text-muted-foreground">
              Saved in
            </span>
            <span className="block text-[10px] font-medium">0.4 seconds</span>
          </span>
        </motion.div>
      </motion.div>
    </div>
  );
}

/* --------------------------------------------------------------------------
 * Bento feature cards
 * -------------------------------------------------------------------------- */

function Bento({
  className,
  art,
  title,
  text,
  icon: Icon,
}: {
  className?: string;
  art: ReactNode;
  title: string;
  text: string;
  icon: typeof Sparkles;
}) {
  const [pt, setPt] = useState({ x: 50, y: 20 });
  return (
    <motion.div
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setPt({
          x: ((e.clientX - rect.left) / rect.width) * 100,
          y: ((e.clientY - rect.top) / rect.height) * 100,
        });
      }}
      whileHover={{ y: -5 }}
      transition={SPRING}
      className={cn(
        "group panel relative flex flex-col overflow-hidden p-6 panel-hover",
        className,
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{
          background:
            "radial-gradient(340px circle at " +
            pt.x +
            "% " +
            pt.y +
            "%, color-mix(in oklch, var(--primary) 15%, transparent), transparent 66%)",
        }}
      />
      <div className="relative flex items-center gap-2.5">
        <span className="grid size-9 place-items-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
          <Icon className="size-4" strokeWidth={1.75} />
        </span>
        <h3 className="font-display text-lg font-semibold tracking-tight">{title}</h3>
      </div>
      <p className="relative mt-2 max-w-sm text-sm leading-6 text-muted-foreground">{text}</p>
      <div className="relative mt-auto pt-6">{art}</div>
    </motion.div>
  );
}

function AutoPreviewArt() {
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setI((n) => (n + 1) % previewRows.length), 2600);
    return () => clearInterval(t);
  }, [reduce]);
  const row = previewRows[i];

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border/70 bg-background/50 p-3">
      <div className="flex items-center gap-2 rounded-xl border border-border/60 bg-card/80 p-2.5">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-aurora-1 to-aurora-2 font-display text-xs font-bold text-primary-foreground">
          {row.mark}
        </span>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={row.title}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: EASE }}
            className="min-w-0 flex-1"
          >
            <span className="block truncate text-xs font-semibold">{row.title}</span>
            <span className="block truncate font-mono text-[10px] text-muted-foreground">
              {row.domain}
            </span>
          </motion.span>
        </AnimatePresence>
        <span className="inline-flex items-center gap-1 rounded-full bg-success/12 px-2 py-1 font-mono text-[9px] uppercase tracking-wider text-success">
          <Check className="size-2.5" /> live
        </span>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-1.5">
        {[0, 1, 2].map((n) => (
          <div key={n} className="h-1.5 rounded-full bg-border/70">
            <div
              className={cn(
                "h-full rounded-full bg-primary/50 transition-all duration-700",
                n === i ? "w-full" : n < i ? "w-full opacity-40" : "w-0",
              )}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

const typedPhrases = ["refactoring ui", "the rust book", "figma config", "design systems"];

function useTypewriter(words: string[]) {
  const [index, setIndex] = useState(0);
  const [text, setText] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const word = words[index % words.length];
    const done = text === word;
    const delay = deleting ? 28 : done ? 1400 : 62;
    const timer = setTimeout(() => {
      if (!deleting) {
        if (done) setDeleting(true);
        else setText(word.slice(0, text.length + 1));
      } else if (text.length === 0) {
        setDeleting(false);
        setIndex((n) => (n + 1) % words.length);
      } else {
        setText(text.slice(0, -1));
      }
    }, delay);
    return () => clearTimeout(timer);
  }, [text, deleting, index, words]);

  return text;
}

function CommandArt() {
  const typed = useTypewriter(typedPhrases);
  return (
    <div className="rounded-2xl border border-border/70 bg-background/60 p-2 shadow-inner">
      <div className="flex items-center gap-2 rounded-lg bg-card/70 px-2.5 py-2 font-mono text-[11px]">
        <Search className="size-3.5 text-primary" />
        <span className="min-w-0 flex-1 truncate text-foreground">
          {typed}
          <span className="ml-0.5 inline-block h-3 w-px animate-pulse bg-primary align-middle" />
        </span>
        <kbd className="rounded border border-border/70 px-1 py-0.5 text-[9px] text-muted-foreground">
          ESC
        </kbd>
      </div>
      <div className="mt-1.5 space-y-1">
        {[
          ["All items", "128 results", Layers],
          ["Favorites", "18 results", Star],
          ["#design", "24 results", Hash],
        ].map(([label, meta, Icon]) => {
          const Glyph = Icon as typeof Layers;
          return (
            <div
              key={label as string}
              className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[10px] text-muted-foreground transition-colors hover:bg-accent/60"
            >
              <Glyph className="size-3" />
              <span className="flex-1">{label as string}</span>
              <span className="font-mono text-[9px]">{meta as string}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function OrganizationArt() {
  const [active, setActive] = useState<"folders" | "tags" | "pinned">("folders");

  const tabs = [
    { id: "folders" as const, label: "Folders", icon: Folder },
    { id: "tags" as const, label: "Tags", icon: Hash },
    { id: "pinned" as const, label: "Pinned", icon: Pin },
  ];

  const folders = [
    ["Design systems", "24"],
    ["Reading list", "18"],
    ["Dev tools", "31"],
  ];
  const tags = ["#design", "#dev", "#reading"];
  const pinned = [
    ["Refactoring UI", "R"],
    ["Figma Config", "F"],
    ["The Rust Book", "R"],
  ];

  return (
    <div className="h-36">
      <div className="flex rounded-xl border border-border/60 bg-muted/30 p-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActive(tab.id)}
            className={cn(
              "flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-[9px] font-semibold uppercase tracking-[0.08em] transition-colors",
              active === tab.id
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <tab.icon className="size-3" />
            {tab.label}
          </button>
        ))}
      </div>

      <div className="mt-2 space-y-1.5">
        {active === "folders" &&
          folders.map(([name, count]) => (
            <div
              key={name}
              className="flex items-center gap-2 rounded-lg border border-border/60 bg-card px-2.5 py-2"
            >
              <span className="grid size-6 place-items-center rounded-md bg-primary/10 text-primary">
                <Folder className="size-3" />
              </span>
              <span className="flex-1 text-[10px] font-medium">{name}</span>
              <span className="font-mono text-[9px] text-muted-foreground">{count} links</span>
            </div>
          ))}
        {active === "tags" && (
          <div className="grid grid-cols-3 gap-2 pt-2">
            {tags.map((tag) => (
              <span
                key={tag}
                className="rounded-lg border border-border/70 bg-muted/70 px-2 py-3 text-center text-[10px] font-semibold text-foreground"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
        {active === "pinned" &&
          pinned.map(([name, mark]) => (
            <div
              key={name}
              className="flex items-center gap-2 rounded-lg border border-border/60 bg-card px-2.5 py-2"
            >
              <span className="grid size-6 place-items-center rounded-md bg-primary/10 text-[9px] font-semibold text-primary">
                {mark}
              </span>
              <span className="flex-1 text-[10px] font-medium">{name}</span>
              <Pin className="size-3 text-primary" />
            </div>
          ))}
      </div>
    </div>
  );
}

function PrivacyArt() {
  return (
    <div className="relative grid h-36 place-items-center">
      <div
        aria-hidden
        className="absolute size-32 rounded-full border border-dashed border-primary/25 animate-spin-slow"
      />
      <div aria-hidden className="absolute size-24 rounded-full border border-border/70" />
      <div
        aria-hidden
        className="absolute size-24 rounded-full bg-primary/10 blur-xl animate-pulse-soft"
      />
      <span className="relative grid size-14 place-items-center rounded-2xl border border-primary/25 bg-primary/10 text-primary shadow-ember">
        <ShieldCheck className="size-6" strokeWidth={1.6} />
      </span>
      <span className="absolute bottom-0 rounded-full border border-border/70 bg-card/80 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
        zero public surfaces
      </span>
    </div>
  );
}

function OrderArt() {
  const reduce = useReducedMotion();
  const base = ["Design systems", "Reading list", "Dev tools", "Inspiration"];
  const [order, setOrder] = useState(base);
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => {
      setOrder((prev) => {
        const next = [...prev];
        const first = next.shift();
        if (first) next.push(first);
        return next;
      });
    }, 2400);
    return () => clearInterval(t);
  }, [reduce]);

  return (
    <div className="space-y-1">
      {order.map((name, i) => (
        <motion.div
          layout
          key={name}
          transition={{ type: "spring", stiffness: 320, damping: 30 }}
          className={cn(
            "flex items-center gap-2 rounded-lg border border-border/60 bg-card/70 px-2.5 py-1.5 text-[10px]",
            i === 0 && "border-primary/30 bg-primary/8",
          )}
        >
          <GripVertical className="size-3 text-muted-foreground/60" />
          <span className="flex-1 truncate font-medium">{name}</span>
          <span className="font-mono text-[9px] text-muted-foreground">0{i + 1}</span>
        </motion.div>
      ))}
    </div>
  );
}

/* --------------------------------------------------------------------------
 * Page
 * -------------------------------------------------------------------------- */

function Landing() {
  const [menu, setMenu] = useState(false);
  const heroRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const previewY = useTransform(scrollYProgress, [0, 1], [0, 110]);
  const previewFade = useTransform(scrollYProgress, [0, 0.85], [1, 0.2]);
  const heroLift = useTransform(scrollYProgress, [0, 1], [0, -60]);

  useEffect(() => {
    if (!menu) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  return (
    <div id="top" className="relative min-h-dvh overflow-x-hidden bg-background text-foreground">
      <ScrollProgress />
      <Spotlight />

      {/* ---------------------------------------------------------------- nav */}
      <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5 sm:pt-4">
        <motion.div
          initial={reduce ? false : { y: -26, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.8, ease: EASE }}
          className="glass-strong mx-auto flex h-14 max-w-6xl items-center gap-2 rounded-2xl border border-border/70 px-2.5 shadow-card sm:h-16 sm:px-4"
        >
          <Link to="/" aria-label="LinkVault home" className="rounded-xl px-1">
            <Logo />
          </Link>

          <nav aria-label="Primary" className="ml-5 hidden items-center lg:flex">
            {navLinks.map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="relative rounded-full px-3.5 py-2 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                {label}
              </a>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1.5">
            <ThemeToggleLocal />
            <Link
              to="/auth"
              className="hidden rounded-full px-3 py-2 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground sm:block"
            >
              Sign in
            </Link>
            <Magnetic className="hidden sm:block" strength={0.18}>
              <Button asChild size="sm" className="h-9 rounded-full px-4">
                <Link to="/auth">
                  Start free <ArrowRight className="size-3.5" />
                </Link>
              </Button>
            </Magnetic>
            <button
              type="button"
              aria-label="Open menu"
              aria-expanded={menu}
              onClick={() => setMenu(true)}
              className="grid size-9 place-items-center rounded-full border border-border/60 bg-card/40 text-muted-foreground lg:hidden"
            >
              <Menu className="size-4" />
            </button>
          </div>
        </motion.div>
      </header>

      <AnimatePresence>
        {menu && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
          >
            <div
              className="absolute inset-0 bg-background/90 backdrop-blur-2xl"
              onClick={() => setMenu(false)}
            />
            <motion.div
              initial={{ y: "-4%", opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: "-4%", opacity: 0 }}
              transition={{ duration: 0.3, ease: EASE }}
              className="relative flex h-full flex-col px-6 pb-10 pt-6"
            >
              <div className="flex items-center justify-between">
                <Logo />
                <button
                  type="button"
                  aria-label="Close menu"
                  onClick={() => setMenu(false)}
                  className="grid size-10 place-items-center rounded-full border border-border/60 bg-card/50"
                >
                  <X className="size-4" />
                </button>
              </div>
              <nav className="mt-16 flex flex-col">
                {[...navLinks, ["/auth", "Sign in"]].map(([href, label], i) => (
                  <motion.a
                    key={label}
                    href={href}
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.06 + i * 0.06, duration: 0.5, ease: EASE }}
                    onClick={() => setMenu(false)}
                    className="group flex items-center justify-between border-b border-border/60 py-4 font-display text-3xl font-semibold tracking-tight"
                  >
                    {label}
                    <ArrowUpRight className="size-5 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" />
                  </motion.a>
                ))}
              </nav>
              <div className="mt-auto">
                <Button asChild size="lg" className="h-13 w-full rounded-2xl">
                  <Link to="/auth" onClick={() => setMenu(false)}>
                    Start your vault free <ArrowRight />
                  </Link>
                </Button>
                <p className="mt-3 text-center font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                  Free forever · private by default
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --------------------------------------------------------------- hero */}
      <section ref={heroRef} className="relative overflow-hidden pb-16 pt-32 sm:pb-24 sm:pt-44">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-0">
          <div className="absolute inset-0 aurora opacity-90" />
          <div className="absolute inset-0 grid-lines opacity-[0.28] [mask-image:radial-gradient(ellipse_at_50%_30%,black_10%,transparent_72%)]" />
          <motion.div
            className="absolute left-[8%] top-16 size-[420px] rounded-full bg-aurora-1/25 blur-[130px] animate-drift"
            animate={reduce ? undefined : { opacity: [0.5, 0.85, 0.5] }}
            transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            className="absolute right-[4%] top-32 size-[460px] rounded-full bg-aurora-2/20 blur-[140px] animate-drift"
            style={{ animationDelay: "-8s" }}
            animate={reduce ? undefined : { opacity: [0.35, 0.7, 0.35] }}
            transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
          />
          <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-background to-transparent" />
        </div>

        <motion.div
          style={reduce ? undefined : { y: heroLift }}
          className="relative mx-auto max-w-6xl px-5"
        >
          <div className="mx-auto max-w-4xl text-center">
            <motion.div
              initial={reduce ? false : { opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.7, ease: EASE }}
              className="mx-auto inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/50 px-3.5 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground backdrop-blur"
            >
              <span className="relative flex size-1.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60" />
                <span className="relative inline-flex size-1.5 rounded-full bg-success" />
              </span>
              Your second brain for the web
              <Sparkles className="size-3 text-primary" />
            </motion.div>

            <h1 className="mt-7 font-display text-[clamp(1.9rem,7.5vw,5rem)] font-semibold leading-[0.92] tracking-[-0.05em]">
              <span className="block">
                <Words text="Everything worth saving" delay={0.12} />
              </span>
              <span className="block text-primary pb-[0.06em]">
                <span className="relative inline-block">
                  <Words text="One place." delay={0.28} />
                  <motion.svg
                    viewBox="0 0 300 20"
                    className="absolute -bottom-2 left-0 w-full"
                    aria-hidden
                  >
                    <motion.path
                      d="M4 14 Q 150 0 296 12"
                      fill="none"
                      stroke="var(--primary)"
                      strokeWidth={5}
                      strokeLinecap="round"
                      initial={{ pathLength: reduce ? 1 : 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ delay: reduce ? 0 : 0.8, duration: reduce ? 0 : 1 }}
                    />
                  </motion.svg>
                </span>
              </span>
            </h1>

            <motion.p
              initial={reduce ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.55, ease: EASE }}
              className="mx-auto mt-7 max-w-xl text-balance text-[0.98rem] leading-7 text-muted-foreground sm:text-lg"
            >
              LinkVault keeps your links, notes and resources beautifully organized — with instant
              previews, smart duplicate checks and search that just works.
            </motion.p>

            <motion.div
              initial={reduce ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.68, ease: EASE }}
              className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row"
            >
              <Magnetic className="w-full sm:w-auto">
                <Button
                  asChild
                  size="lg"
                  className="group h-12 w-full rounded-full px-7 text-[0.95rem] sm:w-auto"
                >
                  <Link to="/auth">
                    Start your vault free
                    <ArrowRight className="transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </Button>
              </Magnetic>
              <Magnetic className="w-full sm:w-auto" strength={0.14}>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-12 w-full rounded-full border-border/80 bg-card/40 px-6 text-[0.95rem] backdrop-blur sm:w-auto"
                >
                  <a href="#how">
                    <Play className="size-3.5 fill-current" />
                    See how it works
                  </a>
                </Button>
              </Magnetic>
            </motion.div>

            <motion.div
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.9, duration: 0.8 }}
              className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground"
            >
              <span className="inline-flex items-center gap-1.5">
                <Check className="size-3 text-success" /> Free forever
              </span>
              <span className="hidden size-1 rounded-full bg-border sm:block" />
              <span className="inline-flex items-center gap-1.5">
                <Lock className="size-3 text-success" /> Private by default
              </span>
              <span className="hidden size-1 rounded-full bg-border sm:block" />
            </motion.div>
          </div>

          <motion.div style={reduce ? undefined : { y: previewY, opacity: previewFade }}>
            <HeroPreview />
          </motion.div>

          <motion.a
            href="#features"
            aria-label="Scroll to features"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.4, duration: 0.8 }}
            className="mx-auto mt-16 hidden w-fit flex-col items-center gap-2 font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground/70 sm:flex"
          >
            Scroll
            <span className="grid h-9 w-5 place-items-start justify-center rounded-full border border-border/80 pt-1.5">
              <span className="h-1.5 w-1 animate-scroll-hint rounded-full bg-primary" />
            </span>
          </motion.a>
        </motion.div>
      </section>

      {/* ------------------------------------------------------------ marquee */}
      <section
        aria-label="Made for every kind of save"
        className="relative border-y border-border/60 bg-card/20 py-6"
      >
        <div className="mask-fade-x flex overflow-hidden">
          <div className="flex w-max animate-marquee items-center">
            {[0, 1].map((copy) => (
              <div key={copy} aria-hidden={copy === 1} className="flex shrink-0 items-center">
                {marqueeWords.map((word) => (
                  <span
                    key={word + copy}
                    className="flex items-center gap-8 pr-8 font-display text-2xl font-semibold tracking-tight text-foreground/35 sm:text-3xl"
                  >
                    {word}
                    <Sparkles className="size-3.5 text-primary/70" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------------- features */}
      <section
        id="features"
        className="relative mx-auto max-w-6xl scroll-mt-28 px-5 py-24 sm:py-32"
      >
        <SectionHead
          eyebrow="Made for keeping"
          title={
            <>
              Less hoarding.
              <br />
              <span className="text-gradient-violet">More finding.</span>
            </>
          }
          body="Every detail is designed to keep your collection calm, quick and genuinely useful — not another tab you forget."
        />

        <div className="mt-14 grid grid-cols-1 gap-4 md:grid-cols-6">
          <Reveal className="md:col-span-3" delay={0.05}>
            <Bento
              icon={Sparkles}
              title="Links that fill themselves in"
              text="Paste a URL and the title, icon, description and preview appear before you finish blinking."
              art={<AutoPreviewArt />}
              className="h-full"
            />
          </Reveal>
          <Reveal className="md:col-span-3" delay={0.1}>
            <Bento
              icon={Command}
              title="A command bar for your memory"
              text="One shortcut, one search. Every link, note and tag is a few keystrokes away."
              art={<CommandArt />}
              className="h-full"
            />
          </Reveal>
          <Reveal className="md:col-span-2" delay={0.15}>
            <Bento
              icon={Folder}
              title="Folders, tags, and pinned"
              text="Switch between collections, topics, and the links you reach for most."
              art={<OrganizationArt />}
              className="h-full"
            />
          </Reveal>
          <Reveal className="md:col-span-2" delay={0.2}>
            <Bento
              icon={ShieldCheck}
              title="Private, not performative"
              text="No followers, no public shelf. Your vault is yours, full stop."
              art={<PrivacyArt />}
              className="h-full"
            />
          </Reveal>
          <Reveal className="md:col-span-2" delay={0.25}>
            <Bento
              icon={GripVertical}
              title="An order that stays put"
              text="Drag anything anywhere. LinkVault remembers your taste forever."
              art={<OrderArt />}
              className="h-full"
            />
          </Reveal>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {features.slice(0, 3).map((f, i) => (
            <Reveal key={f.title} delay={i * 0.06}>
              <div className="group flex h-full items-start gap-3 rounded-2xl border border-border/60 bg-card/30 p-5 transition-colors hover:border-primary/30 hover:bg-card/60">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110">
                  <f.icon className="size-4" strokeWidth={1.75} />
                </span>
                <div>
                  <h3 className="font-display text-[0.98rem] font-semibold">{f.title}</h3>
                  <p className="mt-1 text-[13px] leading-6 text-muted-foreground">{f.text}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* --------------------------------------------------------------- stats */}
      <section className="relative border-y border-border/60 bg-card/20">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-y-10 px-5 py-14 sm:grid-cols-4">
          {[
            { value: 12480, suffix: "+", label: "links filed" },
            { value: 12000, suffix: "+", label: "curious savers" },
            { value: 98, suffix: "%", label: "found in seconds" },
            { value: 0, suffix: "", label: "trackers, ever" },
          ].map((stat, i) => (
            <Reveal key={stat.label} delay={i * 0.07} className="text-center">
              <p className="font-display text-[clamp(2rem,4vw,3rem)] font-semibold leading-none tracking-tight text-gradient">
                <Counter to={stat.value} suffix={stat.suffix} />
              </p>
              <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                {stat.label}
              </p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ----------------------------------------------------------- how it works */}
      <section id="how" className="relative mx-auto max-w-6xl scroll-mt-28 px-5 py-24 sm:py-32">
        <Reveal className="mb-16 max-w-2xl">
          <h2 className="font-display text-[clamp(2.1rem,4.4vw,3.6rem)] font-semibold leading-[1.02] tracking-[-0.04em] text-balance">
            From saved to
            <br />
            sorted in <span className="text-primary">seconds.</span>
          </h2>
          <p className="mt-4 max-w-xl text-[0.95rem] leading-7 text-muted-foreground">
            No setup marathon, no folder philosophy. LinkVault does the boring part and leaves the
            taste to you.
          </p>
        </Reveal>
        <div className="grid grid-cols-1 gap-x-4 gap-y-12 md:grid-cols-3">
          <Reveal>
            <div className="relative border-t border-border/70 pt-16">
              <span className="absolute -top-10 left-0 grid size-20 place-items-center rounded-[22px] border border-border/70 bg-card text-primary shadow-card">
                <MousePointer2 className="size-8" strokeWidth={1.7} />
              </span>
              <span className="absolute -top-12 right-0 grid size-9 place-items-center rounded-full bg-primary text-[12px] font-bold text-primary-foreground">
                01
              </span>
              <h3 className="font-display text-[20px] font-semibold tracking-tight">
                Save in a click
              </h3>
              <p className="mt-3 min-h-[52px] text-[14px] leading-6 text-muted-foreground">
                Paste a URL or jot a note. LinkVault pulls out the good bits automatically.
              </p>
              <div className="mt-5 rounded-[22px] border border-border/70 bg-card/60 p-4 shadow-card">
                <div className="flex items-center gap-3 rounded-full border border-border/70 bg-background px-4 py-3">
                  <Link2 className="size-4 shrink-0 text-primary" />
                  <span className="flex-1 font-mono text-[12px] text-muted-foreground">
                    https://...
                  </span>
                  <Sparkles className="size-4 text-primary" />
                </div>
                <div className="mx-auto mt-4 h-2 w-4/5 rounded-full bg-muted" />
                <div className="mx-auto mt-2 h-2 w-3/5 rounded-full bg-muted" />
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="relative border-t border-border/70 pt-16">
              <span className="absolute -top-10 left-0 grid size-20 place-items-center rounded-[22px] border border-border/70 bg-card text-primary shadow-card">
                <Layers className="size-8" strokeWidth={1.7} />
              </span>
              <span className="absolute -top-12 right-0 grid size-9 place-items-center rounded-full bg-primary text-[12px] font-bold text-primary-foreground">
                02
              </span>
              <h3 className="font-display text-[20px] font-semibold tracking-tight">
                Let it fall into place
              </h3>
              <p className="mt-3 min-h-[52px] text-[14px] leading-6 text-muted-foreground">
                Gentle suggestions nudge links into folders, but you always have the final say.
              </p>
              <div className="mt-5 flex min-h-[74px] items-center gap-2 rounded-[22px] border border-border/70 bg-card/60 px-4 shadow-card">
                {["design", "dev", "reads"].map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-muted/70 px-3 py-2 font-mono text-[11px] text-foreground"
                  >
                    <Check className="size-3" />
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.16}>
            <div className="relative border-t border-border/70 pt-16">
              <span className="absolute -top-10 left-0 grid size-20 place-items-center rounded-[22px] border border-border/70 bg-card text-primary shadow-card">
                <Search className="size-8" strokeWidth={1.7} />
              </span>
              <span className="absolute -top-12 right-0 grid size-9 place-items-center rounded-full bg-primary text-[12px] font-bold text-primary-foreground">
                03
              </span>
              <h3 className="font-display text-[20px] font-semibold tracking-tight">
                Find it, fast
              </h3>
              <p className="mt-3 min-h-[52px] text-[14px] leading-6 text-muted-foreground">
                One shortcut, one search, and the exact thing you need is right in front of you.
              </p>
              <div className="mt-5 rounded-[22px] border border-border/70 bg-card/60 p-4 shadow-card">
                <div className="flex items-center gap-3 rounded-full border border-border/70 bg-background px-4 py-3">
                  <Search className="size-4 shrink-0 text-primary" />
                  <span className="flex-1 font-mono text-[12px] text-muted-foreground">
                    refactoring...
                  </span>
                  <span className="grid size-5 place-items-center rounded bg-muted text-[9px] text-muted-foreground">
                    ⌘
                  </span>
                </div>
                <div className="mt-4 flex items-center gap-3">
                  <span className="size-5 shrink-0 rounded-md bg-primary/70" />
                  <div className="h-2 w-32 rounded-full bg-muted" />
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ---------------------------------------------------------- manifesto */}
      <Manifesto />

      {/* -------------------------------------------------------------- love */}
      <section
        id="love"
        className="relative scroll-mt-28 border-y border-border/60 bg-card/20 py-24 sm:py-32"
      >
        <div className="mx-auto max-w-6xl px-5">
          <SectionHead
            eyebrow="Loved by the terminally curious"
            title={
              <>
                People with <span className="text-gradient-violet">too many tabs</span>, finally at
                peace.
              </>
            }
          />
          <div className="mt-14 grid gap-4 md:grid-cols-3">
            {testimonials.map((t, i) => (
              <Reveal key={t.name} delay={i * 0.08}>
                <motion.figure
                  whileHover={{ y: -5 }}
                  transition={SPRING}
                  className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-border/60 bg-card/50 p-6 shadow-card"
                >
                  <div
                    aria-hidden
                    className="absolute -right-10 -top-10 size-32 rounded-full bg-primary/10 blur-2xl transition-opacity duration-500 group-hover:opacity-100 md:opacity-0"
                  />
                  <div className="flex gap-0.5 text-gold" aria-label="5 out of 5">
                    {[0, 1, 2, 3, 4].map((s) => (
                      <Star key={s} className="size-3.5 fill-current" />
                    ))}
                  </div>
                  <blockquote className="mt-4 flex-1 font-display text-[1.08rem] font-medium leading-relaxed tracking-tight">
                    &ldquo;{t.quote}&rdquo;
                  </blockquote>
                  <figcaption className="mt-6 flex items-center gap-3 border-t border-border/60 pt-4">
                    <span
                      className={cn(
                        "grid size-9 place-items-center rounded-full bg-gradient-to-br font-mono text-[10px] font-bold text-white",
                        t.tone,
                      )}
                    >
                      {t.initials}
                    </span>
                    <span>
                      <span className="block text-xs font-semibold">{t.name}</span>
                      <span className="block font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                        {t.role}
                      </span>
                    </span>
                  </figcaption>
                </motion.figure>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------------- cta */}
      <section className="px-4 py-24 sm:px-5">
        <Reveal>
          <div className="noise relative mx-auto max-w-5xl overflow-hidden rounded-[32px] border border-white/10 bg-forest px-6 py-14 text-center text-forest-foreground shadow-lift sm:px-12 sm:py-20">
            <div aria-hidden className="pointer-events-none absolute inset-0">
              <div className="absolute -left-32 -top-32 size-[520px] rounded-full bg-aurora-1/40 blur-[130px] animate-glow" />
              <div
                className="absolute -bottom-40 -right-20 size-[520px] rounded-full bg-aurora-2/30 blur-[130px] animate-glow"
                style={{ animationDelay: "-4s" }}
              />
              <div className="absolute inset-0 dot-grid opacity-[0.12]" />
            </div>

            <div className="relative mx-auto max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-white/70 backdrop-blur">
                <Sparkles className="size-3 text-aurora-3" /> A quieter corner of the internet
              </span>
              <h2 className="mt-6 font-display text-[clamp(2.4rem,5.5vw,4.4rem)] font-semibold leading-[0.98] tracking-[-0.045em] text-balance">
                A home for everything
                <br />
                worth keeping.
              </h2>
              <p className="mx-auto mt-5 max-w-md text-sm leading-7 text-white/60 sm:text-base">
                Your first vault is free forever. Save every link, note, and idea in one calm
                place—ready whenever you need it. No clutter, no algorithm in the way.
              </p>
              <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Magnetic>
                  <Button asChild size="lg" className="h-12 rounded-full px-8 text-[0.95rem]">
                    <Link to="/auth">
                      Start your vault free <ArrowRight />
                    </Link>
                  </Button>
                </Magnetic>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-12 rounded-full border-white/20 bg-white/5 px-7 text-white hover:bg-white/10 hover:text-white"
                >
                  <a href="#how">See how it works</a>
                </Button>
              </div>
              <p className="mt-5 font-mono text-[10px] uppercase tracking-[0.16em] text-white/40">
                No spam. Just your stuff, organised.
              </p>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ------------------------------------------------------------- footer */}
      <footer className="relative border-t border-border/60 bg-card/20">
        <div className="mx-auto max-w-6xl px-5 py-14">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr]">
            <div>
              <Link to="/" aria-label="LinkVault home">
                <Logo />
              </Link>
              <p className="mt-4 max-w-xs text-sm leading-6 text-muted-foreground">
                A quiet, private home for everything worth saving. Built for people who read the
                whole article.
              </p>
            </div>

            {footerColumns.map((column) => (
              <div key={column.title}>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-foreground">
                  {column.title}
                </p>
                <ul className="mt-4 space-y-2.5">
                  {column.links.map(([label, href]) => (
                    <li key={label}>
                      {href === "/auth" ? (
                        <Link
                          to="/auth"
                          className="text-sm text-muted-foreground transition-colors hover:text-primary"
                        >
                          {label}
                        </Link>
                      ) : (
                        <a
                          href={href}
                          className="text-sm text-muted-foreground transition-colors hover:text-primary"
                        >
                          {label}
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-border/60 pt-6 sm:flex-row">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              &copy; {new Date().getFullYear()} LinkVault · made with light
            </p>
            <div className="flex items-center gap-4 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              <Link to="/privacy" className="transition-colors hover:text-foreground">
                Privacy
              </Link>
              <Link to="/terms" className="transition-colors hover:text-foreground">
                Terms
              </Link>
              <a
                href="#top"
                className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
              >
                Back to top <ChevronDown className="size-3 rotate-180" />
              </a>
            </div>
          </div>
        </div>

        <div
          aria-hidden
          className="pointer-events-none select-none overflow-hidden border-t border-border/40"
        >
          <p className="translate-y-[18%] text-center font-display text-[clamp(4rem,18vw,15rem)] font-bold leading-none tracking-[-0.05em] text-foreground/[0.035]">
            LINKVAULT
          </p>
        </div>
      </footer>
    </div>
  );
}
