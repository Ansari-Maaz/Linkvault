import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Check,
  ChevronDown,
  Download,
  FileDown,
  FileJson,
  FileSpreadsheet,
  FileText,
  LayoutGrid,
  Loader2,
  List,
  Monitor,
  RotateCcw,
  Rows3,
  Moon,
  Settings,
  Sun,
  Trash2,
  Upload,
} from "lucide-react";
import { PageHeader } from "@/components/shell/AppShell";
import { useTheme } from "@/hooks/use-theme";
import { useDesign } from "@/hooks/use-design";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { useInvalidateVault } from "@/lib/vault";
import { parseVaultFile } from "@/lib/files";
import { downloadItemsPdf } from "@/lib/pdf-export";
import { PALETTES, getPalette } from "@/lib/design-presets";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useViewMode } from "@/components/items/ItemsView";
import { deleteMyAccount } from "@/lib/account.functions";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ImportDialog } from "@/components/settings/ImportDialog";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [
      { title: "Settings — LinkVault" },
      { name: "description", content: "Appearance, import, export and data settings." },
      { property: "og:title", content: "Settings — LinkVault" },
      { property: "og:description", content: "Appearance, import, export and data settings." },
    ],
  }),
  component: Page,
});

function download(name: string, text: string, type: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

function Section({
  title,
  kicker,
  children,
}: {
  title: string;
  kicker?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-border/70 bg-card/60 p-5 shadow-card backdrop-blur-sm sm:p-6">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-primary/35 to-transparent"
      />
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2 className="font-display text-lg font-semibold tracking-tight">{title}</h2>
        {kicker && (
          <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
            {kicker}
          </span>
        )}
      </div>
      {children}
    </section>
  );
}

function PaletteSwatch({ colors, className }: { colors: readonly string[]; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 grid-cols-2 overflow-hidden rounded-xl border border-border/60 bg-card",
        className,
      )}
    >
      {colors.map((color, index) => (
        <span key={color + index} style={{ backgroundColor: color }} />
      ))}
    </span>
  );
}

function PalettePicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const active = getPalette(value);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="group flex w-full items-center gap-3 rounded-2xl border border-border/70 bg-background/40 p-3 text-left transition-all duration-300 hover:border-primary/30 hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 data-[state=open]:border-primary/40 data-[state=open]:bg-card"
        >
          <PaletteSwatch colors={active.swatch} className="size-10" />
          <span className="min-w-0 flex-1">
            <span className="block font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
              Colour palette
            </span>
            <span className="mt-0.5 flex min-w-0 items-baseline gap-x-2">
              <span className="shrink-0 text-sm font-semibold text-foreground">{active.name}</span>
              <span className="truncate text-[11px] text-muted-foreground">{active.tagline}</span>
            </span>
          </span>
          <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        sideOffset={6}
        className="w-[var(--radix-dropdown-menu-trigger-width)] rounded-2xl border-border/70 bg-popover/95 p-1.5 shadow-card backdrop-blur-xl"
      >
        <DropdownMenuLabel className="px-2.5 pb-1.5 pt-1 font-mono text-[9px] font-normal uppercase tracking-[0.16em] text-muted-foreground">
          Choose a palette
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
          {PALETTES.map((palette) => (
            <DropdownMenuRadioItem
              key={palette.id}
              value={palette.id}
              className="gap-3 rounded-xl py-2 pl-8 pr-2.5 data-[state=checked]:bg-primary/10"
            >
              <PaletteSwatch colors={palette.swatch} className="size-8 rounded-lg" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-semibold leading-4">
                  {palette.name}
                </span>
                <span className="mt-0.5 block truncate text-[10px] leading-3 text-muted-foreground">
                  {palette.tagline}
                </span>
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Page() {
  const { mode, setMode } = useTheme();
  const { palette, setPalette, reset } = useDesign();
  const invalidate = useInvalidateVault();
  const [view, setView] = useViewMode();
  const [exportingPdf, setExportingPdf] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);
  const [deleteAccountConfirmation, setDeleteAccountConfirmation] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);

  async function permanentlyDeleteAccount() {
    if (deletingAccount || deleteAccountConfirmation !== "DELETE") return;
    setDeletingAccount(true);

    try {
      await deleteMyAccount();
      await supabase.auth.signOut({ scope: "local" });
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith("lv-")) localStorage.removeItem(key);
      }
      toast.success("Your account and LinkVault data have been deleted.");
      window.location.replace("/auth");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Couldn't delete your account. Try again.",
      );
      setDeletingAccount(false);
    }
  }

  async function exportAs(fmt: "json" | "csv" | "md" | "pdf") {
    const { data: items } = await supabase
      .from("items")
      .select("*, item_tags(tags(name)), folders(name)")
      .is("deleted_at", null);
    const rows = (items ?? []).map((i) => ({
      title: i.title,
      url: i.url,
      kind: i.kind,
      description: i.description,
      content: i.content,
      folder: (i.folders as { name: string } | null)?.name ?? "",
      tags: (i.item_tags as { tags: { name: string } | null }[])
        .map((t) => t.tags?.name)
        .join(", "),
      favorite: i.is_favorite,
      pinned: i.is_pinned,
      saved: i.created_at,
    }));
    const stamp = new Date().toISOString().slice(0, 10);
    if (fmt === "json")
      download(`linkvault-${stamp}.json`, JSON.stringify(rows, null, 2), "application/json");
    else if (fmt === "csv") {
      const cols = Object.keys(rows[0] ?? { title: "" });
      const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
      download(
        `linkvault-${stamp}.csv`,
        [
          cols.join(","),
          ...rows.map((r) => cols.map((c) => esc((r as Record<string, unknown>)[c])).join(",")),
        ].join("\n"),
        "text/csv",
      );
    } else if (fmt === "pdf") {
      setExportingPdf(true);
      try {
        await downloadItemsPdf(
          rows.map((r) => {
            const file = parseVaultFile(r.content);
            const raw = r.url || file?.url || null;
            const url = raw
              ? raw.startsWith("/")
                ? new URL(raw, window.location.origin).toString()
                : raw
              : null;
            return { title: r.title, description: r.description, url };
          }),
        );
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Couldn't build the PDF");
        return;
      } finally {
        setExportingPdf(false);
      }
    } else {
      const md =
        `# LinkVault export — ${stamp}\n\n` +
        rows
          .map(
            (r) =>
              `- [${r.title}](${r.url ?? ""})${r.folder ? ` · ${r.folder}` : ""}${
                r.tags
                  ? ` · ${r.tags
                      .split(", ")
                      .map((t) => "#" + t)
                      .join(" ")}`
                  : ""
              }${r.description ? `\n  ${r.description}` : ""}`,
          )
          .join("\n");
      download(`linkvault-${stamp}.md`, md, "text/markdown");
    }
    toast.success(`Exported ${rows.length} items`);
  }

  return (
    <>
      <PageHeader
        title="Settings"
        description="Tune the light, shape the library, and take your data anywhere."
        icon={Settings}
      />
      <div className="max-w-2xl space-y-4">
        <Section title="Appearance" kicker="Make it yours">
          <p className="mb-4 text-sm leading-6 text-muted-foreground">
            Porcelain for daylight, Obsidian for late nights. Pick the palette that feels like
            yours.
          </p>
          <div className="grid grid-cols-3 gap-2.5">
            {(
              [
                ["light", Sun, "Light"],
                ["dark", Moon, "Dark"],
                ["system", Monitor, "System"],
              ] as const
            ).map(([m, Icon, l]) => {
              const active = mode === m;
              return (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  aria-pressed={active}
                  className={cn(
                    "group relative flex flex-col gap-3 rounded-2xl border p-2.5 text-left transition-all duration-300",
                    active
                      ? "border-primary/50 bg-primary/8 shadow-ember"
                      : "border-border/70 bg-background/40 hover:-translate-y-0.5 hover:border-primary/30 hover:bg-card",
                  )}
                >
                  <span
                    className={cn(
                      "relative block h-14 w-full overflow-hidden rounded-xl border border-border/50",
                      m === "light" && "bg-[linear-gradient(135deg,#fbfaff,#ece7fb)]",
                      m === "dark" && "bg-[linear-gradient(135deg,#191428,#090811)]",
                      m === "system" &&
                        "bg-[linear-gradient(110deg,#fbfaff_0%,#ece7fb_45%,#090811_55%,#191428_100%)]",
                    )}
                  >
                    <span
                      className={cn(
                        "absolute inset-x-2 top-2 h-1.5 rounded-full",
                        m === "light" ? "bg-black/15" : "bg-white/25",
                      )}
                    />
                    <span
                      className={cn(
                        "absolute inset-x-2 top-5 h-1 w-2/3 rounded-full",
                        m === "light" ? "bg-black/10" : "bg-white/15",
                      )}
                    />
                    <span
                      className={cn(
                        "absolute bottom-2 left-2 size-3 rounded-full",
                        m === "light" ? "bg-primary/70" : "bg-aurora-3/80",
                      )}
                    />
                  </span>
                  <span className="flex items-center gap-1.5 px-0.5 text-[11px] font-medium">
                    <Icon className="size-3.5 text-muted-foreground" /> {l}
                  </span>
                  {active && (
                    <span className="absolute right-2 top-2 grid size-4 place-items-center rounded-full bg-primary text-primary-foreground">
                      <Check className="size-2.5" strokeWidth={3} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-5 border-t border-border/60 pt-4">
            <div className="mb-2.5 flex items-center justify-between gap-3">
              <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
                Colour palette
              </p>
              <button
                type="button"
                onClick={reset}
                className="inline-flex min-h-7 items-center gap-1 rounded-full px-2 text-[10px] font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                <RotateCcw className="size-3" /> Reset
              </button>
            </div>
            <PalettePicker value={palette} onChange={setPalette} />
            <p className="mt-2.5 text-[11px] leading-5 text-muted-foreground">
              Ember is the default. Your palette follows every page.
            </p>
          </div>
        </Section>
        <Section title="Library" kicker="Default view">
          <p className="mb-4 text-sm leading-6 text-muted-foreground">
            How your collection is laid out when you open it.
          </p>
          <div className="grid grid-cols-3 gap-2.5">
            {(
              [
                ["grid", LayoutGrid, "Grid"],
                ["list", List, "List"],
                ["compact", Rows3, "Compact"],
              ] as const
            ).map(([v, Icon, l]) => {
              const active = view === v;
              return (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  aria-pressed={active}
                  className={cn(
                    "flex flex-col items-center gap-2 rounded-2xl border px-3 py-4 text-[11px] font-medium transition-all duration-300",
                    active
                      ? "border-primary/50 bg-primary/8 text-foreground shadow-ember"
                      : "border-border/70 bg-background/40 text-muted-foreground hover:-translate-y-0.5 hover:border-primary/30 hover:text-foreground",
                  )}
                >
                  <Icon
                    className={cn("size-4", active ? "text-primary" : "text-muted-foreground")}
                  />{" "}
                  {l}
                </button>
              );
            })}
          </div>
        </Section>
        <Section title="Import" kicker="Bring it with you">
          <p className="mb-4 max-w-xl text-sm leading-6 text-muted-foreground">
            Move your bookmarks into LinkVault from Chrome, Edge, Firefox, Safari, or another
            bookmark manager. You can review everything before it is saved.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" onClick={() => setImportOpen(true)}>
              <Upload /> Import bookmarks
            </Button>
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              HTML · JSON · CSV
            </span>
          </div>
        </Section>

        <Section title="Export" kicker="Yours to keep">
          <p className="mb-4 text-sm leading-6 text-muted-foreground">
            Download everything — no lock-in, no awkward conversations.
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {(
              [
                ["pdf", FileDown, "PDF", "Logo & table"],
                ["json", FileJson, "JSON", "Structured & complete"],
                ["csv", FileSpreadsheet, "CSV", "Spreadsheet friendly"],
                ["md", FileText, "Markdown", "Readable & portable"],
              ] as const
            ).map(([fmt, Icon, label, hint]) => (
              <button
                key={fmt}
                type="button"
                onClick={() => exportAs(fmt)}
                disabled={fmt === "pdf" && exportingPdf}
                className="group flex items-center gap-3 rounded-2xl border border-border/70 bg-background/40 p-3 text-left transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:bg-card/70 disabled:cursor-wait disabled:opacity-60"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                  {fmt === "pdf" && exportingPdf ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Icon className="size-4" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-semibold">{label}</span>
                  <span className="block truncate text-[10px] text-muted-foreground">{hint}</span>
                </span>
                <Download className="size-3.5 text-muted-foreground transition-transform group-hover:translate-y-0.5" />
              </button>
            ))}
          </div>
        </Section>
        <Section title="Data" kicker="Handle with care">
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={async () => {
                if (!window.confirm("Permanently delete everything in Trash?")) return;
                const { error } = await supabase
                  .from("items")
                  .delete()
                  .not("deleted_at", "is", null);
                if (error) toast.error(error.message);
                else toast.success("Trash emptied");
                invalidate();
              }}
            >
              <Trash2 /> Empty Trash
            </Button>
            <Button
              variant="destructive"
              onClick={async () => {
                if (
                  window.prompt(
                    'This deletes ALL your items, folders and tags. Type "DELETE" to confirm.',
                  ) !== "DELETE"
                )
                  return;
                await supabase.from("items").delete().not("id", "is", null);
                await supabase.from("folders").delete().not("id", "is", null);
                await supabase.from("tags").delete().not("id", "is", null);
                await supabase.from("activity_logs").delete().not("id", "is", null);
                toast.success("All data deleted");
                invalidate();
              }}
            >
              <Trash2 /> Delete all data
            </Button>
          </div>
        </Section>

        <Section title="Delete account" kicker="Permanent">
          <p className="mb-4 max-w-xl text-sm leading-6 text-muted-foreground">
            Permanently remove your LinkVault account, saved items, folders, tags, profile, shared
            links, activity, preferences, and uploaded files. You can use the same Google account
            later to start with a fresh vault. This cannot be undone.
          </p>
          <Button variant="destructive" onClick={() => setDeleteAccountOpen(true)}>
            <Trash2 /> Delete account
          </Button>
        </Section>
      </div>

      <AlertDialog
        open={deleteAccountOpen}
        onOpenChange={(open) => {
          if (deletingAccount) return;
          setDeleteAccountOpen(open);
          if (!open) setDeleteAccountConfirmation("");
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete your LinkVault account?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes your account and all of its data, including files and active
              share links. You will be signed out. If you sign in with this Google account again,
              LinkVault will create a new empty account.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2">
            <Label htmlFor="delete-account-confirmation">
              Type <span className="font-mono font-semibold text-foreground">DELETE</span> to
              confirm
            </Label>
            <Input
              id="delete-account-confirmation"
              autoComplete="off"
              autoCapitalize="characters"
              value={deleteAccountConfirmation}
              onChange={(event) => setDeleteAccountConfirmation(event.target.value)}
              disabled={deletingAccount}
              placeholder="DELETE"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingAccount}>Cancel</AlertDialogCancel>
            <Button
              variant="destructive"
              onClick={permanentlyDeleteAccount}
              disabled={deletingAccount || deleteAccountConfirmation !== "DELETE"}
            >
              {deletingAccount ? <Loader2 className="animate-spin" /> : <Trash2 />}
              {deletingAccount ? "Deleting account…" : "Delete my account"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <ImportDialog open={importOpen} onOpenChange={setImportOpen} />
    </>
  );
}
