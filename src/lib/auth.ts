export const PASSWORD_MIN_LENGTH = 12;

/** Trim and normalize an email before sending it to Supabase. */
export function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

export function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

/**
 * Only allow same-origin paths. This prevents an open redirect through the
 * `redirect` query parameter used after sign-in.
 */
export function safeNextPath(value: unknown): string {
  if (typeof value !== "string") return "/";
  const next = value.trim();
  if (!next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return "/";
  if (next === "/auth" || next.startsWith("/auth?") || next.startsWith("/auth/")) return "/";
  if (
    next === "/reset-password" ||
    next.startsWith("/reset-password?") ||
    next.startsWith("/reset-password/")
  )
    return "/";
  return next;
}

export function authRedirectUrl(
  path: "/auth" | "/reset-password",
  options: { next?: string; verified?: boolean; mode?: "signup" } = {},
) {
  const url = new URL(path, window.location.origin);
  const next = safeNextPath(options.next);
  if (options.verified) url.searchParams.set("verified", "1");
  if (options.mode) url.searchParams.set("mode", options.mode);
  if (next !== "/") url.searchParams.set("redirect", next);
  return url.toString();
}

export function passwordProblem(password: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `Use at least ${PASSWORD_MIN_LENGTH} characters.`;
  }
  if (!/[A-Za-z]/.test(password)) return "Include at least one letter.";
  if (!/[0-9]/.test(password)) return "Include at least one number.";
  return null;
}

export type PasswordStrength = {
  score: 0 | 1 | 2;
  label: "Very weak" | "Weak" | "Strong";
  hint: string;
};

/** A lightweight, local estimate that mirrors the signup requirements. */
export function passwordStrength(password: string): PasswordStrength {
  const hasLetter = /[A-Za-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);

  if (password.length < PASSWORD_MIN_LENGTH || !hasLetter || !hasNumber) {
    return {
      score: 0,
      label: "Very weak",
      hint: `Use at least ${PASSWORD_MIN_LENGTH} characters, including a letter and a number.`,
    };
  }

  if (password.length >= 12 && hasSymbol) {
    return {
      score: 2,
      label: "Strong",
      hint: "That password is hard to guess. Keep it somewhere safe.",
    };
  }

  return {
    score: 1,
    label: "Weak",
    hint: "Add more characters or a symbol to make it stronger.",
  };
}

export function authErrorMessage(error: unknown): string {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "Something went wrong. Please try again.";
  const normalized = message.toLowerCase();

  if (normalized.includes("invalid login credentials")) {
    return "Email or password is incorrect.";
  }
  if (normalized.includes("email not confirmed")) {
    return "Confirm your email first. Check your inbox, or resend the confirmation below.";
  }
  if (
    normalized.includes("user already registered") ||
    normalized.includes("already been registered")
  ) {
    return "An account with this email already exists. Sign in instead.";
  }
  if (normalized.includes("password should be at least")) {
    return `That password is too short. Use at least ${PASSWORD_MIN_LENGTH} characters.`;
  }
  if (normalized.includes("rate limit") || normalized.includes("only request this after")) {
    return "Too many attempts. Wait a moment, then try again.";
  }
  if (
    normalized.includes("provider is not enabled") ||
    normalized.includes("missing oauth secret") ||
    normalized.includes("unsupported provider")
  ) {
    return "Google sign-in is not configured yet. Add a Google client ID and secret in Supabase, or use email and password.";
  }
  if (normalized.includes("signups not allowed")) {
    return "New account sign-ups are currently disabled.";
  }
  if (normalized.includes("already confirmed")) {
    return "That email is already confirmed. Sign in instead.";
  }
  if (normalized.includes("should be different from the old password")) {
    return "Choose a password you have not used before.";
  }
  if (normalized.includes("unable to validate email") || normalized.includes("invalid email")) {
    return "Enter a valid email address.";
  }
  if (normalized.includes("failed to fetch") || normalized.includes("networkerror")) {
    return "Cannot reach the authentication service. Check your connection and try again.";
  }
  if (normalized.includes("email link is invalid or has expired")) {
    return "That link is invalid or has expired. Request a new one.";
  }

  return message;
}
