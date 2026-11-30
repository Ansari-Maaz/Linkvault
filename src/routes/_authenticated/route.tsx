import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/shell/AppShell";
import { ProfileShareSync } from "@/components/profile/ProfileShareSync";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    // Dev only: VITE_DISABLE_AUTH=true skips the login redirect. If VITE_DEV_EMAIL and
    // VITE_DEV_PASSWORD are also set, we sign in with that account so RLS-protected data loads.
    // import.meta.env.DEV is false in production builds, so this can never ship enabled.
    const devBypass = import.meta.env.DEV && import.meta.env.VITE_DISABLE_AUTH === "true";
    if (devBypass) {
      const { data } = await supabase.auth.getSession();
      if (data.session?.user) return;
      const email = import.meta.env.VITE_DEV_EMAIL as string | undefined;
      const password = import.meta.env.VITE_DEV_PASSWORD as string | undefined;
      if (email && password) await supabase.auth.signInWithPassword({ email, password });
      return;
    }

    // getSession() only reads browser storage. Verify its token before rendering
    // the authenticated route group; database RLS remains the data boundary.
    const { data, error } = await supabase.auth.getClaims();
    if (!error && data?.claims?.sub) return;

    // Distinguish an absent session from a verification/network failure. The
    // latter should show the route error state instead of looping through /auth.
    const { data: sessionData } = await supabase.auth.getSession();
    if (sessionData.session) throw error ?? new Error("Could not verify your session.");

    throw redirect({ to: "/auth", search: { redirect: location.href } });
  },
  component: () => (
    <AppShell>
      <ProfileShareSync />
      <Outlet />
    </AppShell>
  ),
});
