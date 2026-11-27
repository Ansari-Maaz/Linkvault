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
    const { data, error } = await supabase.auth.getSession();
    if (!error && data.session?.user) return;
    if (devBypass) {
      const email = import.meta.env.VITE_DEV_EMAIL as string | undefined;
      const password = import.meta.env.VITE_DEV_PASSWORD as string | undefined;
      if (email && password) await supabase.auth.signInWithPassword({ email, password });
      return;
    }
    throw redirect({ to: "/auth", search: { redirect: location.href } });
  },
  component: () => (
    <AppShell>
      <ProfileShareSync />
      <Outlet />
    </AppShell>
  ),
});
