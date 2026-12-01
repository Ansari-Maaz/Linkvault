import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, CircleAlert, KeyRound, Loader2, LockKeyhole, ShieldCheck } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { PasswordStrength } from "@/components/auth/PasswordStrength";
import { Logo, LogoMark } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { authErrorMessage, passwordProblem, PASSWORD_MIN_LENGTH } from "@/lib/auth";
import { absoluteUrl } from "@/lib/site";
import { toast } from "sonner";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Reset password — LinkVault" },
      { name: "description", content: "Choose a new password for your LinkVault account." },
      { property: "og:title", content: "Reset password — LinkVault" },
      { property: "og:description", content: "Choose a new password for your LinkVault account." },
      { property: "og:url", content: absoluteUrl("/reset-password") },
    ],
    links: [{ rel: "canonical", href: absoluteUrl("/reset-password") }],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const { recovery, session, loading, user, clearRecovery } = useAuth();
  const [checking, setChecking] = useState(true);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (loading) return;

    if (recovery && session) {
      setChecking(false);
      window.history.replaceState(null, "", "/reset-password");
      return;
    }

    // Supabase reads the recovery token from the URL before the page settles.
    // Give that handshake a moment, then show the expired-link state.
    const timer = window.setTimeout(() => setChecking(false), 900);
    return () => window.clearTimeout(timer);
  }, [loading, recovery, session]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError(null);

    const problem = passwordProblem(password);
    if (problem) {
      setError(problem);
      return;
    }
    if (password !== confirm) {
      setError("Those passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      await supabase.auth.signOut({ scope: "others" }).catch(() => undefined);
      clearRecovery();
      toast.success("Password updated. You are signed in.");
      navigate({ to: "/dashboard", replace: true });
    } catch (submitError) {
      setError(authErrorMessage(submitError));
    } finally {
      setBusy(false);
    }
  }

  if (loading || checking) {
    return (
      <main className="grid min-h-dvh place-items-center bg-background text-foreground">
        <div className="flex flex-col items-center gap-4">
          <LogoMark className="size-10 animate-pulse" />
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            Checking your reset link
          </span>
        </div>
      </main>
    );
  }

  const ready = recovery && session;

  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden bg-background px-6 py-10 text-foreground">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-[-18rem] size-[36rem] -translate-x-1/2 rounded-full bg-primary/10 blur-[120px]" />
        <div className="absolute bottom-[-16rem] right-[-10rem] size-[32rem] rounded-full bg-aurora-3/10 blur-[120px]" />
      </div>

      <div className="relative w-full max-w-[440px]">
        <div className="mb-7 flex items-center justify-between">
          <Link to="/" aria-label="LinkVault home">
            <Logo />
          </Link>
          <Link
            to="/auth"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" /> Sign in
          </Link>
        </div>

        <div className="halo glass-strong rounded-[28px] border border-border/70 p-7 shadow-lift sm:p-9">
          <span className="grid size-12 place-items-center rounded-2xl border border-primary/20 bg-primary/10 text-primary shadow-ember">
            <KeyRound className="size-6" strokeWidth={1.75} />
          </span>

          {ready ? (
            <>
              <p className="mt-5 font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-primary">
                Almost there
              </p>
              <h1 className="mt-3 font-display text-[2.3rem] font-semibold leading-[0.98] tracking-[-0.045em] text-balance">
                Choose a new
                <br />
                password.
              </h1>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">
                {user?.email ? (
                  <>
                    Setting a new password for{" "}
                    <span className="font-medium text-foreground">{user.email}</span>.
                  </>
                ) : (
                  "Set a new password and your vault will be ready."
                )}
              </p>

              <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
                <div className="space-y-1.5">
                  <Label htmlFor="new-password" className="text-xs font-semibold">
                    New password
                  </Label>
                  <PasswordInput
                    id="new-password"
                    name="new-password"
                    autoComplete="new-password"
                    placeholder={`At least ${PASSWORD_MIN_LENGTH} characters`}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                  {password ? (
                    <PasswordStrength password={password} />
                  ) : (
                    <p className="text-[10px] leading-5 text-muted-foreground">
                      Use at least {PASSWORD_MIN_LENGTH} characters, including a letter and a
                      number.
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="confirm-password" className="text-xs font-semibold">
                    Confirm password
                  </Label>
                  <PasswordInput
                    id="confirm-password"
                    name="confirm-password"
                    autoComplete="new-password"
                    placeholder="Repeat your new password"
                    value={confirm}
                    onChange={(event) => setConfirm(event.target.value)}
                  />
                </div>

                {error && (
                  <div
                    role="alert"
                    aria-live="polite"
                    className="flex items-start gap-2 rounded-xl border border-destructive/25 bg-destructive/10 p-3 text-xs leading-5 text-destructive"
                  >
                    <CircleAlert className="mt-0.5 size-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <Button type="submit" size="lg" disabled={busy} className="h-12 w-full rounded-xl">
                  {busy ? <Loader2 className="size-4 animate-spin" /> : null}
                  {busy ? "Updating password..." : "Update password"}
                </Button>
              </form>

              <div className="mt-5 flex items-start gap-3 rounded-2xl border border-border/60 bg-muted/40 p-3.5 text-[11px] leading-6 text-muted-foreground">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" strokeWidth={1.75} />
                <p>Your other sessions will be signed out after the password changes.</p>
              </div>
            </>
          ) : (
            <>
              <p className="mt-5 font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-primary">
                Link expired
              </p>
              <h1 className="mt-3 font-display text-[2.3rem] font-semibold leading-[0.98] tracking-[-0.045em] text-balance">
                This reset link
                <br />
                is no longer valid.
              </h1>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">
                Reset links are single-use and expire after a while. Request a fresh link and try
                again.
              </p>
              <Button asChild size="lg" className="mt-6 h-12 w-full rounded-xl">
                <Link to="/auth" search={{ mode: "forgot" }}>
                  Request a new link
                </Link>
              </Button>
              <Link
                to="/auth"
                className="mt-4 flex items-center justify-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                <ArrowLeft className="size-3.5" /> Back to sign in
              </Link>
            </>
          )}
        </div>

        <p className="mt-6 flex items-center justify-center gap-1.5 text-center font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
          <LockKeyhole className="size-3" strokeWidth={1.75} /> Private by default
        </p>
      </div>
    </main>
  );
}
