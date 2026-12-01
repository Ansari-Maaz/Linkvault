import { Link } from "@tanstack/react-router";
import { motion, useReducedMotion } from "motion/react";
import { FileUp, Pin, Star, Trash2, GitFork } from "lucide-react";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { KIND_LABEL, useFolders, useRecordView, useTrashItem, type Item } from "@/lib/vault";
import { fileExtension, formatBytes, parseVaultFile } from "@/lib/files";
import { Favicon, KindIcon, PreviewImage, repoParts } from "./ItemVisual";
import { ItemActions, useItemToggles } from "./ItemActions";
import { Button } from "@/components/ui/button";

export type ViewMode = "grid" | "list" | "compact";

/** Multi-select state shared by a list. Present only while the user is selecting. */
export type Selection = { ids: Set<string>; toggle: (id: string) => void };

function SelectBox({ checked, className }: { checked: boolean; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-6 place-items-center rounded-full border-2 bg-card/95 shadow-card backdrop-blur transition-all duration-200",
        checked ? "border-primary bg-primary text-primary-foreground" : "border-border",
        className,
      )}
    >
      {checked && (
        <svg
          viewBox="0 0 16 16"
          className="size-3.5"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.4}
        >
          <path d="M3.5 8.5 6.5 11.5 12.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </span>
  );
}

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function visits(count: number | null | undefined) {
  const n = count ?? 0;
  return n === 0 ? "Not visited" : `Visited ${n} ${n === 1 ? "time" : "times"}`;
}

function Badges({ item }: { item: Item }) {
  return (
    <span className="flex items-center gap-1.5">
      {item.is_pinned && <Pin className="size-3.5 fill-pin text-pin" aria-label="Pinned" />}
      {item.is_favorite && (
        <Star className="size-3.5 fill-favorite text-favorite" aria-label="Favorite" />
      )}
    </span>
  );
}

function Tags({ item, max = 3 }: { item: Item; max?: number }) {
  const tags = (item.item_tags ?? []).map((t) => t.tags).filter(Boolean) as {
    id: string;
    name: string;
  }[];
  if (!tags.length) return null;
  return (
    <span className="flex flex-wrap gap-1.5">
      {tags.slice(0, max).map((t) => (
        <Link
          key={t.id}
          to="/items"
          search={{ tag: t.id }}
          onClick={(e) => e.stopPropagation()}
          className="rounded-full border border-primary/10 bg-primary/5 px-2.5 py-0.5 font-mono text-[10px] text-primary transition-colors hover:border-primary/30 hover:bg-primary/10"
        >
          #{t.name}
        </Link>
      ))}
      {tags.length > max && (
        <span className="font-mono text-[10px] text-muted-foreground">+{tags.length - max}</span>
      )}
    </span>
  );
}

function subtitle(item: Item) {
  if (item.kind === "repo") {
    const { owner } = repoParts(item.url);
    return owner ? `github.com/${owner}` : item.domain;
  }
  if (item.kind === "note") return `Note · updated ${fmtDate(item.updated_at)}`;
  const file = parseVaultFile(item.content);
  if (file) return `${fileExtension(file.name).toUpperCase()} · ${formatBytes(file.size)}`;
  return item.site_name || item.domain;
}

export function ItemCard({
  item,
  view,
  handle,
  selection,
}: {
  item: Item;
  view: ViewMode;
  handle?: React.ReactNode;
  selection?: Selection;
}) {
  const { data: folders } = useFolders();
  const folder = folders?.find((f) => f.id === item.folder_id);
  const file = parseVaultFile(item.content);
  const trackView = useRecordView();
  const checked = !!selection?.ids.has(item.id);
  // While selecting, a click on the card toggles it instead of opening the item.
  const detail = {
    to: "/item/$id" as const,
    params: { id: item.id },
    onClick: (e: React.MouseEvent) => {
      if (selection) {
        e.preventDefault();
        selection.toggle(item.id);
        return;
      }
      trackView(item);
    },
  };
  const reduce = useReducedMotion();

  const hover = reduce
    ? undefined
    : { y: -5, transition: { type: "spring" as const, stiffness: 320, damping: 24 } };

  if (view === "grid") {
    return (
      <motion.article
        initial={reduce ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        whileHover={hover}
        className="group relative flex h-full flex-col overflow-hidden rounded-[22px] border border-border/70 bg-card/70 shadow-card backdrop-blur-sm transition-[border-color,box-shadow] duration-300 hover:border-primary/40 hover:shadow-lift"
      >
        <Link
          {...detail}
          className="relative block aspect-[16/9] overflow-hidden border-b bg-muted"
          aria-label={item.title}
        >
          <PreviewImage item={item} />
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-primary/25 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          />
          {item.kind === "video" && (
            <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full border border-background/40 bg-background/90 px-2.5 py-1 text-[11px] font-medium shadow-sm backdrop-blur">
              <KindIcon kind="video" domain={item.domain} className="size-3.5 text-destructive" />{" "}
              Video
            </span>
          )}
          {item.kind === "repo" && (
            <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full border border-background/40 bg-background/90 px-2.5 py-1 font-mono text-[11px] shadow-sm backdrop-blur">
              <GitFork className="size-3" /> {repoParts(item.url).repo}
            </span>
          )}
          {file && (
            <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full border border-background/40 bg-background/90 px-2.5 py-1 font-mono text-[11px] uppercase shadow-sm backdrop-blur">
              <FileUp className="size-3 text-primary" /> {fileExtension(file.name)}
            </span>
          )}
        </Link>
        {handle && <div className="absolute left-2.5 top-2.5 z-10">{handle}</div>}
        {selection && (
          <button
            type="button"
            role="checkbox"
            aria-checked={checked}
            aria-label={`Select ${item.title}`}
            onClick={() => selection.toggle(item.id)}
            className="absolute right-2.5 top-2.5 z-10 rounded-full"
          >
            <SelectBox checked={checked} />
          </button>
        )}
        <div className="flex flex-1 flex-col gap-2 p-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Favicon item={item} className="size-4" />
            <span className="min-w-0 flex-1 truncate font-mono text-[11px]">{subtitle(item)}</span>
            <Badges item={item} />
          </div>
          <Link
            {...detail}
            className="line-clamp-2 text-[0.95rem] font-semibold leading-snug transition-colors hover:text-primary"
          >
            {item.title}
          </Link>
          {item.description && (
            <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
              {item.description}
            </p>
          )}
          <div className="mt-auto flex items-end justify-between gap-2 pt-2">
            <div className="min-w-0 space-y-2">
              <Tags item={item} />
              <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                {file ? "File" : KIND_LABEL[item.kind]} · {fmtDate(item.created_at)}
                {folder ? ` · ${folder.name}` : ""} · {visits(item.view_count)}
              </p>
            </div>
            <ItemActions item={item} />
          </div>
        </div>
      </motion.article>
    );
  }

  return (
    <SwipeRow item={item}>
      <motion.div
        initial={reduce ? false : { opacity: 0, x: -12 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className={cn(
          "flex items-center gap-3 bg-card/60 px-3.5 transition-colors hover:bg-accent/40",
          view === "compact" ? "py-2.5" : "py-3.5",
          handle && "pl-1.5",
        )}
      >
        {selection && (
          <button
            type="button"
            role="checkbox"
            aria-checked={checked}
            aria-label={`Select ${item.title}`}
            onClick={() => selection.toggle(item.id)}
            className="shrink-0 rounded-full"
          >
            <SelectBox checked={checked} />
          </button>
        )}
        {handle}
        {view === "list" ? (
          <Link
            {...detail}
            className="relative grid size-14 shrink-0 overflow-hidden rounded-xl border bg-muted sm:size-16"
            tabIndex={-1}
            aria-hidden
          >
            <PreviewImage item={item} compact />
          </Link>
        ) : null}
        {view !== "list" && <Favicon item={item} />}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Link
              {...detail}
              className="truncate font-semibold transition-colors hover:text-primary"
            >
              {item.title}
            </Link>
            <Badges item={item} />
          </div>
          {view === "list" && (
            <>
              <p className="truncate text-sm text-muted-foreground">
                {item.description || (file ? "Uploaded file" : subtitle(item))}
              </p>
              <div className="mt-1.5 flex items-center gap-2">
                <span className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
                  {subtitle(item)} · {fmtDate(item.created_at)}
                  {folder ? ` · ${folder.name}` : ""} · {visits(item.view_count)}
                </span>
                <span className="hidden sm:block">
                  <Tags item={item} max={2} />
                </span>
              </div>
            </>
          )}
        </div>
        {view === "compact" && (
          <span className="hidden font-mono text-[11px] text-muted-foreground md:block">
            {fmtDate(item.created_at)} · {visits(item.view_count)}
          </span>
        )}
        <ItemActions item={item} />
      </motion.div>
    </SwipeRow>
  );
}

/** Swipe right to favorite, left to move to Trash (with undo). Buttons remain available. */
function SwipeRow({ item, children }: { item: Item; children: React.ReactNode }) {
  const { toggleFavorite } = useItemToggles();
  const trash = useTrashItem();
  const start = useRef<{ x: number; y: number } | null>(null);
  const [dx, setDx] = useState(0);
  const locked = useRef<"x" | "y" | null>(null);
  const T = 90;

  return (
    <div className="relative overflow-hidden rounded-[22px] border border-border/60 bg-card/40 backdrop-blur-sm transition-colors hover:border-primary/40">
      <div className="absolute inset-0 flex items-center justify-between px-5" aria-hidden>
        <span
          className={cn(
            "flex items-center gap-2 text-sm font-medium text-favorite transition-opacity",
            dx > 20 ? "opacity-100" : "opacity-0",
          )}
        >
          <Star className="size-5" /> {item.is_favorite ? "Unfavorite" : "Favorite"}
        </span>
        <span
          className={cn(
            "flex items-center gap-2 text-sm font-medium text-destructive transition-opacity",
            dx < -20 ? "opacity-100" : "opacity-0",
          )}
        >
          Trash <Trash2 className="size-5" />
        </span>
      </div>
      <div
        className="relative touch-pan-y"
        style={{
          transform: `translateX(${dx}px)`,
          transition: start.current ? "none" : "transform .2s ease",
        }}
        onTouchStart={(e) => {
          start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
          locked.current = null;
        }}
        onTouchMove={(e) => {
          if (!start.current) return;
          const mx = e.touches[0].clientX - start.current.x;
          const my = e.touches[0].clientY - start.current.y;
          if (!locked.current && (Math.abs(mx) > 8 || Math.abs(my) > 8))
            locked.current = Math.abs(mx) > Math.abs(my) ? "x" : "y";
          if (locked.current === "x") setDx(Math.max(-140, Math.min(140, mx)));
        }}
        onTouchEnd={() => {
          if (dx > T) toggleFavorite(item);
          else if (dx < -T) trash(item);
          start.current = null;
          setDx(0);
        }}
      >
        {children}
      </div>
    </div>
  );
}

export function ItemGrid({
  items,
  view,
  selection,
}: {
  items: Item[];
  view: ViewMode;
  selection?: Selection;
}) {
  return (
    <div
      className={cn(
        view === "grid"
          ? "grid grid-cols-1 gap-4 min-[520px]:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
          : "flex flex-col gap-2",
      )}
    >
      {items.map((i) => (
        <ItemCard key={i.id} item={i} view={view} selection={selection} />
      ))}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="relative flex flex-col items-center overflow-hidden rounded-[28px] border border-dashed border-border/70 bg-card/30 px-6 py-20 text-center backdrop-blur-sm"
    >
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-0 size-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute inset-0 dot-grid opacity-[0.15]" />
      </div>
      <span className="relative mb-5 grid size-14 place-items-center rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/20 to-aurora-3/10 text-primary shadow-ember">
        {icon}
      </span>
      <h2 className="relative font-display text-2xl font-semibold tracking-tight">{title}</h2>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">{body}</p>
      {action && <div className="mt-6">{action}</div>}
    </motion.div>
  );
}

export { Button };
