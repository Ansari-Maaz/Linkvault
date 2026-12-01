import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  CircleAlert,
  Command,
  FolderClosed,
  Loader2,
  LockKeyhole,
  MailCheck,
  Moon,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Zap,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { PasswordStrength } from "@/components/auth/PasswordStrength";
import { Logo, LogoMark } from "@/components/brand/Logo";
import { useTheme } from "@/hooks/use-theme";
import {
  authErrorMessage,
  authRedirectUrl,
  isValidEmail,
  normalizeEmail,
  passwordProblem,
  PASSWORD_MIN_LENGTH,
  safeNextPath,
} from "@/lib/auth";
import { absoluteUrl } from "@/lib/site";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type AuthSearch = {
  redirect?: string;
  mode?: "signup" | "forgot";
  verified?: "1";
};

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): AuthSearch => {
    const params: AuthSearch = {};
    if (typeof search.redirect === "string") params.redirect = search.redirect;
    if (search.mode === "signup" || search.mode === "forgot") params.mode = search.mode;
    if (search.verified === "1") params.verified = "1";
    return params;
  },
  head: ({ match }) => {
    const mode = match.search.mode;
    const title =
      mode === "signup"
        ? "Create account — LinkVault"
        : mode === "forgot"
          ? "Reset password — LinkVault"
          : "Sign in — LinkVault";
    const description =
      mode === "signup"
        ? "Create your private LinkVault account."
        : mode === "forgot"
          ? "Reset your LinkVault password."
          : "Sign in or create your private LinkVault.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: absoluteUrl("/auth") },
      ],
      links: [{ rel: "canonical", href: absoluteUrl("/auth") }],
    };
  },
  component: AuthPage,
});

const EASE = [0.22, 1, 0.36, 1] as const;
const SPRING = { type: "spring" as const, stiffness: 300, damping: 22 };

function rise(reduce: boolean | null, delay = 0, y = 24) {
  return {
    initial: { opacity: 0, y: reduce ? 0 : y },
    animate: { opacity: 1, y: 0 },
    transition: { duration: reduce ? 0 : 0.7, delay: reduce ? 0 : delay, ease: EASE },
  };
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className="size-[18px]">
      <path
        fill="#FFC107"
        d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15Z"
      />
      <path
        fill="#FF3D00"
        d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4.1 1.9-6.9 1.9-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20 20 0 0 0 24 44Z"
      />
      <path fill="#4CAF50" d="M12.6 27.5a12 12 0 0 1 0-7v-5.3H5.8a20 20 0 0 0 0 17.6l6.8-5.3Z" />
      <path
        fill="#1976D2"
        d="M24 12.1c3 0 5.7 1 7.8 3l5.8-5.8C34.1 6 29.5 4 24 4A20 20 0 0 0 5.8 15.2l6.8 5.3C14.2 15.7 18.7 12.1 24 12.1Z"
      />
    </svg>
  );
}

function FloatChip({
  icon: Icon,
  label,
  value,
  className,
  delay,
}: {
  icon: typeof Sparkles;
  label: string;
  value: string;
  className: string;
  delay: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      aria-hidden
      initial={reduce ? false : { opacity: 0, scale: 0.85, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ delay: 0.9, duration: 0.5, ease: EASE }}
      className={cn(
        "absolute hidden animate-float items-center gap-2.5 rounded-2xl border border-white/15 bg-white/[0.07] px-3 py-2.5 text-white shadow-lift backdrop-blur-xl sm:flex",
        className,
      )}
      style={{ animationDelay: delay }}
    >
      <span className="grid size-7 place-items-center rounded-lg bg-white/10 text-aurora-3">
        <Icon className="size-3.5" strokeWidth={1.75} />
      </span>
      <span>
        <span className="block font-mono text-[8px] uppercase tracking-[0.16em] text-white/70">
          {label}
        </span>
        <span className="block text-[10px] font-medium">{value}</span>
      </span>
    </motion.div>
  );
}

function VaultPreview() {
  const reduce = useReducedMotion();
  return (
    <motion.div
      {...rise(reduce, 0.4, 30)}
      className="relative mx-auto mt-10 w-full max-w-[540px]"
      style={{ transform: "rotate(-1.5deg)" }}
    >
      <div aria-hidden className="absolute -inset-8 rounded-[40px] bg-aurora-1/20 blur-3xl" />

      <div className="relative overflow-hidden rounded-[24px] border border-white/12 bg-[oklch(0.17_0.02_285)] shadow-[0_50px_120px_-40px_rgba(0,0,0,0.9)]">
        <div className="flex items-center gap-2 border-b border-white/8 px-4 py-3">
          <span className="size-2 rounded-full bg-[#ff6b6b]/70" />
          <span className="size-2 rounded-full bg-gold/80" />
          <span className="size-2 rounded-full bg-success/80" />
          <div className="ml-3 flex h-7 flex-1 items-center gap-2 rounded-lg border border-white/8 bg-white/[0.04] px-2.5 font-mono text-[10px] text-white/40">
            <Search className="size-3" /> Search your vault
            <span className="ml-auto rounded border border-white/10 px-1 py-0.5 text-[8px]">
              CMD K
            </span>
          </div>
        </div>

        <div className="grid min-h-[250px] grid-cols-[140px_1fr] sm:grid-cols-[160px_1fr]">
          <div className="border-r border-white/8 p-3">
            <div className="flex items-center gap-2 px-1.5 text-[11px] font-semibold text-white">
              <LogoMark className="size-5" /> My vault
            </div>
            <div className="mt-4 space-y-0.5 text-[10px]">
              <div className="flex items-center gap-2 rounded-lg bg-white/8 px-2 py-1.5 text-white">
                <Bookmark className="size-3" /> All items{" "}
                <span className="ml-auto font-mono text-[9px] text-white/40">24</span>
              </div>
              {["Design", "Read later", "Work"].map((f) => (
                <div key={f} className="flex items-center gap-2 px-2 py-1.5 text-white/45">
                  <FolderClosed className="size-3" /> {f}
                </div>
              ))}
            </div>
            <div className="mt-5 rounded-xl border border-white/8 bg-white/[0.03] p-2.5">
              <p className="font-mono text-[8px] uppercase tracking-[0.16em] text-white/40">
                This week
              </p>
              <p className="mt-1 font-display text-lg font-semibold leading-none text-white">12</p>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
                <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-aurora-1 to-aurora-3" />
              </div>
            </div>
          </div>

          <div className="p-3.5 sm:p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono text-[8px] uppercase tracking-[0.16em] text-white/40">
                  Recently saved
                </p>
                <p className="mt-0.5 font-display text-sm font-semibold text-white">
                  Good things, kept
                </p>
              </div>
              <span className="rounded-full bg-white/8 px-2 py-0.5 font-mono text-[8px] text-white/60">
                24 links
              </span>
            </div>
            <div className="mt-3 space-y-1.5">
              {[
                [
                  "A better way to take notes",
                  "readwise.io",
                  "ideas",
                  "from-aurora-1/40 to-aurora-4/10",
                ],
                [
                  "Figma community resources",
                  "figma.com",
                  "design",
                  "from-aurora-2/40 to-aurora-3/10",
                ],
                [
                  "The shape of a great product",
                  "linear.app",
                  "inspiration",
                  "from-aurora-4/40 to-aurora-1/10",
                ],
              ].map(([title, site, tag, tone]) => (
                <div
                  key={title}
                  className="flex items-center gap-2 rounded-lg border border-white/6 bg-white/[0.03] p-2"
                >
                  <span
                    className={cn(
                      "grid size-6 shrink-0 place-items-center rounded-md bg-gradient-to-br font-display text-[9px] font-bold text-white",
                      tone,
                    )}
                  >
                    {title.slice(0, 1)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[9.5px] font-medium text-white/90">
                      {title}
                    </span>
                    <span className="block truncate font-mono text-[8px] text-white/35">
                      {site}
                    </span>
                  </span>
                  <span className="hidden rounded-full bg-white/6 px-1.5 py-0.5 font-mono text-[8px] text-white/45 sm:block">
                    #{tag}
                  </span>
                  <ArrowRight className="size-3 text-white/25" />
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-wider text-success/80">
              <Check className="size-3" /> Everything in its place
            </div>
          </div>
        </div>
      </div>

      <FloatChip
        icon={Zap}
        label="Instant capture"
        value="Paste, save, done."
        className="-right-5 -top-5"
        delay="0s"
      />
      <FloatChip
        icon={Star}
        label="Always in reach"
        value="128 links, sorted."
        className="-bottom-6 -left-5"
        delay="-2s"
      />
    </motion.div>
  );
}

function BrandPanel() {
  const reduce = useReducedMotion();
  return (
    <section className="relative hidden min-h-dvh flex-col overflow-hidden bg-forest px-8 py-8 text-forest-foreground md:flex lg:px-12 xl:px-16 xl:py-10">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 -top-48 size-[560px] rounded-full bg-aurora-1/35 blur-[120px] animate-glow" />
        <div
          className="absolute -bottom-56 -right-24 size-[600px] rounded-full bg-aurora-2/25 blur-[130px] animate-glow"
          style={{ animationDelay: "-4s" }}
        />
        <div className="absolute inset-0 grid-lines opacity-[0.08] [mask-image:radial-gradient(ellipse_at_50%_40%,black,transparent_75%)]" />
        <div className="absolute inset-0 aurora opacity-40" />
      </div>

      <motion.div {...rise(reduce, 0.05)} className="relative flex items-center justify-between">
        <Logo className="text-white" />
        <span className="rounded-full border border-white/12 bg-white/[0.05] px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-white/50 backdrop-blur">
          A calmer corner of the web
        </span>
      </motion.div>

      <div className="relative m-auto w-full max-w-[620px] py-10">
        <motion.div
          {...rise(reduce, 0.12)}
          className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.06] px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-white/70 backdrop-blur"
        >
          <Sparkles className="size-3 text-aurora-3" /> Your second brain for the web
        </motion.div>

        <motion.h1
          {...rise(reduce, 0.18)}
          className="max-w-xl font-display text-[clamp(2.6rem,4.6vw,4.3rem)] font-semibold leading-[0.98] tracking-[-0.05em] text-balance"
        >
          Good things are worth{" "}
          <span className="relative inline-block text-gradient">
            keeping.
            <motion.svg
              viewBox="0 0 220 16"
              className="absolute -bottom-2 left-0 w-full"
              aria-hidden
            >
              <motion.path
                d="M3 12 Q 110 2 217 11"
                fill="none"
                stroke="var(--aurora-3)"
                strokeWidth={3.5}
                strokeLinecap="round"
                initial={{ pathLength: reduce ? 1 : 0, opacity: reduce ? 1 : 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ delay: reduce ? 0 : 1, duration: reduce ? 0 : 0.9, ease: EASE }}
              />
            </motion.svg>
          </span>
        </motion.h1>

        <motion.p {...rise(reduce, 0.26)} className="mt-5 max-w-md text-sm leading-7 text-white/55">
          Save the links you love. Find them exactly when you need them. One quiet, private home for
          your corner of the internet.
        </motion.p>

        <VaultPreview />
      </div>

      <motion.div
        {...rise(reduce, 0.5)}
        className="relative flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.16em] text-white/35"
      >
        <span className="inline-flex items-center gap-2">
          <LockKeyhole className="size-3.5" strokeWidth={1.75} /> Personal by design
        </span>
        <span>Everything worth saving</span>
      </motion.div>
    </section>
  );
}

function ThemeSwitch() {
  const { setMode } = useTheme();
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label="Toggle light or dark theme"
      onClick={() =>
        setMode(document.documentElement.classList.contains("dark") ? "light" : "dark")
      }
      className="size-9 rounded-full text-muted-foreground"
    >
      <Sun className="hidden dark:block" />
      <Moon className="dark:hidden" />
    </Button>
  );
}

type AuthMode = "signin" | "signup" | "forgot";

type AuthForm = {
  name: string;
  email: string;
  password: string;
  confirm: string;
};

type SentTo = {
  email: string;
  purpose: "signup" | "reset";
};

function GoogleButton({ busy, onClick }: { busy: boolean; onClick: () => void }) {
  return (
    <Button
      type="button"
      variant="outline"
      onClick={onClick}
      disabled={busy}
      className="h-12 w-full justify-center gap-3 rounded-xl border-border/80 bg-card/60 text-[0.92rem] font-semibold shadow-card hover:bg-card"
    >
      {busy ? (
        <Loader2 className="size-4 animate-spin" />
      ) : (
        <span className="grid size-6 place-items-center rounded-full bg-background">
          <GoogleMark />
        </span>
      )}
      {busy ? "Connecting to Google..." : "Continue with Google"}
      {!busy && (
        <ArrowRight className="ml-auto size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
      )}
    </Button>
  );
}

function SentPanel({
  sentTo,
  busy,
  error,
  notice,
  onResend,
  onDifferentEmail,
}: {
  sentTo: SentTo;
  busy: boolean;
  error: string | null;
  notice: string | null;
  onResend: () => void;
  onDifferentEmail: () => void;
}) {
  const isReset = sentTo.purpose === "reset";

  return (
    <div className="text-center">
      <span className="mx-auto grid size-14 place-items-center rounded-2xl border border-primary/20 bg-primary/10 text-primary shadow-ember">
        <MailCheck className="size-6" strokeWidth={1.75} />
      </span>
      <h2 className="mt-5 font-display text-[2.1rem] font-semibold leading-[1.02] tracking-[-0.04em] text-balance">
        Check your inbox.
      </h2>
      <p className="mx-auto mt-3 max-w-sm text-sm leading-7 text-muted-foreground">
        We sent a {isReset ? "password reset" : "confirmation"} link to{" "}
        <span className="font-semibold text-foreground">{sentTo.email}</span>.
      </p>
      <p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-muted-foreground">
        {isReset
          ? "Open the link to choose a new password. The link expires after one hour."
          : "Open the link to verify your email and finish setting up your vault."}
      </p>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl border border-destructive/25 bg-destructive/10 p-3 text-left text-xs leading-5 text-destructive"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <p className="mt-4 rounded-xl border border-success/25 bg-success/10 p-3 text-xs leading-5 text-success">
          {notice}
        </p>
      )}

      <Button
        type="button"
        onClick={onResend}
        disabled={busy}
        className="mt-5 h-12 w-full rounded-xl text-[0.92rem]"
      >
        {busy ? <Loader2 className="size-4 animate-spin" /> : null}
        {busy ? "Sending again..." : "Resend email"}
      </Button>
      <p className="mt-3 text-[11px] leading-5 text-muted-foreground">
        Still nothing? Check spam or promotions before resending.
      </p>
      <button
        type="button"
        onClick={onDifferentEmail}
        className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" /> Use a different email
      </button>
    </div>
  );
}

function AuthPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const search = Route.useSearch();
  const reduce = useReducedMotion();
  const next = safeNextPath(search.redirect);
  const [mode, setMode] = useState<AuthMode>(search.mode ?? "signin");
  const [form, setForm] = useState<AuthForm>({ name: "", email: "", password: "", confirm: "" });
  const [busy, setBusy] = useState<"email" | "google" | "resend" | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<SentTo | null>(null);
  const verifiedToast = useRef(false);
  const callbackError = useRef<string | null>(null);
  const googleAuthInProgress = useRef(false);

  const finish = useCallback(() => {
    if (next === "/") {
      navigate({ to: "/dashboard", replace: true });
    } else {
      window.location.assign(next);
    }
  }, [navigate, next]);

  useEffect(() => {
    if (loading || !user) return;
    if (search.mode === "forgot") return;
    if (search.verified === "1" && !verifiedToast.current) {
      verifiedToast.current = true;
      toast.success("Email confirmed. Welcome to your vault.");
    }
    finish();
  }, [finish, loading, search.mode, search.verified, user]);

  useEffect(() => {
    setMode(search.mode ?? "signin");
    setSentTo(null);
    if (!callbackError.current) setFormError(null);
    setNeedsConfirmation(false);
  }, [search.mode]);

  useEffect(() => {
    document.title =
      mode === "signup"
        ? "Create account — LinkVault"
        : mode === "forgot"
          ? "Reset password — LinkVault"
          : "Sign in — LinkVault";
  }, [mode]);

  useEffect(() => {
    if (callbackError.current) return;

    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const query = new URLSearchParams(window.location.search);
    const description = hash.get("error_description") ?? query.get("error_description");
    const code = hash.get("error") ?? query.get("error");
    if (!description && !code) return;

    const message = description
      ? authErrorMessage(description)
      : "That link is invalid or has expired. Request a new one.";
    callbackError.current = message;
    setFormError(message);
    if (query.get("mode") !== "forgot") {
      setMode(query.get("mode") === "signup" ? "signup" : "signin");
    }

    const clean = new URL(window.location.href);
    clean.hash = "";
    clean.searchParams.delete("error");
    clean.searchParams.delete("error_code");
    clean.searchParams.delete("error_description");
    window.history.replaceState(null, "", `${clean.pathname}${clean.search}`);
  }, []);

  useEffect(() => {
    const resetStaleGoogleState = (event: PageTransitionEvent) => {
      if (!event.persisted || !googleAuthInProgress.current) return;

      // OAuth can restore this page from the back/forward cache with its old
      // React state. Reload so the session and callback URL are read afresh.
      googleAuthInProgress.current = false;
      window.location.reload();
    };

    window.addEventListener("pageshow", resetStaleGoogleState);
    return () => window.removeEventListener("pageshow", resetStaleGoogleState);
  }, []);

  function update(field: keyof AuthForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function chooseMode(nextMode: AuthMode) {
    callbackError.current = null;
    setMode(nextMode);
    setSentTo(null);
    setFormError(null);
    setNeedsConfirmation(false);
    setNotice(null);

    const params: AuthSearch = {};
    if (nextMode !== "signin") params.mode = nextMode;
    if (search.redirect) params.redirect = search.redirect;
    navigate({ to: "/auth", search: params, replace: true });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    callbackError.current = null;
    setFormError(null);
    setNeedsConfirmation(false);
    setNotice(null);

    const email = normalizeEmail(form.email);
    if (!isValidEmail(email)) {
      setFormError("Enter a valid email address.");
      return;
    }

    if (mode === "forgot") {
      await sendReset(email);
      return;
    }

    if (!form.password) {
      setFormError("Enter your password.");
      return;
    }

    if (mode === "signin") {
      await signIn(email);
      return;
    }

    await signUp(email);
  }

  async function signIn(email: string) {
    setBusy("email");
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password: form.password,
      });
      if (error) throw error;
      finish();
    } catch (error) {
      const message = authErrorMessage(error);
      setFormError(message);
      setNeedsConfirmation(message.startsWith("Confirm your email"));
    } finally {
      setBusy(null);
    }
  }

  async function resendConfirmation() {
    const email = normalizeEmail(form.email);
    if (!isValidEmail(email)) {
      setFormError("Enter the email you signed up with.");
      return;
    }

    setBusy("resend");
    setFormError(null);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email,
        options: {
          emailRedirectTo: authRedirectUrl("/auth", { verified: true, next }),
        },
      });
      if (error) throw error;
      setNeedsConfirmation(false);
      setSentTo({ email, purpose: "signup" });
    } catch (error) {
      setFormError(authErrorMessage(error));
    } finally {
      setBusy(null);
    }
  }

  async function signUp(email: string) {
    const name = form.name.trim();
    if (!name) {
      setFormError("Enter your name so your vault feels like yours.");
      return;
    }

    const problem = passwordProblem(form.password);
    if (problem) {
      setFormError(problem);
      return;
    }
    if (form.password !== form.confirm) {
      setFormError("Those passwords do not match.");
      return;
    }

    setBusy("email");
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password: form.password,
        options: {
          data: { full_name: name },
          emailRedirectTo: authRedirectUrl("/auth", { verified: true, next }),
        },
      });
      if (error) throw error;

      if (data.session) {
        finish();
        return;
      }

      // Same response whether or not the address already has an account, so the
      // form can't be used to enumerate registered emails.
      if (data.user?.identities?.length === 0) {
        setSentTo({ email, purpose: "signup" });
        return;
      }

      setSentTo({ email, purpose: "signup" });
    } catch (error) {
      setFormError(authErrorMessage(error));
    } finally {
      setBusy(null);
    }
  }

  async function sendReset(email: string) {
    setBusy("email");
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: authRedirectUrl("/reset-password"),
      });
      if (error) throw error;
      setSentTo({ email, purpose: "reset" });
    } catch (error) {
      setFormError(authErrorMessage(error));
    } finally {
      setBusy(null);
    }
  }

  async function resend() {
    if (!sentTo || busy) return;
    setBusy("resend");
    setFormError(null);
    setNotice(null);
    try {
      const { error } =
        sentTo.purpose === "signup"
          ? await supabase.auth.resend({
              type: "signup",
              email: sentTo.email,
              options: {
                emailRedirectTo: authRedirectUrl("/auth", { verified: true, next }),
              },
            })
          : await supabase.auth.resetPasswordForEmail(sentTo.email, {
              redirectTo: authRedirectUrl("/reset-password"),
            });
      if (error) throw error;
      setNotice("A fresh email is on its way.");
    } catch (error) {
      setFormError(authErrorMessage(error));
    } finally {
      setBusy(null);
    }
  }

  async function handleGoogle() {
    if (busy) return;
    googleAuthInProgress.current = true;
    setBusy("google");
    setFormError(null);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: authRedirectUrl("/auth", {
            next,
            mode: mode === "signup" ? "signup" : undefined,
          }),
        },
      });
      if (error) throw error;
    } catch (error) {
      googleAuthInProgress.current = false;
      setFormError(authErrorMessage(error));
      setBusy(null);
    }
  }

  if (loading || (user && mode !== "forgot")) {
    return (
      <main className="grid min-h-dvh place-items-center bg-background text-foreground">
        <div className="flex flex-col items-center gap-4">
          <LogoMark className="size-10 animate-pulse" />
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            {user ? "Opening your vault" : "Checking your session"}
          </span>
        </div>
      </main>
    );
  }

  return (
    <main className="relative min-h-dvh overflow-hidden bg-background text-foreground md:grid md:grid-cols-[1.06fr_0.94fr]">
      <div aria-hidden className="pointer-events-none absolute inset-0 md:hidden">
        <div className="absolute inset-0 aurora opacity-70" />
      </div>

      <BrandPanel />

      <section className="relative flex min-h-dvh flex-col px-6 py-6 sm:px-10 lg:px-12 xl:px-16">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute right-0 top-0 size-72 rounded-full bg-primary/10 blur-[100px]" />
          <div className="absolute bottom-0 left-10 size-64 rounded-full bg-aurora-3/10 blur-[100px]" />
        </div>

        <motion.header {...rise(reduce, 0)} className="relative flex items-center justify-between">
          <Logo className="md:hidden" />
          <div className="ml-auto flex items-center gap-1">
            <ThemeSwitch />
            <Link
              to="/"
              className="group inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-border/60 px-2.5 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
            >
              Back to home
              <ArrowRight className="size-3 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          </div>
        </motion.header>

        <div className="relative flex flex-1 items-center justify-center py-10">
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 26, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.75, ease: EASE }}
            className="halo glass-strong w-full max-w-[430px] rounded-[28px] border border-border/70 p-7 shadow-lift sm:p-9"
          >
            <div className="mb-5 flex items-center justify-between">
              <span className="grid size-12 place-items-center rounded-2xl border border-primary/20 bg-primary/10 shadow-ember">
                <LogoMark className="size-7" />
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-success/20 bg-success/10 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.14em] text-success">
                <span className="size-1.5 animate-pulse-soft rounded-full bg-success" /> vault
                online
              </span>
            </div>

            {mode !== "forgot" && !sentTo && (
              <div
                className="mb-6 flex rounded-full border border-border/70 bg-muted/40 p-1"
                role="tablist"
                aria-label="Account access"
              >
                {[
                  ["signin", "Sign in"],
                  ["signup", "Create account"],
                ].map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    role="tab"
                    aria-selected={mode === value}
                    onClick={() => chooseMode(value as AuthMode)}
                    className={cn(
                      "flex-1 rounded-full px-3 py-2 text-xs font-semibold transition-all",
                      mode === value
                        ? "bg-card text-foreground shadow-card"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            {sentTo ? (
              <SentPanel
                sentTo={sentTo}
                busy={busy === "resend"}
                error={formError}
                notice={notice}
                onResend={resend}
                onDifferentEmail={() => chooseMode("signin")}
              />
            ) : (
              <>
                <p className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-primary">
                  Your personal link library
                </p>
                <h2 className="mt-3 font-display text-[2.4rem] font-semibold leading-[0.98] tracking-[-0.045em] text-balance">
                  {mode === "signup" ? (
                    <>
                      Start your
                      <br />
                      own vault.
                    </>
                  ) : mode === "forgot" ? (
                    <>
                      Reset your
                      <br />
                      password.
                    </>
                  ) : (
                    <>
                      Welcome back
                      <br />
                      to your vault.
                    </>
                  )}
                </h2>
                <p className="mt-3 max-w-sm text-sm leading-7 text-muted-foreground">
                  {mode === "signup"
                    ? "A quiet, private home for every link, file, and note worth keeping."
                    : mode === "forgot"
                      ? "Enter the email connected to your vault and we will send a reset link."
                      : "Sign in and pick up exactly where you left off. Every saved thing is waiting, still in its place."}
                </p>

                <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                  {mode === "signup" && (
                    <div className="space-y-1.5">
                      <Label htmlFor="auth-name" className="text-xs font-semibold">
                        Full name
                      </Label>
                      <Input
                        id="auth-name"
                        name="name"
                        autoComplete="name"
                        placeholder="Your name"
                        value={form.name}
                        onChange={(event) => update("name", event.target.value)}
                        maxLength={80}
                      />
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <Label htmlFor="auth-email" className="text-xs font-semibold">
                      Email
                    </Label>
                    <Input
                      id="auth-email"
                      name="email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      spellCheck={false}
                      placeholder="you@example.com"
                      value={form.email}
                      onChange={(event) => update("email", event.target.value)}
                    />
                  </div>

                  {mode !== "forgot" && (
                    <>
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-3">
                          <Label htmlFor="auth-password" className="text-xs font-semibold">
                            Password
                          </Label>
                          {mode === "signin" && (
                            <button
                              type="button"
                              onClick={() => chooseMode("forgot")}
                              className="text-[11px] font-medium text-primary transition-colors hover:text-primary/80"
                            >
                              Forgot password?
                            </button>
                          )}
                        </div>
                        <PasswordInput
                          id="auth-password"
                          name="password"
                          autoComplete={mode === "signin" ? "current-password" : "new-password"}
                          placeholder={
                            mode === "signin"
                              ? "Your password"
                              : `At least ${PASSWORD_MIN_LENGTH} characters`
                          }
                          value={form.password}
                          onChange={(event) => update("password", event.target.value)}
                        />
                        {mode === "signup" &&
                          (form.password ? (
                            <PasswordStrength password={form.password} />
                          ) : (
                            <p className="text-[10px] leading-5 text-muted-foreground">
                              At least {PASSWORD_MIN_LENGTH} characters, including a letter and a
                              number.
                            </p>
                          ))}
                      </div>

                      {mode === "signup" && (
                        <>
                          <div className="space-y-1.5">
                            <Label htmlFor="auth-confirm" className="text-xs font-semibold">
                              Confirm password
                            </Label>
                            <PasswordInput
                              id="auth-confirm"
                              name="confirm-password"
                              autoComplete="new-password"
                              placeholder="Repeat your password"
                              value={form.confirm}
                              onChange={(event) => update("confirm", event.target.value)}
                            />
                          </div>
                        </>
                      )}
                    </>
                  )}

                  {formError && (
                    <div
                      role="alert"
                      aria-live="polite"
                      className="flex items-start gap-2 rounded-xl border border-destructive/25 bg-destructive/10 p-3 text-xs leading-5 text-destructive"
                    >
                      <CircleAlert className="mt-0.5 size-4 shrink-0" />
                      <div>
                        <span>{formError}</span>
                        {needsConfirmation && (
                          <button
                            type="button"
                            onClick={resendConfirmation}
                            disabled={!!busy}
                            className="mt-1 block font-semibold underline underline-offset-2 disabled:opacity-60"
                          >
                            {busy === "resend" ? "Sending..." : "Resend confirmation email"}
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  <Button
                    type="submit"
                    size="lg"
                    disabled={!!busy}
                    className="mt-1 h-12 w-full rounded-xl text-[0.92rem]"
                  >
                    {busy === "email" ? <Loader2 className="size-4 animate-spin" /> : null}
                    {busy === "email"
                      ? mode === "signin"
                        ? "Signing in..."
                        : mode === "signup"
                          ? "Creating account..."
                          : "Sending link..."
                      : mode === "signin"
                        ? "Sign in"
                        : mode === "signup"
                          ? "Create account"
                          : "Send reset link"}
                    {!busy && <ArrowRight className="ml-auto size-4" />}
                  </Button>
                </form>

                {mode === "forgot" ? (
                  <div className="mt-4 rounded-xl border border-border/60 bg-muted/40 p-3.5 text-[11px] leading-5 text-muted-foreground">
                    If an account exists for this address, the reset link will arrive shortly. Check
                    spam or promotions if you do not see it.
                  </div>
                ) : (
                  <>
                    <div className="my-5 flex items-center gap-3">
                      <span className="h-px flex-1 bg-border/70" />
                      <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground/70">
                        or
                      </span>
                      <span className="h-px flex-1 bg-border/70" />
                    </div>
                    <GoogleButton busy={busy === "google"} onClick={handleGoogle} />
                    {mode === "signup" && (
                      <p className="mt-3 text-center text-[10px] leading-5 text-muted-foreground">
                        Your vault stays private. You can export or delete your data at any time.
                      </p>
                    )}
                  </>
                )}

                <p className="mt-5 text-center text-xs text-muted-foreground">
                  {mode === "signin" ? (
                    <>
                      New to LinkVault?{" "}
                      <button
                        type="button"
                        onClick={() => chooseMode("signup")}
                        className="font-semibold text-primary transition-colors hover:text-primary/80"
                      >
                        Create an account
                      </button>
                    </>
                  ) : mode === "signup" ? (
                    <>
                      Already have an account?{" "}
                      <button
                        type="button"
                        onClick={() => chooseMode("signin")}
                        className="font-semibold text-primary transition-colors hover:text-primary/80"
                      >
                        Sign in
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => chooseMode("signin")}
                      className="inline-flex items-center gap-1.5 font-semibold text-primary transition-colors hover:text-primary/80"
                    >
                      <ArrowLeft className="size-3.5" /> Back to sign in
                    </button>
                  )}
                </p>
              </>
            )}

            <div className="mt-5 flex items-start gap-3 rounded-2xl border border-border/60 bg-muted/40 p-3.5 text-[11px] leading-6 text-muted-foreground">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" strokeWidth={1.75} />
              <p>
                Secure sign-in through Supabase. Your vault is private to your account, and public
                sharing is always opt-in.
              </p>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-2 xl:grid-cols-2">
              {[
                { icon: Bookmark, label: "Everything saved" },
                { icon: ClockIcon, label: "Ready when you are" },
                { icon: FolderClosed, label: "Organised by taste" },
                { icon: Command, label: "Command-K away" },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center gap-2 rounded-xl border border-border/50 bg-card/40 px-2.5 py-2"
                >
                  <span className="grid size-6 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                    <item.icon className="size-3" strokeWidth={1.75} />
                  </span>
                  <span className="truncate font-mono text-[9px] uppercase tracking-[0.1em] text-muted-foreground">
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        <motion.footer
          {...rise(reduce, 0.2)}
          className="relative flex items-center justify-between gap-4 border-t border-border/60 pt-4 font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground"
        >
          <span>&copy; {new Date().getFullYear()} LinkVault</span>
          <span className="inline-flex items-center gap-1.5">
            <LockKeyhole className="size-3" strokeWidth={1.75} /> Private by default
          </span>
        </motion.footer>
      </section>
    </main>
  );
}

function ClockIcon({ className, strokeWidth }: { className?: string; strokeWidth?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth ?? 1.75}
      className={className}
      aria-hidden
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
