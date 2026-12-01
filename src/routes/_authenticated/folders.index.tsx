import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import {
  Folder,
  FolderPlus,
  Pin,
  PinOff,
  Trash2,
  Pencil,
  ArrowUp,
  ArrowDown,
  LayoutGrid,
  List,
  Share2,
} from "lucide-react";
import { PageHeader } from "@/components/shell/AppShell";
import { EmptyState } from "@/components/items/ItemCard";
import { statsQuery, useFolders, useInvalidateVault, type Folder as F } from "@/lib/vault";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { FolderShareDialog } from "@/components/folders/FolderShareDialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/folders/")({
  validateSearch: (s: Record<string, unknown>): { new?: string } => ({
    new: s.new ? String(s.new) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Folders — LinkVault" },
      { name: "description", content: "Organize your vault into folders." },
      { property: "og:title", content: "Folders — LinkVault" },
      { property: "og:description", content: "Organize your vault into folders." },
    ],
  }),
  component: Page,
});

export function FolderDialog({
  open,
  onOpenChange,
  folder,
  parentId,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  folder?: F | null;
  parentId?: string;
}) {
  const { data: folders } = useFolders();
  const invalidate = useInvalidateVault();
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  useEffect(() => {
    if (!open) return;
    setName(folder?.name ?? "");
    setDesc(folder?.description ?? "");
    setNameError(null);
  }, [open, folder, parentId]);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setNameError("Give your folder a name.");
      return;
    }
    const row = {
      name: name.trim(),
      description: desc.trim() || null,
      parent_id: folder?.parent_id ?? parentId ?? null,
    };
    const { error } = folder
      ? await supabase.from("folders").update(row).eq("id", folder.id)
      : await supabase.from("folders").insert({ ...row, position: folders?.length ?? 0 });
    if (error) return toast.error(error.message);
    toast.success(folder ? "Folder updated" : "Folder created");
    invalidate();
    onOpenChange(false);
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={save} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{folder ? "Edit folder" : "New folder"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="fname">Name</Label>
            <Input
              id="fname"
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (nameError) setNameError(null);
              }}
              aria-invalid={!!nameError}
              aria-describedby={nameError ? "fname-error" : undefined}
              className="h-11"
            />
            {nameError && (
              <p id="fname-error" role="alert" className="text-xs text-destructive">
                {nameError}
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="fdesc">Description</Label>
            <Textarea id="fdesc" rows={2} value={desc} onChange={(e) => setDesc(e.target.value)} />
          </div>
          <DialogFooter>
            <Button type="submit">Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Page() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: folders } = useFolders();
  const { data: stats } = useQuery(statsQuery);
  const invalidate = useInvalidateVault();
  const [open, setOpen] = useState(!!search.new);
  const [editing, setEditing] = useState<F | null>(null);
  const [view, setView] = useState<"grid" | "list">("grid");
  const [shareFolder, setShareFolder] = useState<F | null>(null);

  useEffect(() => {
    if (search.new) {
      setEditing(null);
      setOpen(true);
      navigate({ search: {}, replace: true });
    }
  }, [search.new, navigate]);
  useEffect(() => {
    const saved = localStorage.getItem("lv-folder-view");
    if (saved === "grid" || saved === "list") setView(saved);
  }, []);

  function changeView(next: "grid" | "list") {
    setView(next);
    localStorage.setItem("lv-folder-view", next);
  }

  const count = (id: string) => stats?.filter((i) => i.folder_id === id).length ?? 0;
  const children = (id: string) => (folders ?? []).filter((f) => f.parent_id === id);
  const siblings = (f: F) =>
    (folders ?? [])
      .filter((x) => x.parent_id === f.parent_id)
      .sort((a, b) => (a.position ?? 0) - (b.position ?? 0) || a.name.localeCompare(b.name));

  function flatten(parentId: string | null = null, depth = 0): { folder: F; depth: number }[] {
    return (folders ?? [])
      .filter((f) => f.parent_id === parentId)
      .sort((a, b) => (a.position ?? 0) - (b.position ?? 0) || a.name.localeCompare(b.name))
      .flatMap((f) => [{ folder: f, depth }, ...flatten(f.id, depth + 1)]);
  }

  /** Pinned folders leave the normal tree; their unpinned children move up a level instead of vanishing. */
  function visibleForest(
    parentId: string | null = null,
    depth = 0,
  ): { folder: F; depth: number }[] {
    return (folders ?? [])
      .filter((f) => f.parent_id === parentId)
      .sort((a, b) => (a.position ?? 0) - (b.position ?? 0) || a.name.localeCompare(b.name))
      .flatMap((f) =>
        f.is_pinned
          ? visibleForest(f.id, depth)
          : [{ folder: f, depth }, ...visibleForest(f.id, depth + 1)],
      );
  }

  const pinned = flatten()
    .filter(({ folder }) => folder.is_pinned)
    .sort(
      (a, b) =>
        (a.folder.pin_order ?? 0) - (b.folder.pin_order ?? 0) ||
        a.folder.name.localeCompare(b.folder.name),
    );
  const visible = visibleForest();

  function scoped(f: F, scope: "normal" | "pinned") {
    return siblings(f).filter((x) => (scope === "pinned" ? x.is_pinned : !x.is_pinned));
  }

  async function move(f: F, dir: -1 | 1, scope: "normal" | "pinned" = "normal") {
    const all = siblings(f);
    const list = all.filter((x) => (scope === "pinned" ? x.is_pinned : !x.is_pinned));
    const idx = list.findIndex((x) => x.id === f.id);
    if (idx < 0 || !list[idx + dir]) return;
    const next = [...list];
    [next[idx], next[idx + dir]] = [next[idx + dir], next[idx]];
    const ordered = [
      ...all.filter((x) => (scope === "pinned" ? !x.is_pinned : x.is_pinned)),
      ...next,
    ];
    await Promise.all(
      ordered.map((x, i) => supabase.from("folders").update({ position: i }).eq("id", x.id)),
    );
    invalidate();
  }

  const reduce = useReducedMotion();
  const row = (f: F, depth = 0, index = 0, scope: "normal" | "pinned" = "normal") => (
    <motion.div
      key={f.id}
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.05, ease: [0.22, 1, 0.36, 1] }}
      style={{ marginLeft: depth ? Math.min(depth, 3) * 20 : undefined }}
    >
      <div className="group flex items-center gap-2 rounded-2xl border border-border/70 bg-card/60 p-1.5 pl-2 shadow-card backdrop-blur-sm transition-all hover:border-primary/30 hover:bg-card/80">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-primary/20 to-aurora-3/10 text-primary">
          <Folder className="size-4" strokeWidth={1.8} />
        </span>
        <Link
          to="/folders/$id"
          params={{ id: f.id }}
          className="min-w-0 flex-1 py-2 hover:text-primary"
        >
          <span className="block truncate font-medium">{f.name}</span>
          {f.description && (
            <span className="block truncate text-xs text-muted-foreground">{f.description}</span>
          )}
        </Link>
        <span className="rounded-full bg-muted/70 px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
          {count(f.id)}
        </span>
        {scoped(f, scope).length > 1 && (
          <span className="hidden sm:flex">
            <Button
              variant="ghost"
              size="icon"
              className="size-8"
              aria-label={`Move ${f.name} up`}
              onClick={() => move(f, -1, scope)}
            >
              <ArrowUp />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-8"
              aria-label={`Move ${f.name} down`}
              onClick={() => move(f, 1, scope)}
            >
              <ArrowDown />
            </Button>
          </span>
        )}
        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          aria-label={`Share ${f.name}`}
          onClick={() => setShareFolder(f)}
        >
          <Share2 />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          aria-label={f.is_pinned ? "Unpin folder" : "Pin folder"}
          onClick={async () => {
            await supabase
              .from("folders")
              .update({ is_pinned: !f.is_pinned, pin_order: Date.now() % 1e9 })
              .eq("id", f.id);
            invalidate();
          }}
        >
          {f.is_pinned ? <PinOff className="text-pin" /> : <Pin />}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          aria-label="Edit folder"
          onClick={() => {
            setEditing(f);
            setOpen(true);
          }}
        >
          <Pencil />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="size-8 text-destructive"
          aria-label="Delete folder"
          onClick={async () => {
            if (
              !window.confirm(
                `Delete folder “${f.name}”? Items inside are kept and move back to no folder.`,
              )
            )
              return;
            await supabase.from("folders").delete().eq("id", f.id);
            invalidate();
          }}
        >
          <Trash2 />
        </Button>
      </div>
    </motion.div>
  );

  const card = (f: F, depth: number, index: number, scope: "normal" | "pinned" = "normal") => {
    const parent = f.parent_id ? folders?.find((p) => p.id === f.parent_id) : undefined;
    const kidCount = children(f.id).length;
    const canMove = scoped(f, scope).length > 1;
    return (
      <motion.div
        key={f.id}
        initial={reduce ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: 0.4,
          delay: reduce ? 0 : Math.min(index, 8) * 0.035,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="group flex h-full flex-col rounded-[22px] border border-border/70 bg-card/60 p-4 shadow-card backdrop-blur-sm transition-all hover:border-primary/30 hover:bg-card/80"
      >
        <div className="flex items-start gap-3">
          <Link
            to="/folders/$id"
            params={{ id: f.id }}
            aria-label={`Open ${f.name}`}
            className="grid size-11 shrink-0 place-items-center rounded-2xl border border-primary/15 bg-gradient-to-br from-primary/20 to-aurora-3/10 text-primary shadow-[inset_0_1px_0_oklch(1_0_0/10%)] transition-transform group-hover:-rotate-3 group-hover:scale-105"
          >
            <Folder className="size-5" strokeWidth={1.8} />
          </Link>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <Link
                to="/folders/$id"
                params={{ id: f.id }}
                className="truncate font-display text-lg font-semibold tracking-[-0.025em] transition-colors hover:text-primary"
              >
                {f.name}
              </Link>
              {f.is_pinned && (
                <Pin className="size-3.5 shrink-0 fill-pin text-pin" aria-label="Pinned" />
              )}
            </div>
            <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">
              {f.description ||
                (parent ? `Inside ${parent.name}` : "A place for related links and files.")}
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          <span className="rounded-full border border-border/60 bg-background/50 px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
            {count(f.id)} {count(f.id) === 1 ? "item" : "items"}
          </span>
          {kidCount > 0 && (
            <span className="rounded-full border border-border/60 bg-background/50 px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
              {kidCount} {kidCount === 1 ? "subfolder" : "subfolders"}
            </span>
          )}
          {depth > 0 && (
            <span className="max-w-full truncate rounded-full border border-primary/15 bg-primary/5 px-2 py-0.5 font-mono text-[10px] text-primary">
              In {parent?.name ?? "folder"}
            </span>
          )}
        </div>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3">
          <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
            {f.is_pinned ? "Pinned" : "Folder"}
          </span>
          <div className="flex flex-wrap items-center justify-end">
            {canMove && (
              <>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8"
                  aria-label={`Move ${f.name} up`}
                  onClick={() => move(f, -1, scope)}
                >
                  <ArrowUp />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8"
                  aria-label={`Move ${f.name} down`}
                  onClick={() => move(f, 1, scope)}
                >
                  <ArrowDown />
                </Button>
              </>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="size-8"
              aria-label={`Share ${f.name}`}
              onClick={() => setShareFolder(f)}
            >
              <Share2 />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-8"
              aria-label={f.is_pinned ? "Unpin folder" : "Pin folder"}
              onClick={async () => {
                await supabase
                  .from("folders")
                  .update({ is_pinned: !f.is_pinned, pin_order: Date.now() % 1e9 })
                  .eq("id", f.id);
                invalidate();
              }}
            >
              {f.is_pinned ? <PinOff className="text-pin" /> : <Pin />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-8"
              aria-label="Edit folder"
              onClick={() => {
                setEditing(f);
                setOpen(true);
              }}
            >
              <Pencil />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-8 text-destructive"
              aria-label="Delete folder"
              onClick={async () => {
                if (
                  !window.confirm(
                    `Delete folder “${f.name}”? Items inside are kept and move back to no folder.`,
                  )
                )
                  return;
                await supabase.from("folders").delete().eq("id", f.id);
                invalidate();
              }}
            >
              <Trash2 />
            </Button>
          </div>
        </div>
      </motion.div>
    );
  };

  return (
    <>
      <PageHeader
        title="Folders"
        description="Organize your vault in folders."
        icon={Folder}
        actionsClassName="hidden md:flex"
        actions={
          <div className="flex items-center gap-2">
            <ToggleGroup
              type="single"
              value={view}
              onValueChange={(v) => v && changeView(v as "grid" | "list")}
              variant="outline"
              className="rounded-full bg-card p-1 shadow-card"
            >
              <ToggleGroupItem value="grid" aria-label="Folder card view" className="rounded-full">
                <LayoutGrid />
              </ToggleGroupItem>
              <ToggleGroupItem value="list" aria-label="Folder list view" className="rounded-full">
                <List />
              </ToggleGroupItem>
            </ToggleGroup>
            <Button
              onClick={() => {
                setEditing(null);
                setOpen(true);
              }}
            >
              <FolderPlus /> New folder
            </Button>
          </div>
        }
      />
      {folders && folders.length === 0 ? (
        <EmptyState
          icon={<Folder />}
          title="No folders yet"
          body="Create a folder to group related items."
          action={
            <Button onClick={() => setOpen(true)}>
              <FolderPlus /> New folder
            </Button>
          }
        />
      ) : (
        <div className="space-y-8">
          {pinned.length > 0 && (
            <section aria-labelledby="pinned-folders-heading">
              <div className="mb-3 flex items-center gap-2.5">
                <span className="grid size-8 place-items-center rounded-xl border border-pin/25 bg-pin/10 text-pin">
                  <Pin className="size-4 fill-pin" />
                </span>
                <h2
                  id="pinned-folders-heading"
                  className="font-display text-lg font-semibold tracking-tight"
                >
                  Pinned
                </h2>
                <span className="rounded-full border border-border/60 bg-background/50 px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                  {pinned.length}
                </span>
                <span
                  aria-hidden
                  className="h-px flex-1 bg-gradient-to-r from-border via-pin/25 to-transparent"
                />
              </div>
              {view === "list" ? (
                <div className="max-w-3xl space-y-2">
                  {pinned.map(({ folder: f, depth }, i) => row(f, depth, i, "pinned"))}
                </div>
              ) : (
                <div className="grid gap-4 min-[520px]:grid-cols-2 xl:grid-cols-3">
                  {pinned.map(({ folder: f, depth }, i) => card(f, depth, i, "pinned"))}
                </div>
              )}
            </section>
          )}
          {visible.length > 0 ? (
            <section aria-labelledby={pinned.length > 0 ? "other-folders-heading" : undefined}>
              {pinned.length > 0 && (
                <div className="mb-3 flex items-center gap-2.5">
                  <h2
                    id="other-folders-heading"
                    className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground"
                  >
                    Everything else
                  </h2>
                  <span aria-hidden className="h-px flex-1 bg-border/60" />
                </div>
              )}
              {view === "list" ? (
                <div className="max-w-3xl space-y-2">
                  {visible.map(({ folder: f, depth }, i) => row(f, depth, i))}
                </div>
              ) : (
                <div className="grid gap-4 min-[520px]:grid-cols-2 xl:grid-cols-3">
                  {visible.map(({ folder: f, depth }, i) => card(f, depth, i))}
                </div>
              )}
            </section>
          ) : pinned.length > 0 ? (
            <p className="rounded-xl border border-border/60 bg-card/50 px-4 py-3 text-sm text-muted-foreground">
              Every folder is pinned. Unpin one to move it back into your regular folders.
            </p>
          ) : null}
        </div>
      )}
      <FolderDialog open={open} onOpenChange={setOpen} folder={editing} />
      <FolderShareDialog
        folder={shareFolder}
        open={!!shareFolder}
        onOpenChange={(next) => !next && setShareFolder(null)}
      />
    </>
  );
}
