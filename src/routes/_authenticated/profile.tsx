import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronRight, LogOut, MoonStar, Settings, Share2, Trash2, UserRound } from "lucide-react";
import { PageHeader, ThemeToggle } from "@/components/shell/AppShell";
import { ProfileSection } from "@/components/settings/ProfileSection";
import { ProfileShareDialog } from "@/components/profile/ProfileShareDialog";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { isDevAuthBypass } from "@/lib/dev-auth";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [
      { title: "Profile — LinkVault" },
      { name: "description", content: "Your LinkVault profile and account details." },
      { property: "og:title", content: "Profile — LinkVault" },
      { property: "og:description", content: "Your LinkVault profile and account details." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [shareOpen, setShareOpen] = useState(false);
  return (
    <>
      <PageHeader
        title="Profile"
        description="How you appear in LinkVault, and your account."
        icon={UserRound}
        actions={
          <Button variant="outline" onClick={() => setShareOpen(true)}>
            <Share2 /> Share profile
          </Button>
        }
      />
      <div className="max-w-2xl space-y-4">
        <section className="relative overflow-hidden rounded-3xl border border-border/70 bg-card/60 p-5 shadow-card backdrop-blur-sm sm:p-6">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent"
          />
          <ProfileSection />
        </section>
        <section className="divide-y divide-border/60 overflow-hidden rounded-3xl border border-border/70 bg-card/60 shadow-card backdrop-blur-sm">
          <div className="flex items-center gap-3 px-5 py-4 text-sm">
            <span className="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary">
              <MoonStar className="size-4" />
            </span>
            <span className="flex-1 font-medium">Light / dark theme</span>
            <ThemeToggle />
          </div>
          <Link
            to="/settings"
            className="group flex items-center gap-3 px-5 py-4 text-sm transition-colors hover:bg-accent/40"
          >
            <span className="grid size-8 place-items-center rounded-lg bg-muted/70 text-muted-foreground transition-colors group-hover:text-primary">
              <Settings className="size-4" />
            </span>
            <span className="flex-1 font-medium">Settings & export</span>
            <ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
          </Link>
          <Link
            to="/trash"
            className="group flex items-center gap-3 px-5 py-4 text-sm transition-colors hover:bg-accent/40"
          >
            <span className="grid size-8 place-items-center rounded-lg bg-muted/70 text-muted-foreground transition-colors group-hover:text-primary">
              <Trash2 className="size-4" />
            </span>
            <span className="flex-1 font-medium">Trash</span>
            <ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
          </Link>
          {!isDevAuthBypass && (
            <button
              className="flex w-full items-center gap-3 px-5 py-4 text-left text-sm text-destructive transition-colors hover:bg-destructive/10"
              onClick={async () => {
                await qc.cancelQueries();
                qc.clear();
                await supabase.auth.signOut();
                navigate({ to: "/auth", replace: true });
              }}
            >
              <span className="grid size-8 place-items-center rounded-lg bg-destructive/10">
                <LogOut className="size-4" />
              </span>{" "}
              <span className="flex-1 font-medium">Sign out</span>
            </button>
          )}
        </section>
      </div>
      <ProfileShareDialog open={shareOpen} onOpenChange={setShareOpen} />
    </>
  );
}
