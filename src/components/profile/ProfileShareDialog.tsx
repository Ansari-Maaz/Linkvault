import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, ExternalLink, Loader2, Share2, ShieldOff, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { profileQuery, useProfile, type Profile } from "@/lib/profile";
import {
  deleteProfileSnapshot,
  profileShareQuery,
  refreshProfileSnapshot,
  saveProfileSnapshot,
} from "@/lib/profile-share";
import { newShareToken, profileShareUrl } from "@/lib/share";

type ShareMode = "db" | "snapshot";

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

function missingShareColumn(message: string) {
  return /share_token|42703|could not find the .* column|column .* does not exist/i.test(message);
}

export function ProfileShareDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { user } = useAuth();
  const { data: profile, isLoading } = useProfile(user);
  const qc = useQueryClient();
  const [token, setToken] = useState<string | null>(null);
  const [mode, setMode] = useState<ShareMode | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const initialized = useRef(false);

  // Older hosted databases do not have profiles.share_token yet. The existing
  // folders.share_token column gives us a safe public token in the meantime, and
  // the snapshot lives in a reserved folder hidden from every folder query.
  const { data: snapshotLink, isLoading: snapshotLoading } = useQuery({
    ...profileShareQuery(profile?.id ?? null),
    enabled: !!profile?.id && !profile?.share_token,
  });

  useEffect(() => {
    if (!open) {
      initialized.current = false;
      setToken(null);
      setMode(null);
      setError("");
      setCopied(false);
    }
  }, [open]);

  const createLink = useCallback(
    async (quiet = false) => {
      if (!profile || !user) return;
      setBusy(true);
      setError("");
      const next = newShareToken();
      // Upsert, not update: a brand-new account may not have a profiles row yet.
      // Updating zero rows would silently fall back to the deprecated snapshot.
      const { data: updated, error: updateError } = await supabase
        .from("profiles")
        .upsert({ id: profile.id, share_token: next }, { onConflict: "id" })
        .select("id")
        .maybeSingle();

      if (!updateError && updated) {
        setBusy(false);
        setToken(next);
        setMode("db");
        qc.setQueryData<Profile>(profileQuery(user).queryKey, (old) =>
          old ? { ...old, share_token: next } : old,
        );
        if (!quiet) toast.success("Profile share link ready");
        return;
      }

      if (updateError && !missingShareColumn(updateError.message)) {
        setBusy(false);
        const message = updateError.message;
        setError(message);
        if (!quiet) toast.error(message);
        return;
      }

      try {
        const result = await saveProfileSnapshot(profile);
        setToken(result.token);
        setMode("snapshot");
        await qc.invalidateQueries({ queryKey: ["profile-share", profile.id] });
        if (!quiet) toast.success("Profile share link ready");
      } catch (fallbackError) {
        const message = errorMessage(fallbackError);
        setError(message);
        if (!quiet) toast.error(message);
      } finally {
        setBusy(false);
      }
    },
    [profile, qc, user],
  );

  useEffect(() => {
    if (!open || !profile || initialized.current || snapshotLoading) return;
    initialized.current = true;
    const dbToken = profile.share_token ?? null;
    const snapshotToken = snapshotLink?.token ?? null;
    setError("");
    setCopied(false);

    if (dbToken) {
      setToken(dbToken);
      setMode("db");
      return;
    }
    if (snapshotToken) {
      // Migrate old snapshot links onto profiles.share_token. The token stays
      // the same, so an already-shared URL keeps working, and the reserved
      // snapshot folder can be removed.
      void (async () => {
        const { data: migrated, error: migrateError } = await supabase
          .from("profiles")
          .upsert({ id: profile.id, share_token: snapshotToken }, { onConflict: "id" })
          .select("id")
          .maybeSingle();

        if (!migrateError && migrated) {
          setToken(snapshotToken);
          setMode("db");
          qc.setQueryData<Profile>(profileQuery(user!).queryKey, (old) =>
            old ? { ...old, share_token: snapshotToken } : old,
          );
          try {
            await deleteProfileSnapshot(profile.id);
            await qc.invalidateQueries({ queryKey: ["folders"] });
          } catch {
            /* The hidden folder is filtered out; leaving it is harmless. */
          }
          return;
        }

        setToken(snapshotToken);
        setMode("snapshot");
        try {
          const refreshed = await refreshProfileSnapshot(profile, snapshotToken);
          if (!refreshed) await saveProfileSnapshot(profile, snapshotToken);
        } catch {
          /* The existing snapshot still works; refresh again on the next open. */
        }
      })();
      return;
    }
    void createLink(true);
  }, [open, profile, snapshotLink, snapshotLoading, createLink]);

  const url = token ? profileShareUrl(token, { handle: profile?.name ?? "vault" }) : "";

  async function copy() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Share link copied");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Couldn't copy the link");
    }
  }

  async function share() {
    if (!url) return;
    if (navigator.share) {
      try {
        await navigator.share({ title: `${profile?.name ?? "My profile"} — LinkVault`, url });
      } catch {
        /* dismissed */
      }
    } else {
      await copy();
    }
  }

  async function revoke() {
    if (!profile) return;
    if (!window.confirm("Turn off profile sharing? The current link will stop working.")) return;
    setBusy(true);
    let failure = "";

    if (mode === "db") {
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ share_token: null })
        .eq("id", profile.id);
      if (updateError && !missingShareColumn(updateError.message)) failure = updateError.message;
    }

    try {
      await deleteProfileSnapshot(profile.id);
    } catch (deleteError) {
      if (!failure) failure = errorMessage(deleteError);
    }

    setBusy(false);
    if (failure) {
      setError(failure);
      toast.error(failure);
      return;
    }

    setToken(null);
    setMode(null);
    qc.setQueryData<Profile>(profileQuery(user).queryKey, (old) =>
      old ? { ...old, share_token: null } : old,
    );
    qc.setQueryData(profileShareQuery(profile.id).queryKey, null);
    toast.success("Profile sharing turned off");
    onOpenChange(false);
  }

  const initial = (profile?.name ?? "LinkVault").trim().charAt(0).toUpperCase() || "L";
  const loading = isLoading || (snapshotLoading && !profile?.share_token);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-1.5rem)] max-w-lg overflow-hidden p-0 max-sm:max-h-[calc(100dvh-1.5rem)]">
        <DialogHeader className="border-b px-5 py-4 text-left">
          <DialogTitle className="flex items-center gap-2">
            <Share2 className="size-4 text-primary" /> Share profile
          </DialogTitle>
          <DialogDescription>
            Let anyone with the link browse your profile, every folder and every saved link.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 overflow-y-auto px-5 py-5">
          {profile && (
            <div className="flex items-center gap-3 rounded-2xl border border-border/70 bg-card/60 p-3">
              <Avatar className="size-11 border border-border/70">
                {profile.avatarSrc && (
                  <AvatarImage
                    src={profile.avatarSrc}
                    alt={profile.name}
                    className="object-cover"
                  />
                )}
                <AvatarFallback className="bg-primary/15 text-sm font-semibold text-primary">
                  {initial}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate font-medium">{profile.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {profile.headline || "Your whole vault, in one link"}
                </p>
              </div>
              <UserRound className="ml-auto size-4 shrink-0 text-muted-foreground" />
            </div>
          )}

          {loading || (busy && !url) ? (
            <div className="flex items-center gap-2 rounded-xl border border-border/70 bg-background/50 px-4 py-3 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin text-primary" />
              {loading ? "Loading your profile…" : "Creating your share link…"}
            </div>
          ) : url ? (
            <div className="space-y-2">
              <label
                htmlFor="profile-share-url"
                className="text-xs font-medium text-muted-foreground"
              >
                Public profile link
              </label>
              <div className="flex gap-2">
                <Input
                  id="profile-share-url"
                  readOnly
                  value={url}
                  onFocus={(e) => e.currentTarget.select()}
                  className="h-11 min-w-0 font-mono text-xs"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-11 shrink-0"
                  onClick={copy}
                  aria-label="Copy profile share link"
                >
                  {copied ? <Check className="text-success" /> : <Copy />}
                </Button>
              </div>
              <p className="text-xs leading-5 text-muted-foreground">
                Anyone with this link can see your profile, all folders and every saved link, but
                they can't edit anything or see items in your trash.
              </p>
            </div>
          ) : error ? (
            <div className="space-y-2 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
              <p className="text-sm text-destructive">{error}</p>
              <Button type="button" size="sm" variant="outline" onClick={() => void createLink()}>
                Try again
              </Button>
            </div>
          ) : (
            <div className="space-y-3 rounded-xl border border-border/70 bg-background/50 p-4">
              <p className="text-sm text-muted-foreground">
                Create a public link to share your whole vault read-only.
              </p>
              <Button type="button" onClick={() => void createLink()}>
                <Share2 /> Create profile link
              </Button>
            </div>
          )}

          {url && (
            <div className="flex flex-wrap gap-2">
              <Button type="button" onClick={copy}>
                {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy link"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => window.open(url, "_blank", "noopener,noreferrer")}
              >
                <ExternalLink /> Preview
              </Button>
              {typeof navigator !== "undefined" && "share" in navigator && (
                <Button type="button" variant="outline" onClick={share}>
                  <Share2 /> Share…
                </Button>
              )}
            </div>
          )}
        </div>

        {token && (
          <DialogFooter className="border-t px-5 py-3.5">
            <Button
              type="button"
              variant="ghost"
              className="text-destructive hover:text-destructive"
              onClick={revoke}
              disabled={busy}
            >
              <ShieldOff /> Stop sharing
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
