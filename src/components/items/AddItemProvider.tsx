import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  FileUp,
  ImageOff,
  Link2,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";
import { fetchMetadata, type PageMetadata } from "@/lib/metadata.functions";
import {
  AUTO_METADATA_FIELDS,
  shouldUseFetchedValue,
  staleAutoFields,
  type AutoMetadataField,
  type MetadataFieldValues,
} from "@/lib/metadata-fields";
import { summarizeItem } from "@/lib/ai.functions";
import { detectKind, domainOf, normalizeUrl, parseHttpUrl } from "@/lib/url";
import {
  findDuplicate,
  logActivity,
  setItemTags,
  useFolders,
  useInvalidateVault,
  type Item,
  KIND_LABEL,
} from "@/lib/vault";
import {
  FILE_MAX_BYTES,
  fileContent,
  formatBytes,
  isFileItem,
  parseVaultFile,
  storeVaultFile,
  type VaultFile,
} from "@/lib/files";
import { Favicon } from "./ItemVisual";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

type Mode = "url" | "file" | "note";
type Ctx = {
  openAdd: (opts?: { url?: string; mode?: "url" | "file"; folderId?: string }) => void;
  openEdit: (item: Item) => void;
};
const AddCtx = createContext<Ctx>({ openAdd: () => {}, openEdit: () => {} });
export const useAddItem = () => useContext(AddCtx);

type Form = {
  url: string;
  title: string;
  description: string;
  content: string;
  image_url: string;
  favicon_url: string;
  site_name: string;
  author: string;
  kind: string;
  folder_id: string;
  tags: string;
};
const EMPTY: Form = {
  url: "",
  title: "",
  description: "",
  content: "",
  image_url: "",
  favicon_url: "",
  site_name: "",
  author: "",
  kind: "link",
  folder_id: "none",
  tags: "",
};
export function AddItemProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("url");
  const [editing, setEditing] = useState<Item | null>(null);
  const [initial, setInitial] = useState<Partial<Form>>({});
  const [nonce, setNonce] = useState(0);

  const openAdd = useCallback<Ctx["openAdd"]>((o) => {
    setEditing(null);
    setMode(o?.mode ?? "url");
    setInitial({ url: o?.url ?? "", folder_id: o?.folderId ?? "none" });
    setNonce((n) => n + 1);
    setOpen(true);
  }, []);
  const openEdit = useCallback((item: Item) => {
    setEditing(item);
    setMode(item.kind === "note" ? "note" : isFileItem(item) ? "file" : "url");
    setInitial({
      url: item.url ?? "",
      title: item.title,
      description: item.description ?? "",
      content: item.content ?? "",
      image_url: item.image_url ?? "",
      favicon_url: item.favicon_url ?? "",
      site_name: item.site_name ?? "",
      author: item.author ?? "",
      kind: item.kind,
      folder_id: item.folder_id ?? "none",
      tags: (item.item_tags ?? [])
        .map((t) => t.tags?.name)
        .filter(Boolean)
        .join(", "),
    });
    setNonce((n) => n + 1);
    setOpen(true);
  }, []);

  // PWA shortcuts and external links can request the composer directly.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const add = params.get("add");
    // Share sheet and browser extension: the link arrives as `url`, or inside `text` / `title`.
    const shared =
      params.get("url") ||
      (params.get("text") ?? "").match(/https?:\/\/\S+/)?.[0] ||
      (params.get("title") ?? "").match(/https?:\/\/\S+/)?.[0] ||
      "";
    if (add !== "link" && add !== "file" && !shared) return;
    openAdd({ mode: add === "file" ? "file" : "url", url: shared || undefined });
    for (const k of ["add", "url", "text", "title"]) params.delete(k);
    const query = params.toString();
    const next = `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`;
    window.history.replaceState(null, "", next);
  }, [openAdd]);

  // Paste-to-save: Ctrl/Cmd+V of a URL anywhere outside a text field opens Add.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      const text = e.clipboardData?.getData("text") ?? "";
      if (/^https?:\/\//i.test(text.trim())) openAdd({ url: text.trim() });
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [openAdd]);

  return (
    <AddCtx.Provider value={{ openAdd, openEdit }}>
      {children}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex max-h-dvh w-full max-w-full flex-col gap-0 overflow-hidden p-0 max-sm:h-dvh max-sm:rounded-none sm:max-h-[90dvh] sm:max-w-xl">
          <ItemForm
            key={nonce}
            mode={mode}
            setMode={setMode}
            editing={editing}
            initial={initial}
            onDone={() => setOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </AddCtx.Provider>
  );
}

function ItemForm({
  mode,
  setMode,
  editing,
  initial,
  onDone,
}: {
  mode: Mode;
  setMode: (m: Mode) => void;
  editing: Item | null;
  initial: Partial<Form>;
  onDone: () => void;
}) {
  const [form, setForm] = useState<Form>({ ...EMPTY, ...initial });
  const touched = useRef(new Set<string>());
  // Values that came from the page. Editing a field removes it from this set so
  // a URL change never discards something the user typed themselves.
  const auto = useRef(new Set<string>(editing ? AUTO_METADATA_FIELDS : []));
  const [fetching, setFetching] = useState(false);
  const [meta, setMeta] = useState<PageMetadata | null>(null);
  const [dup, setDup] = useState<Item | null>(null);
  const [allowCopy, setAllowCopy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [picked, setPicked] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const { data: folders } = useFolders();
  const invalidate = useInvalidateVault();
  const getMeta = useServerFn(fetchMetadata);
  const summarize = useServerFn(summarizeItem);
  const isMobile = useIsMobile();
  const lastUrl = useRef(editing?.url ?? "");
  const request = useRef(0);
  const formRef = useRef(form);
  formRef.current = form;
  const existingFile: VaultFile | null = parseVaultFile(editing?.content);
  const shownFile = picked
    ? { name: picked.name, size: picked.size, type: picked.type || "application/octet-stream" }
    : existingFile;

  const set = (k: keyof Form, v: string | boolean, manual = true) => {
    if (manual) {
      touched.current.add(k);
      auto.current.delete(k);
    }
    setForm((f) => ({ ...f, [k]: v }));
  };

  const clearAutoFields = () => {
    const stale = staleAutoFields(auto.current, touched.current);
    if (!stale.length) return;
    for (const field of stale) auto.current.delete(field);
    setForm((f) => {
      const next = { ...f };
      for (const field of stale) next[field] = field === "kind" ? "link" : "";
      return next;
    });
  };

  const applyFetched = (m: PageMetadata) => {
    const fill: Partial<Record<AutoMetadataField, string | null | undefined>> = {
      title: m.title,
      description: m.description,
      image_url: m.image,
      favicon_url: m.favicon,
      site_name: m.siteName,
      author: m.author,
    };
    const current = formRef.current as MetadataFieldValues;
    for (const [field, value] of Object.entries(fill) as [
      AutoMetadataField,
      string | null | undefined,
    ][]) {
      if (!shouldUseFetchedValue(field, value, current, touched.current)) continue;
      touched.current.delete(field);
      auto.current.add(field);
      setForm((f) => ({ ...f, [field]: value.slice(0, 2000) }));
    }
  };

  useEffect(() => {
    if (mode !== "url") return;
    const raw = form.url.trim();
    if (raw === lastUrl.current) return;

    // Invalidate any request for the previous address before it can write back.
    const requestId = ++request.current;
    lastUrl.current = "";
    setFetching(false);
    setMeta(null);
    setDup(null);
    setAllowCopy(false);
    clearAutoFields();

    const parsed = parseHttpUrl(raw);
    if (!parsed) return;

    setFetching(true);
    // Detected type from URL pattern applies immediately.
    if (!touched.current.has("kind")) {
      auto.current.add("kind");
      set("kind", detectKind(raw), false);
    }

    const handle = setTimeout(async () => {
      if (requestId !== request.current) return;
      lastUrl.current = raw;
      const norm = normalizeUrl(raw);
      if (!norm) {
        setFetching(false);
        return;
      }
      const d = await findDuplicate(norm, editing?.id).catch(() => null);
      if (requestId !== request.current) return;
      setDup(d);
      const m = await getMeta({ data: { url: parsed.toString() } }).catch(
        () => ({ ok: false, error: "Could not reach the site" }) as PageMetadata,
      );
      if (requestId !== request.current) return;
      setFetching(false);
      setMeta(m);
      if (!m.ok) return;
      applyFetched(m);
      if (m.canonicalUrl) {
        const cn = normalizeUrl(m.canonicalUrl);
        if (cn && cn !== norm) {
          const d2 = await findDuplicate(cn, editing?.id).catch(() => null);
          if (requestId !== request.current) return;
          if (d2) setDup(d2);
        }
      }
    }, 450);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.url, mode]);

  function chooseFile(file: File | undefined) {
    if (!file) return;
    if (file.size > FILE_MAX_BYTES) {
      setPicked(null);
      setFileError(`That file is ${formatBytes(file.size)}. The limit is 20 MB.`);
      return;
    }
    if (file.size === 0) {
      setPicked(null);
      setFileError("That file is empty.");
      return;
    }
    setFileError("");
    setPicked(file);
    if (!touched.current.has("title") || !form.title.trim()) {
      const base = file.name
        .replace(/\.[^.]+$/, "")
        .replace(/[-_]+/g, " ")
        .trim();
      if (base) set("title", base, false);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (mode === "url" && !parseHttpUrl(form.url)) return toast.error("Enter a valid web address");
    if (mode === "file" && !picked && !existingFile) return toast.error("Choose a file to upload");
    if (dup && !allowCopy) return toast.error("This link is already in your vault");
    setSaving(true);
    try {
      let stored = existingFile;
      if (mode === "file") {
        if (picked) {
          const { data: auth } = await supabase.auth.getUser();
          if (!auth.user) throw new Error("Sign in again to upload files");
          stored = await storeVaultFile(picked, auth.user.id);
        }
        if (!stored) throw new Error("Choose a file to upload");
      }
      const title =
        form.title.trim() ||
        (mode === "note"
          ? "Untitled note"
          : mode === "file"
            ? stored?.name.replace(/\.[^.]+$/, "") || "Untitled file"
            : domainOf(form.url) || form.url);
      const urlStr =
        mode === "url" ? parseHttpUrl(form.url)!.toString() : mode === "file" ? stored!.url : null;
      const row = {
        kind: mode === "note" ? "note" : mode === "file" ? "file" : form.kind,
        url: urlStr,
        normalized_url: mode === "url" && urlStr ? normalizeUrl(urlStr) : null,
        title: title.slice(0, 500),
        description: form.description.trim() || null,
        content: mode === "note" ? form.content : mode === "file" ? fileContent(stored!) : null,
        image_url:
          mode === "file"
            ? stored!.type.startsWith("image/")
              ? stored!.url
              : null
            : form.image_url.trim() || null,
        favicon_url: mode === "file" ? null : form.favicon_url.trim() || null,
        site_name: mode === "file" ? null : form.site_name.trim() || null,
        author: mode === "file" ? null : form.author.trim() || null,
        domain: mode === "url" && urlStr ? domainOf(urlStr) : null,
        folder_id: form.folder_id === "none" ? null : form.folder_id,
        published_at:
          mode === "url" && meta?.publishedAt && !Number.isNaN(Date.parse(meta.publishedAt))
            ? new Date(meta.publishedAt).toISOString()
            : (editing?.published_at ?? null),
        duplicate_of: dup && allowCopy ? dup.id : (editing?.duplicate_of ?? null),
      };
      // Environments that have not applied the file-kind migration still
      // accept uploaded files as documents; the content identifies them.
      const write = async (payload: typeof row) => {
        if (!editing) return supabase.from("items").insert(payload).select("id").single();
        return supabase.from("items").update(payload).eq("id", editing.id).select("id").single();
      };
      let { data, error } = await write(row);
      if (error?.code === "23514" && row.kind === "file") {
        ({ data, error } = await write({ ...row, kind: "doc" }));
      }
      if (error) throw error;
      const id = editing?.id ?? data!.id;
      await logActivity(id, editing ? "edited" : "added");
      await setItemTags(id!, form.tags.split(","));
      // New pages and notes get an AI summary in the background; saving never waits on it.
      if (!editing && mode !== "file") {
        void summarize({
          data: {
            title,
            url: mode === "url" && urlStr ? urlStr : null,
            description: form.description.trim() || null,
            content: mode === "note" ? form.content.slice(0, 8000) : null,
          },
        })
          .then(async (r) => {
            if (!r.ok) return;
            await supabase
              .from("items")
              .update({ summary: r.summary, suggested_tags: r.tags })
              .eq("id", id!);
            invalidate();
          })
          .catch(() => {});
      }
      invalidate();
      toast.success(editing ? "Saved changes" : "Saved to your vault", { description: title });
      onDone();
    } catch (err) {
      const msg =
        (err as { code?: string; message?: string })?.code === "23505"
          ? "This link is already in your vault"
          : (err as Error).message;
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }

  const domain = domainOf(form.url);
  const activeMode: "url" | "file" = mode === "file" ? "file" : "url";

  return (
    <form onSubmit={save} className="flex min-h-0 flex-1 flex-col">
      <DialogHeader className="border-b px-5 py-4 text-left">
        <DialogTitle>{editing ? "Edit item" : "Add to vault"}</DialogTitle>
        <DialogDescription className="sr-only">Save a link or upload a file.</DialogDescription>
        {!editing && (
          <Tabs value={activeMode} onValueChange={(v) => setMode(v as Mode)} className="pt-2">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="url">
                <Link2 className="mr-1.5 size-4" /> Link
              </TabsTrigger>
              <TabsTrigger value="file">
                <FileUp className="mr-1.5 size-4" /> Upload file
              </TabsTrigger>
            </TabsList>
          </Tabs>
        )}
      </DialogHeader>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5">
        {mode === "url" && (
          <div className="space-y-1.5">
            <Label htmlFor="url">Web address</Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2">
                {fetching ? (
                  <Loader2 className="size-4 animate-spin text-muted-foreground" />
                ) : domain ? (
                  <Favicon
                    item={{ favicon_url: form.favicon_url, domain, kind: "link" }}
                    className="size-4"
                  />
                ) : (
                  <Link2 className="size-4 text-muted-foreground" />
                )}
              </span>
              <Input
                id="url"
                autoFocus={!isMobile && !editing}
                inputMode="url"
                placeholder="Paste a link…"
                value={form.url}
                onChange={(e) => set("url", e.target.value)}
                className="h-11 pl-9"
              />
            </div>
            {fetching && <p className="text-xs text-muted-foreground">Reading page details…</p>}
            {meta && !meta.ok && (
              <p className="text-xs text-muted-foreground">
                Couldn't read details from this page ({meta.error}). You can fill them in yourself.
              </p>
            )}
            {meta?.ok && (
              <p className="text-xs text-success">
                Details filled in from the page — edit anything you like.
              </p>
            )}
          </div>
        )}

        {mode === "file" && (
          <div className="space-y-2">
            <Label htmlFor="vault-file">File</Label>
            <input
              ref={fileInput}
              id="vault-file"
              type="file"
              className="sr-only"
              onChange={(e) => {
                chooseFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            {shownFile ? (
              <div className="flex items-center gap-3 rounded-xl border border-border/70 bg-background/60 p-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                  <FileUp className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{shownFile.name}</p>
                  <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    {formatBytes(shownFile.size)} · {shownFile.type || "file"}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-8 shrink-0"
                  onClick={() => fileInput.current?.click()}
                  aria-label="Replace file"
                >
                  <Upload />
                </Button>
                {picked && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-8 shrink-0 text-destructive"
                    onClick={() => setPicked(null)}
                    aria-label="Remove selected file"
                  >
                    <Trash2 />
                  </Button>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  chooseFile(e.dataTransfer.files?.[0]);
                }}
                className={cn(
                  "flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-5 py-8 text-center transition-colors",
                  dragging
                    ? "border-primary bg-primary/10"
                    : "border-border/80 bg-background/40 hover:border-primary/50 hover:bg-primary/5",
                )}
              >
                <span className="grid size-11 place-items-center rounded-2xl bg-primary/10 text-primary">
                  <Upload className="size-5" />
                </span>
                <span className="text-sm font-medium">Choose a file or drop it here</span>
                <span className="text-xs text-muted-foreground">Any file up to 20 MB</span>
              </button>
            )}
            {fileError && (
              <p className="text-xs text-destructive" role="alert">
                {fileError}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              Files are unlisted — only someone with the link or a shared folder can open one.
            </p>
          </div>
        )}

        {dup && (
          <div className="rounded-xl border border-favorite/50 bg-favorite/10 p-3.5" role="alert">
            <div className="flex items-center gap-2 text-sm font-medium">
              <AlertTriangle className="size-4 text-favorite" /> Already in your vault
            </div>
            <div className="mt-2.5 flex items-start gap-2.5 rounded-lg bg-card p-2.5">
              <Favicon item={dup} />
              <div className="min-w-0 text-sm">
                <p className="truncate font-medium">{dup.title}</p>
                <p className="truncate text-xs text-muted-foreground">{dup.url}</p>
                <p className="mt-0.5 font-mono text-[10px] uppercase text-muted-foreground">
                  Saved {new Date(dup.created_at).toLocaleDateString()}
                  {dup.folder_id && folders
                    ? ` · ${folders.find((f) => f.id === dup.folder_id)?.name ?? ""}`
                    : ""}
                  {(dup.item_tags ?? []).map((t) => ` #${t.tags?.name}`).join("")}
                </p>
              </div>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <Button asChild size="sm" variant="outline" onClick={onDone}>
                <Link to="/item/$id" params={{ id: dup.id }}>
                  Open existing
                </Link>
              </Button>
              <Button asChild size="sm" variant="outline" onClick={onDone}>
                <Link to="/item/$id" params={{ id: dup.id }} search={{ edit: true }}>
                  Edit existing
                </Link>
              </Button>
              <Button
                type="button"
                size="sm"
                variant={allowCopy ? "secondary" : "ghost"}
                onClick={() => {
                  if (
                    allowCopy ||
                    window.confirm("Save a separate copy of a link you already have?")
                  )
                    setAllowCopy(!allowCopy);
                }}
              >
                {allowCopy ? "Copy will be saved ✓" : "Save as separate copy"}
              </Button>
            </div>
          </div>
        )}

        {mode === "url" && form.image_url && (
          <div className="relative overflow-hidden rounded-xl border">
            <img
              src={form.image_url}
              alt="Preview"
              referrerPolicy="no-referrer"
              className="aspect-[16/8] w-full object-cover"
              onError={() => set("image_url", "", false)}
            />
            <Button
              type="button"
              size="icon"
              variant="secondary"
              className="absolute right-2 top-2 size-8"
              onClick={() => set("image_url", "")}
              aria-label="Remove preview image"
            >
              <ImageOff />
            </Button>
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="title">Title</Label>
          <Input
            id="title"
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            className="h-11"
            placeholder={
              mode === "file" ? "File title" : mode === "note" ? "Note title" : "Page title"
            }
          />
        </div>

        {mode === "note" ? (
          <div className="space-y-1.5">
            <Label htmlFor="content">Note</Label>
            <Textarea
              id="content"
              rows={8}
              value={form.content}
              onChange={(e) => set("content", e.target.value)}
              placeholder="Write anything worth keeping…"
            />
          </div>
        ) : (
          <div className="space-y-1.5">
            <Label htmlFor="desc" className="flex items-center gap-1.5">
              Description{" "}
              {mode === "url" &&
                meta?.ok &&
                meta.description &&
                !touched.current.has("description") && (
                  <span className="font-mono text-[10px] text-muted-foreground">from page</span>
                )}
            </Label>
            <Textarea
              id="desc"
              rows={3}
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              placeholder={mode === "file" ? "What is this file for?" : undefined}
            />
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Folder</Label>
            <Select value={form.folder_id} onValueChange={(v) => set("folder_id", v)}>
              <SelectTrigger className="h-11" aria-label="Folder">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No folder</SelectItem>
                {folders?.map((f) => (
                  <SelectItem key={f.id} value={f.id}>
                    {f.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {mode === "url" && (
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={form.kind} onValueChange={(v) => set("kind", v)}>
                <SelectTrigger className="h-11" aria-label="Type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(KIND_LABEL)
                    .filter(([k]) => k !== "note" && k !== "file")
                    .map(([k, l]) => (
                      <SelectItem key={k} value={k}>
                        {l}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="tags">Tags</Label>
          <Input
            id="tags"
            value={form.tags}
            onChange={(e) => set("tags", e.target.value)}
            placeholder="react, design, ideas"
            className="h-11"
          />
          <p className="text-xs text-muted-foreground">Separate with commas.</p>
        </div>

        {mode === "url" && (meta?.siteName || meta?.author || meta?.publishedAt) && (
          <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-muted-foreground">
            <Sparkles className="hidden" />
            {meta.siteName && <span>Site: {meta.siteName}</span>}
            {meta.author && <span>Author: {meta.author}</span>}
            {meta.publishedAt && !Number.isNaN(Date.parse(meta.publishedAt)) && (
              <span>Published: {new Date(meta.publishedAt).toLocaleDateString()}</span>
            )}
          </div>
        )}
      </div>

      <div className={cn("flex items-center justify-end gap-2 border-t px-5 py-3.5 pb-safe")}>
        <Button type="button" variant="ghost" onClick={onDone}>
          <X className="sm:hidden" /> Cancel
        </Button>
        <Button type="submit" disabled={saving || (!!dup && !allowCopy)} className="min-w-28">
          {saving && <Loader2 className="animate-spin" />}{" "}
          {editing ? "Save" : mode === "file" ? "Upload file" : "Save item"}
        </Button>
      </div>
    </form>
  );
}
