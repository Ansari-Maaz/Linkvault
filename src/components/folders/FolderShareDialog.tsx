import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Copy, ExternalLink, Loader2, Link2, Share2, ShieldOff, Users } from "lucide-react";
import { toast } from "sonner";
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
import { useProfile } from "@/lib/profile";
import { prettyFolderShareUrl, newShareToken } from "@/lib/share";
import { useInvalidateVault, type Folder } from "@/lib/vault";

export function FolderShareDialog({
  folder,
  open,
  onOpenChange,
}: {
  folder: Folder | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { user } = useAuth();
  const { data: profile } = useProfile(user);
  const invalidate = useInvalidateVault();
  const [token, setToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const autoCreate = useRef(true);
  const requesting = useRef<string | null>(null);

  useEffect(() => {
    if (!open || !folder) return;
    setToken(folder.share_token);
    setError("");
    setCopied(false);
    autoCreate.current = true;
    requesting.current = null;
  }, [open, folder]);

  const createLink = useCallback(
    async (quiet = false) => {
      if (!folder) return;
      setBusy(true);
      setError("");
      const next = newShareToken();
      const { error: updateError } = await supabase
        .from("folders")
        .update({ share_token: next })
        .eq("id", folder.id);
      setBusy(false);
      if (updateError) {
        setError(updateError.message);
        requesting.current = null;
        if (!quiet) toast.error(updateError.message);
        return;
      }
      setToken(next);
      invalidate();
      if (!quiet) toast.success("Share link ready");
    },
    [folder, invalidate],
  );

  useEffect(() => {
    if (!open || !folder || token || folder.share_token || busy || !autoCreate.current) return;
    if (requesting.current === folder.id) return;
    requesting.current = folder.id;
    void createLink(true);
  }, [open, folder, token, busy, createLink]);

  const handle = profile?.name || user?.email?.split("@")[0] || "vault";
  const url = folder && token ? prettyFolderShareUrl(token, { handle, folder: folder.name }) : "";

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
        await navigator.share({ title: `${folder?.name ?? "Folder"} — LinkVault`, url });
      } catch {
        /* dismissed */
      }
    } else {
      await copy();
    }
  }

  async function revoke() {
    if (!folder) return;
    if (
      !window.confirm(`Turn off sharing for “${folder.name}”? The current link will stop working.`)
    )
      return;
    autoCreate.current = false;
    const { error: updateError } = await supabase
      .from("folders")
      .update({ share_token: null })
      .eq("id", folder.id);
    if (updateError) return toast.error(updateError.message);
    setToken(null);
    invalidate();
    toast.success("Sharing turned off");
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-1.5rem)] max-w-lg overflow-hidden p-0 max-sm:max-h-[calc(100dvh-1.5rem)]">
        <DialogHeader className="border-b px-5 py-4 text-left">
          <DialogTitle className="flex items-center gap-2">
            <Share2 className="size-4 text-primary" /> Share folder
          </DialogTitle>
          <DialogDescription>
            Send a read-only view of this folder and everything inside it.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 overflow-y-auto px-5 py-5">
          {folder && (
            <div className="flex items-center gap-3 rounded-2xl border border-border/70 bg-card/60 p-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-primary/20 to-aurora-3/10 text-primary">
                <Link2 className="size-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate font-medium">{folder.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {folder.description || "Shared folder"}
                </p>
              </div>
              <Users className="ml-auto size-4 shrink-0 text-muted-foreground" />
            </div>
          )}

          {busy && !url ? (
            <div className="flex items-center gap-2 rounded-xl border border-border/70 bg-background/50 px-4 py-3 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin text-primary" /> Creating your share link…
            </div>
          ) : url ? (
            <div className="space-y-2">
              <label
                htmlFor="folder-share-url"
                className="text-xs font-medium text-muted-foreground"
              >
                Public link
              </label>
              <div className="flex gap-2">
                <Input
                  id="folder-share-url"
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
                  aria-label="Copy share link"
                >
                  {copied ? <Check className="text-success" /> : <Copy />}
                </Button>
              </div>
              <p className="text-xs leading-5 text-muted-foreground">
                Anyone with this link can view the folder and its items. They can't edit anything or
                see the rest of your vault.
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
                Create a link to share this folder read-only.
              </p>
              <Button type="button" onClick={() => void createLink()}>
                <Link2 /> Create share link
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
            >
              <ShieldOff /> Stop sharing
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
