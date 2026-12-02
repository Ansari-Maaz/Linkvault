import { useRef, useState, type DragEvent, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileJson,
  FileSpreadsheet,
  FolderTree,
  Link2,
  Loader2,
  RotateCcw,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { useInvalidateVault } from "@/lib/vault";
import { domainOf, type ItemKind } from "@/lib/url";
import {
  IMPORT_ACCEPT,
  IMPORT_MAX_BYTES,
  parseImportFile,
  type ImportRecord,
  type ParsedImport,
} from "@/lib/import";
import {
  findExistingImportUrls,
  importIntoVault,
  type ImportProgress,
  type ImportSummary,
} from "@/lib/import-runner";
import { cn } from "@/lib/utils";

type Stage = "choose" | "review" | "importing" | "done" | "error";

type Review = {
  parsed: ParsedImport;
  duplicates: Set<number>;
  folderCount: number;
  pending: number;
};

const FORMAT_LABEL: Record<ParsedImport["format"], string> = {
  html: "Browser bookmarks",
  json: "LinkVault JSON",
  csv: "CSV export",
};

const KIND_LABEL: Partial<Record<ItemKind, string>> = {
  article: "Article",
  video: "Video",
  repo: "Repository",
  pdf: "PDF",
  image: "Image",
  doc: "Document",
  note: "Note",
};

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function uniqueFolderPaths(records: ImportRecord[], duplicates: Set<number>) {
  const paths = new Set<string>();
  records.forEach((record, index) => {
    if (duplicates.has(index) || !record.folderPath.length) return;
    paths.add(record.folderPath.join("\u0000").toLowerCase());
  });
  return paths.size;
}

export function ImportDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const invalidate = useInvalidateVault();
  const input = useRef<HTMLInputElement>(null);
  const request = useRef(0);
  const [stage, setStage] = useState<Stage>("choose");
  const [dragging, setDragging] = useState(false);
  const [fileName, setFileName] = useState("");
  const [review, setReview] = useState<Review | null>(null);
  const [checking, setChecking] = useState(false);
  const [createFolders, setCreateFolders] = useState(true);
  const [progress, setProgress] = useState<ImportProgress | null>(null);
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [error, setError] = useState("");
  const [errorNote, setErrorNote] = useState("");

  function reset() {
    request.current++;
    setStage("choose");
    setDragging(false);
    setFileName("");
    setReview(null);
    setChecking(false);
    setCreateFolders(true);
    setProgress(null);
    setSummary(null);
    setError("");
    setErrorNote("");
  }

  function close(next: boolean) {
    if (!next && stage === "importing") return;
    if (!next) reset();
    onOpenChange(next);
  }

  async function handleFile(file: File | undefined) {
    if (!file) return;
    if (file.size > IMPORT_MAX_BYTES) {
      setErrorNote("");
      setError(
        `${file.name} is ${formatBytes(file.size)}. The limit is ${formatBytes(IMPORT_MAX_BYTES)}.`,
      );
      setStage("error");
      return;
    }
    const run = ++request.current;
    setFileName(file.name);
    setError("");
    setErrorNote("");
    setReview(null);
    setChecking(true);
    setStage("review");

    try {
      const parsed = parseImportFile(file.name, await file.text());
      if (run !== request.current) return;

      const duplicates = new Set<number>();
      const seen = new Map<string, number>();
      parsed.records.forEach((record, index) => {
        if (!record.normalizedUrl) return;
        if (seen.has(record.normalizedUrl)) duplicates.add(index);
        else seen.set(record.normalizedUrl, index);
      });

      const existing = await findExistingImportUrls([...seen.keys()]);
      if (run !== request.current) return;
      parsed.records.forEach((record, index) => {
        if (record.normalizedUrl && existing.has(record.normalizedUrl)) duplicates.add(index);
      });

      const pending = parsed.records.length - duplicates.size;
      setReview({
        parsed,
        duplicates,
        pending,
        folderCount: createFolders ? uniqueFolderPaths(parsed.records, duplicates) : 0,
      });
    } catch (err) {
      if (run !== request.current) return;
      setError(err instanceof Error ? err.message : "That file could not be read.");
      setStage("error");
    } finally {
      if (run === request.current) setChecking(false);
    }
  }

  async function startImport() {
    if (!review || !review.pending) return;
    const records = review.parsed.records.filter((_, index) => !review.duplicates.has(index));
    setError("");
    setErrorNote("");
    setProgress({ done: 0, total: records.length, phase: "items" });
    setStage("importing");
    try {
      const result = await importIntoVault(records, {
        createFolders,
        onProgress: setProgress,
      });
      setSummary(result);
      setStage("done");
      invalidate();
      toast.success(
        `Imported ${result.imported.toLocaleString()} ${result.imported === 1 ? "item" : "items"}`,
        {
          description:
            result.duplicatesSkipped > 0
              ? `${result.duplicatesSkipped} duplicate links were skipped.`
              : "Your vault is up to date.",
        },
      );
    } catch (err) {
      invalidate();
      setError(err instanceof Error ? err.message : "The import stopped unexpectedly.");
      setErrorNote(
        "Some items may already have been saved. They will be skipped if you try again.",
      );
      setStage("error");
    }
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    void handleFile(e.dataTransfer.files?.[0]);
  }

  const pending = review?.pending ?? 0;
  const duplicateCount = review?.duplicates.size ?? 0;
  const folderCount = createFolders ? (review?.folderCount ?? 0) : 0;
  const progressTotal = progress?.total || 1;
  const progressValue =
    progress?.phase === "folders"
      ? 8
      : Math.round(((progress?.done ?? 0) / progressTotal) * 92) + 8;

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="flex max-h-dvh w-full max-w-full flex-col gap-0 overflow-hidden p-0 max-sm:h-dvh max-sm:rounded-none sm:max-h-[min(90dvh,760px)] sm:max-w-2xl">
        <DialogHeader className="shrink-0 border-b px-5 py-4 text-left sm:px-6">
          <DialogTitle className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-xl bg-primary/10 text-primary">
              <Upload className="size-4" />
            </span>
            Import your library
          </DialogTitle>
          <DialogDescription>
            Bring bookmarks from your browser or another app. Nothing is written until you review
            it.
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {stage === "choose" && (
            <div className="space-y-4">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
                className={cn(
                  "flex flex-col items-center justify-center rounded-2xl border border-dashed px-5 py-10 text-center transition-colors",
                  dragging
                    ? "border-primary bg-primary/5"
                    : "border-border/80 bg-background/40 hover:border-primary/40",
                )}
              >
                <span className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
                  <Upload className="size-5" />
                </span>
                <p className="mt-4 text-sm font-medium">Drop a bookmarks file here</p>
                <p className="mt-1 max-w-sm text-xs leading-5 text-muted-foreground">
                  Chrome, Edge, Firefox or Safari bookmarks, or a LinkVault JSON/CSV export.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  className="mt-4 rounded-full"
                  onClick={() => input.current?.click()}
                >
                  Choose file
                </Button>
                <input
                  ref={input}
                  type="file"
                  accept={IMPORT_ACCEPT}
                  className="sr-only"
                  onChange={(e) => {
                    void handleFile(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </div>

              <div className="grid gap-2 text-xs text-muted-foreground sm:grid-cols-3">
                <div className="rounded-xl border border-border/60 bg-card/40 p-3">
                  <FolderTree className="mb-2 size-4 text-primary" />
                  Folders are recreated from bookmark paths.
                </div>
                <div className="rounded-xl border border-border/60 bg-card/40 p-3">
                  <Link2 className="mb-2 size-4 text-primary" />
                  Duplicate links are skipped automatically.
                </div>
                <div className="rounded-xl border border-border/60 bg-card/40 p-3">
                  <FileJson className="mb-2 size-4 text-primary" />
                  Up to 5,000 items or 10 MB per file.
                </div>
              </div>
            </div>
          )}

          {stage === "review" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/70 bg-background/40 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{fileName}</p>
                  {review ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {FORMAT_LABEL[review.parsed.format]} ·{" "}
                      {review.parsed.records.length.toLocaleString()} entries read
                    </p>
                  ) : (
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Loader2 className="size-3 animate-spin" /> Checking for duplicates…
                    </p>
                  )}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="rounded-full"
                  onClick={() => input.current?.click()}
                  disabled={checking}
                >
                  <RotateCcw /> Change
                </Button>
                <input
                  ref={input}
                  type="file"
                  accept={IMPORT_ACCEPT}
                  className="sr-only"
                  onChange={(e) => {
                    void handleFile(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </div>

              {checking ? (
                <div className="space-y-3 rounded-2xl border border-border/60 bg-card/40 p-5">
                  <div className="flex items-center gap-2 text-sm">
                    <Loader2 className="size-4 animate-spin text-primary" />
                    Checking your vault for existing links…
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div className="h-full w-1/3 animate-pulse rounded-full bg-primary/60" />
                  </div>
                </div>
              ) : review ? (
                <>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      [pending.toLocaleString(), "ready to import"],
                      [duplicateCount.toLocaleString(), "duplicates skipped"],
                      [folderCount.toLocaleString(), "folders"],
                    ].map(([value, label]) => (
                      <div
                        key={label}
                        className="rounded-2xl border border-border/60 bg-card/40 p-3"
                      >
                        <p className="font-display text-xl font-semibold">{value}</p>
                        <p className="mt-0.5 text-[11px] leading-4 text-muted-foreground">
                          {label}
                        </p>
                      </div>
                    ))}
                  </div>

                  {review.parsed.warnings.map((warning) => (
                    <p
                      key={warning}
                      className="flex items-start gap-2 rounded-xl bg-warning/10 px-3 py-2 text-xs leading-5 text-warning-foreground"
                    >
                      <AlertTriangle className="mt-0.5 size-3.5 shrink-0" /> {warning}
                    </p>
                  ))}

                  <div className="overflow-hidden rounded-2xl border border-border/70">
                    {review.parsed.records.slice(0, 8).map((record, index) => {
                      const duplicate = review.duplicates.has(index);
                      const note = record.kind === "note";
                      return (
                        <div
                          key={`${record.normalizedUrl ?? record.title}-${index}`}
                          className={cn(
                            "flex items-center gap-3 border-b border-border/50 px-3 py-2.5 last:border-b-0",
                            duplicate && "opacity-45",
                          )}
                        >
                          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted/60 text-muted-foreground">
                            {note ? (
                              <FileSpreadsheet className="size-4" />
                            ) : (
                              <Link2 className="size-4" />
                            )}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-medium">{record.title}</p>
                            <p className="mt-0.5 truncate font-mono text-[10px] text-muted-foreground">
                              {note
                                ? "Note"
                                : ((record.url ? domainOf(record.url) : null) ??
                                  KIND_LABEL[record.kind] ??
                                  "Link")}
                              {record.folderPath.length
                                ? ` · ${record.folderPath.join(" / ")}`
                                : ""}
                            </p>
                          </div>
                          {duplicate ? (
                            <span className="shrink-0 rounded-full bg-muted px-2 py-1 font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
                              Already saved
                            </span>
                          ) : (
                            <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" />
                          )}
                        </div>
                      );
                    })}
                    {review.parsed.records.length > 8 && (
                      <p className="px-3 py-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                        + {(review.parsed.records.length - 8).toLocaleString()} more
                      </p>
                    )}
                  </div>

                  <div className="flex items-start gap-3 rounded-2xl border border-border/60 bg-card/40 p-3">
                    <Checkbox
                      id="import-folders"
                      checked={createFolders}
                      onCheckedChange={(checked) => setCreateFolders(checked === true)}
                    />
                    <div>
                      <Label
                        htmlFor="import-folders"
                        className="cursor-pointer text-xs font-medium"
                      >
                        Recreate bookmark folders
                      </Label>
                      <p className="mt-0.5 text-[11px] leading-4 text-muted-foreground">
                        Nested paths become folders. Existing names are reused.
                      </p>
                    </div>
                  </div>
                </>
              ) : null}
            </div>
          )}

          {stage === "importing" && (
            <div className="space-y-5 py-3">
              <div className="flex items-center gap-3 rounded-2xl border border-border/70 bg-card/40 p-4">
                <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
                  <Loader2 className="size-5 animate-spin" />
                </span>
                <div>
                  <p className="text-sm font-medium">Building your vault…</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Keep this tab open. Large imports can take a minute.
                  </p>
                </div>
              </div>
              <div>
                <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    {progress?.phase === "folders"
                      ? "Creating folders"
                      : progress?.phase === "tags"
                        ? "Adding tags"
                        : "Saving items"}
                  </span>
                  <span>
                    {progress?.phase === "folders"
                      ? ""
                      : `${(progress?.done ?? 0).toLocaleString()} / ${(progress?.total ?? 0).toLocaleString()}`}
                  </span>
                </div>
                <Progress value={progressValue} />
              </div>
            </div>
          )}

          {stage === "done" && summary && (
            <div className="space-y-4 py-2 text-center">
              <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-success/10 text-success">
                <CheckCircle2 className="size-7" />
              </span>
              <div>
                <h3 className="font-display text-xl font-semibold">Your library is in.</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Imported {summary.imported.toLocaleString()} items
                  {summary.foldersCreated
                    ? `, created ${summary.foldersCreated.toLocaleString()} folders`
                    : ""}
                  {summary.tagsLinked
                    ? `, and linked ${summary.tagsLinked.toLocaleString()} tags`
                    : ""}
                  .
                </p>
                {summary.duplicatesSkipped > 0 && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    {summary.duplicatesSkipped.toLocaleString()} duplicate links were skipped.
                  </p>
                )}
              </div>
            </div>
          )}

          {stage === "error" && (
            <div className="space-y-4 py-2">
              <div className="flex items-start gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
                <AlertTriangle className="mt-0.5 size-5 shrink-0 text-destructive" />
                <div>
                  <p className="text-sm font-medium">Couldn’t finish that import</p>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">{error}</p>
                  {errorNote && (
                    <p className="mt-2 text-[11px] leading-4 text-muted-foreground">{errorNote}</p>
                  )}
                </div>
              </div>
              <Button type="button" variant="outline" onClick={reset}>
                <RotateCcw /> Choose another file
              </Button>
            </div>
          )}
        </div>

        <DialogFooter className="shrink-0 border-t px-5 py-3 sm:px-6">
          {stage === "review" && (
            <>
              <Button type="button" variant="ghost" onClick={() => close(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => void startImport()}
                disabled={checking || !pending}
                className="rounded-full"
              >
                Import {pending.toLocaleString()} {pending === 1 ? "item" : "items"}
                <ArrowRight />
              </Button>
            </>
          )}
          {stage === "done" && (
            <Button type="button" onClick={() => close(false)} className="rounded-full">
              Back to settings
            </Button>
          )}
          {stage === "error" && (
            <Button type="button" variant="ghost" onClick={() => close(false)}>
              Close
            </Button>
          )}
          {stage === "choose" && (
            <p className="mr-auto font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
              HTML · JSON · CSV
            </p>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Label({
  htmlFor,
  children,
  className,
}: {
  htmlFor: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label htmlFor={htmlFor} className={className}>
      {children}
    </label>
  );
}
