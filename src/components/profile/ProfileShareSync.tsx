import { useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/lib/profile";
import { profileShareQuery, refreshProfileSnapshot } from "@/lib/profile-share";

/**
 * Keeps a fallback profile snapshot current while the database migration that
 * adds profiles.share_token is still pending. Once the column exists the
 * dialog uses the normal token and this component stays idle.
 */
export function ProfileShareSync() {
  const { user } = useAuth();
  const { data: profile } = useProfile(user);
  const qc = useQueryClient();
  const timer = useRef<number | undefined>(undefined);
  const { data: snapshot } = useQuery({
    ...profileShareQuery(profile?.id ?? null),
    enabled: !!profile?.id && !profile?.share_token,
  });

  useEffect(() => {
    if (!profile || profile.share_token || !snapshot?.token) return;
    let cancelled = false;

    const sync = async () => {
      if (cancelled) return;
      try {
        await refreshProfileSnapshot(profile, snapshot.token);
      } catch {
        /* Keep the last good snapshot; the next open retries. */
      }
    };

    void sync();
    const unsubscribe = qc.getQueryCache().subscribe((event) => {
      if (event.type !== "updated") return;
      const key = event.query.queryKey;
      if (key[0] !== "items" && key[0] !== "folders") return;
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => void sync(), 1200);
    });

    return () => {
      cancelled = true;
      window.clearTimeout(timer.current);
      unsubscribe();
    };
  }, [profile, qc, snapshot?.token]);

  return null;
}
