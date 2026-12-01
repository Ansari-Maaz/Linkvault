import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import {
  CheckSquare,
  LayoutGrid,
  List,
  Pin,
  Rows3,
  Search,
  X,
  Plus,
  SlidersHorizontal,
} from "lucide-react";
import {
  effectiveSort,
  itemsQuery,
  KIND_LABEL,
  useFolders,
  useTags,
  type ItemFilter,
} from "@/lib/vault";
import { EmptyState, ItemGrid, type Selection, type ViewMode } from "./ItemCard";
import { BulkBar } from "./BulkBar";
import { SortableItemGrid } from "./SortableItemGrid";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useAddItem } from "./AddItemProvider";

export function useViewMode(): [ViewMode, (v: ViewMode) => void] {
  const [v, setV] = useState<ViewMode>("grid");
  useEffect(() => setV((localStorage.getItem("lv-view") as ViewMode) || "grid"), []);
  return [
    v,
    (n) => {
      localStorage.setItem("lv-view", n);
      setV(n);
    },
  ];
}

const ALL = "__all";

/**
 * Library view with combined filters. `fixed` filters come from the page (e.g. Favorites)
 * and `filter`/`onChange` hold user-adjusted ones (usually mirrored in the URL).
 */
export function ItemsView({
  fixed = {},
  filter,
  onChange,
  empty,
  hideFilters = [],
  toolbarActions,
}: {
  fixed?: ItemFilter;
  filter: ItemFilter;
  onChange: (f: ItemFilter) => void;
  empty: { icon: React.ReactNode; title: string; body: string };
  hideFilters?: ("kind" | "folder" | "tag" | "range")[];
  toolbarActions?: ReactNode;
}) {
  const [view, setView] = useViewMode();
  // Multi-select: `picking` shows checkboxes; `picked` holds selected item ids.
  const [picking, setPicking] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(() => new Set());
  const togglePick = (id: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const stopPicking = () => {
    setPicking(false);
    setPicked(new Set());
  };
  const selection: Selection | undefined = picking
    ? { ids: picked, toggle: togglePick }
    : undefined;
  const [q, setQ] = useState(filter.q ?? "");
  const { data: folders } = useFolders();
  const { data: tags } = useTags();
  const { openAdd } = useAddItem();
  const reduce = useReducedMotion();
  const merged = { ...filter, ...fixed };
  const { data, isLoading, error } = useQuery(itemsQuery(merged));
  const sortable = effectiveSort(merged) === "custom" && !merged.trash;
  const showPinnedSection = !merged.pinned && !merged.trash;
  const pinnedItems = showPinnedSection ? (data ?? []).filter((i) => i.is_pinned) : [];
  const restItems = showPinnedSection ? (data ?? []).filter((i) => !i.is_pinned) : (data ?? []);

  useEffect(() => {
    const t = setTimeout(() => {
      if ((filter.q ?? "") !== q) onChange({ ...filter, q: q || undefined });
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const set = (k: keyof ItemFilter, v: string) =>
    onChange({ ...filter, [k]: v === ALL ? undefined : v });
  const active = (["kind", "folder", "tag", "range", "q", "domain"] as const).filter(
    (k) => filter[k],
  );

  const rise = reduce
    ? {}
    : {
        initial: { opacity: 0, y: 14 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const },
      };

  return (
    <div>
      <motion.div {...rise} className="mb-6 space-y-3">
        <div className="flex gap-2">
          {!fixed.trash && (
            <Button
              variant={picking ? "secondary" : "outline"}
              className="h-10 shrink-0 rounded-full"
              aria-pressed={picking}
              onClick={() => (picking ? stopPicking() : setPicking(true))}
            >
              <CheckSquare /> {picking ? "Done" : "Select"}
            </Button>
          )}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search titles, links, files…"
              className="pl-11"
              aria-label="Search within results"
            />
          </div>
          <ToggleGroup
            type="single"
            value={view}
            onValueChange={(v) => v && setView(v as ViewMode)}
            variant="outline"
            className="hidden rounded-full bg-card p-1 shadow-card sm:flex"
          >
            <ToggleGroupItem value="grid" aria-label="Grid view" className="rounded-full">
              <LayoutGrid />
            </ToggleGroupItem>
            <ToggleGroupItem value="list" aria-label="List view" className="rounded-full">
              <List />
            </ToggleGroupItem>
            <ToggleGroupItem value="compact" aria-label="Compact view" className="rounded-full">
              <Rows3 />
            </ToggleGroupItem>
          </ToggleGroup>
        </div>

        <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-2 scrollbar-none sm:mx-0 sm:flex-wrap sm:px-0">
          <span className="hidden shrink-0 items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground sm:inline-flex">
            <SlidersHorizontal className="size-3.5" /> Filter
          </span>
          {!hideFilters.includes("kind") && (
            <FilterSelect
              label="Type"
              value={filter.kind}
              onChange={(v) => set("kind", v)}
              options={Object.entries(KIND_LABEL)
                .filter(([k]) => k !== "article")
                .map(([k, l]) => [k, l])}
            />
          )}
          {!hideFilters.includes("folder") && (
            <FilterSelect
              label="Folder"
              value={filter.folder}
              onChange={(v) => set("folder", v)}
              options={[
                ["none", "No folder"],
                ...(folders ?? []).map((f) => [f.id, f.name] as [string, string]),
              ]}
            />
          )}
          {!hideFilters.includes("tag") && (
            <FilterSelect
              label="Tag"
              value={filter.tag}
              onChange={(v) => set("tag", v)}
              options={(tags ?? []).map((t) => [t.id, `#${t.name}`])}
            />
          )}
          {!hideFilters.includes("range") && (
            <FilterSelect
              label="Added"
              value={filter.range}
              onChange={(v) => set("range", v)}
              options={[
                ["today", "Today"],
                ["7d", "Last 7 days"],
                ["30d", "Last 30 days"],
                ["90d", "Last 90 days"],
              ]}
            />
          )}
          {!fixed.sort && (
            <Select
              value={effectiveSort(filter)}
              onValueChange={(v) => set("sort", v === "custom" ? ALL : v)}
            >
              <SelectTrigger
                className="h-9 w-auto shrink-0 gap-1.5 rounded-full border bg-card px-3 text-xs"
                aria-label="Sort"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="custom">My order (drag to arrange)</SelectItem>
                <SelectItem value="new">Newest first</SelectItem>
                <SelectItem value="old">Oldest first</SelectItem>
                <SelectItem value="az">A → Z</SelectItem>
                <SelectItem value="viewed">Recently opened</SelectItem>
                <SelectItem value="updated">Recently updated</SelectItem>
                <SelectItem value="popular">Most opened</SelectItem>
              </SelectContent>
            </Select>
          )}
          {active.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-9 shrink-0"
              onClick={() => {
                setQ("");
                onChange({});
              }}
            >
              <X /> Clear all
            </Button>
          )}
        </div>
        {toolbarActions && (
          <div className="flex flex-wrap items-center gap-2 sm:justify-end">{toolbarActions}</div>
        )}
        {filter.domain && (
          <p className="text-sm text-muted-foreground">
            Showing items from <span className="font-medium text-foreground">{filter.domain}</span>
          </p>
        )}
      </motion.div>

      <AnimatePresence mode="wait" initial={false}>
        {isLoading ? (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            aria-busy="true"
            aria-label="Loading items"
            className={
              view === "grid"
                ? "grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
                : "space-y-2 rounded-2xl border border-border/60 bg-card/30 p-2"
            }
          >
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className={
                  view === "grid"
                    ? "overflow-hidden rounded-[22px] border border-border/60 bg-card/50"
                    : "flex items-center gap-3 rounded-xl bg-card/40 p-3"
                }
              >
                <div
                  className={
                    view === "grid"
                      ? "aspect-[16/9] animate-pulse bg-muted/70"
                      : "size-10 shrink-0 animate-pulse rounded-lg bg-muted/70"
                  }
                />
                <div className={view === "grid" ? "space-y-2 p-4" : "min-w-0 flex-1 space-y-2"}>
                  <div className="h-3 w-4/5 animate-pulse rounded-full bg-muted/70" />
                  <div className="h-2.5 w-1/2 animate-pulse rounded-full bg-muted/50" />
                </div>
              </div>
            ))}
          </motion.div>
        ) : error ? (
          <motion.p
            key="error"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-sm text-destructive"
          >
            Couldn't load items: {(error as Error).message}
          </motion.p>
        ) : data && data.length ? (
          <motion.div
            key="results"
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <p className="mb-4 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              {data.length} item{data.length === 1 ? "" : "s"}
              {pinnedItems.length > 0 && (
                <span className="ml-1 font-sans normal-case tracking-normal">
                  · {pinnedItems.length} pinned
                </span>
              )}
              {sortable && restItems.length > 1 && (
                <span className="ml-1 font-sans normal-case tracking-normal">
                  · Drag the handle to rearrange
                </span>
              )}
            </p>
            {pinnedItems.length > 0 && (
              <section aria-labelledby="pinned-items-heading" className="mb-8">
                <div className="mb-3 flex items-center gap-2.5">
                  <span className="grid size-8 place-items-center rounded-xl border border-pin/25 bg-pin/10 text-pin">
                    <Pin className="size-4 fill-pin" />
                  </span>
                  <h2
                    id="pinned-items-heading"
                    className="font-display text-lg font-semibold tracking-tight"
                  >
                    Pinned
                  </h2>
                  <span className="rounded-full border border-border/60 bg-background/50 px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                    {pinnedItems.length}
                  </span>
                  <span
                    aria-hidden
                    className="h-px flex-1 bg-gradient-to-r from-border via-pin/25 to-transparent"
                  />
                </div>
                <ItemGrid items={pinnedItems} view={view} selection={selection} />
              </section>
            )}
            {restItems.length > 0 && (
              <section aria-labelledby={pinnedItems.length > 0 ? "other-items-heading" : undefined}>
                {pinnedItems.length > 0 && (
                  <div className="mb-3 flex items-center gap-2.5">
                    <h2
                      id="other-items-heading"
                      className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground"
                    >
                      Everything else
                    </h2>
                    <span aria-hidden className="h-px flex-1 bg-border/60" />
                  </div>
                )}
                <SortableItemGrid
                  items={restItems}
                  view={view}
                  filter={merged}
                  sortable={sortable}
                  selection={selection}
                />
              </section>
            )}
            {restItems.length === 0 && pinnedItems.length > 0 && (
              <p className="rounded-xl border border-border/60 bg-card/50 px-4 py-3 text-sm text-muted-foreground">
                Everything matching this view is pinned.
              </p>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="empty"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <EmptyState
              {...(active.length
                ? {
                    icon: <Search />,
                    title: "No matches",
                    body: "Try removing a filter or searching for something else.",
                  }
                : empty)}
              action={
                !active.length && !fixed.trash ? (
                  <Button onClick={() => openAdd({ folderId: fixed.folder })}>
                    <Plus /> Add item
                  </Button>
                ) : undefined
              }
            />
          </motion.div>
        )}
      </AnimatePresence>
      {picking && data && (
        <BulkBar items={data.filter((i) => picked.has(i.id))} onDone={stopPicking} />
      )}
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value?: string;
  onChange: (v: string) => void;
  options: [string, string][];
}) {
  return (
    <Select value={value ?? ALL} onValueChange={onChange}>
      <SelectTrigger
        className={`h-9 w-auto shrink-0 gap-1.5 rounded-full border bg-card px-3 text-xs transition-colors ${value ? "border-primary/40 bg-primary/5 text-primary" : ""}`}
        aria-label={label}
      >
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>Any {label.toLowerCase()}</SelectItem>
        {options.map(([v, l]) => (
          <SelectItem key={v} value={v}>
            {l}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
