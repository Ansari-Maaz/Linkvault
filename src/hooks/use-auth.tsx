import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { devUser, isDevAuthBypass } from "@/lib/dev-auth";

type AuthCtx = {
  user: User | null;
  session: Session | null;
  loading: boolean;
  recovery: boolean;
  clearRecovery: () => void;
  signOut: () => Promise<void>;
};
const Ctx = createContext<AuthCtx>({
  user: null,
  session: null,
  loading: true,
  recovery: false,
  clearRecovery: () => {},
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [recovery, setRecovery] = useState(false);
  const qc = useQueryClient();

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      setLoading(false);
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
      if (event === "SIGNED_OUT") {
        setRecovery(false);
        qc.clear();
      }
    });
    supabase.auth
      .getSession()
      .then(({ data }) => {
        setSession(data.session);
        setLoading(false);
      })
      .catch(() => setLoading(false));
    return () => data.subscription.unsubscribe();
  }, [qc]);

  return (
    <Ctx.Provider
      value={{
        session,
        // Use the real user when signed in; otherwise fall back to the dev stand-in.
        user: session?.user ?? (isDevAuthBypass ? devUser : null),
        loading,
        recovery,
        clearRecovery: () => setRecovery(false),
        signOut: async () => {
          await supabase.auth.signOut();
        },
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
