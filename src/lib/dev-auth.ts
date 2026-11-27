import type { User } from "@supabase/supabase-js";

/**
 * Dev-only auth bypass.
 *
 * Enabled by `VITE_DISABLE_AUTH=true` in .env. `import.meta.env.DEV` is false in
 * production builds, so this can never be enabled in a shipped bundle.
 */
export const isDevAuthBypass = import.meta.env.DEV && import.meta.env.VITE_DISABLE_AUTH === "true";

/** Stand-in user so user-dependent UI (profile, greeting, queries) works without signing in. */
export const devUser = {
  id: "00000000-0000-4000-8000-000000000001",
  aud: "authenticated",
  role: "authenticated",
  email: "dev@localhost",
  email_confirmed_at: new Date().toISOString(),
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  last_sign_in_at: new Date().toISOString(),
  app_metadata: { provider: "email", providers: ["email"] },
  user_metadata: { full_name: "Dev User" },
  identities: [],
  is_anonymous: false,
  factors: [],
} as unknown as User;
