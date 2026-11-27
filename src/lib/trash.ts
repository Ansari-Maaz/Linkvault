import { supabase } from "@/integrations/supabase/client";

export const TRASH_RETENTION_DAYS = 15;

export function trashExpiresAt(deletedAt: string | null | undefined) {
  if (!deletedAt) return null;
  const expires = new Date(deletedAt);
  if (Number.isNaN(expires.getTime())) return null;
  expires.setDate(expires.getDate() + TRASH_RETENTION_DAYS);
  return expires;
}

export function trashDaysLeft(deletedAt: string | null | undefined) {
  const expires = trashExpiresAt(deletedAt);
  if (!expires) return null;
  return Math.max(0, Math.ceil((expires.getTime() - Date.now()) / 86_400_000));
}

let purgeInFlight: Promise<number> | null = null;

/**
 * Client-side safety net for deleted items older than the 15-day retention
 * window. RLS scopes the delete to the signed-in vault; the database also runs
 * the same cleanup on a schedule.
 */
export function purgeExpiredTrash(): Promise<number> {
  if (purgeInFlight) return purgeInFlight;
  const cutoff = new Date(Date.now() - TRASH_RETENTION_DAYS * 86_400_000).toISOString();
  const task = (async () => {
    const { data, error } = await supabase
      .from("items")
      .delete()
      .not("deleted_at", "is", null)
      .lt("deleted_at", cutoff)
      .select("id");
    if (error) throw error;
    return data?.length ?? 0;
  })().finally(() => {
    purgeInFlight = null;
  });
  purgeInFlight = task;
  return task;
}
