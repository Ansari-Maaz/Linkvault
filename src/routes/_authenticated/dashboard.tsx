import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from "recharts";
import {
  Activity,
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  ChevronDown,
  Eye,
  EyeOff,
  Folder,
  GripVertical,
  Hash,
  Layers,
  Link2,
  Maximize2,
  Minimize2,
  FileUp,
  Pin,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Star,
  Clock,
} from "lucide-react";
import {
  activityQuery,
  itemsQuery,
  KIND_LABEL,
  statsQuery,
  useFolders,
  useTags,
} from "@/lib/vault";
import { isFileItem } from "@/lib/files";
import { supabase } from "@/integrations/supabase/client";
import { Favicon } from "@/components/items/ItemVisual";
import { useAddItem } from "@/components/items/AddItemProvider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { isDevAuthBypass } from "@/lib/dev-auth";
import { toast } from "sonner";
import type { Json } from "@/integrations/supabase/types";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — LinkVault" },
      { name: "description", content: "Your personal knowledge vault at a glance." },
      { property: "og:title", content: "LinkVault — Everything Worth Saving" },
      { property: "og:description", content: "Your personal knowledge vault at a glance." },
    ],
  }),
  component: Dashboard,
});

type WidgetId =
  | "overview"
  | "pinned"
  | "pinnedFolders"
  | "favorites"
  | "recent"
  | "weekly"
  | "kinds"
  | "folders"
  | "tags"
  | "activity";
type W = { id: WidgetId; hidden?: boolean; collapsed?: boolean; wide?: boolean };
const TITLES: Record<WidgetId, string> = {
  overview: "Overview",
  pinned: "Pinned items",
  pinnedFolders: "Pinned folders",
  favorites: "Favorites",
  recent: "Recently added",
  weekly: "Saving activity",
  kinds: "Content types",
  folders: "Folders",
  tags: "Popular tags",
  activity: "Recent activity",
};
const DEFAULT: W[] = [
  { id: "overview", wide: true },
  { id: "pinned" },
  { id: "recent" },
  { id: "favorites" },
  { id: "weekly" },
  { id: "kinds" },
  { id: "pinnedFolders" },
  { id: "folders" },
  { id: "tags" },
  { id: "activity" },
];

function normalize(saved: unknown): W[] {
  const arr = Array.isArray(saved) ? (saved as W[]).filter((w) => w && TITLES[w.id]) : [];
  const ids = new Set(arr.map((w) => w.id));
  return [...arr, ...DEFAULT.filter((d) => !ids.has(d.id))];
}

function useLayout() {
  const { user, session } = useAuth();
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["prefs"],
    queryFn: async () =>
      (await supabase.from("user_preferences").select("dashboard").maybeSingle()).data,
  });
  const [layout, setLayout] = useState<W[]>(DEFAULT);
  useEffect(() => {
    if (data) setLayout(normalize((data.dashboard as { widgets?: unknown })?.widgets));
  }, [data]);
  const save = async (next: W[]) => {
    setLayout(next);
    // Dev bypass has no real user row, so keep layout changes local instead of writing to RLS-protected tables.
    if (isDevAuthBypass && !session) return;
    const { error } = await supabase.from("user_preferences").upsert({
      user_id: user!.id,
      dashboard: { widgets: next } as unknown as Json,
      updated_at: new Date().toISOString(),
    });
    if (error) toast.error("Couldn't save layout");
    qc.setQueryData(["prefs"], { dashboard: { widgets: next } });
  };
  return [layout, save] as const;
}

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const SPRING = { type: "spring" as const, stiffness: 300, damping: 22 };

function rise(reduce: boolean | null, delay = 0, y = 22) {
  return {
    initial: { opacity: 0, y: reduce ? 0 : y },
    animate: { opacity: 1, y: 0 },
    transition: { duration: reduce ? 0 : 0.6, delay: reduce ? 0 : delay, ease: EASE },
  };
}

function container(reduce: boolean | null, each = 0.05) {
  return { hidden: {}, show: { transition: { staggerChildren: reduce ? 0 : each } } };
}

function cell(reduce: boolean | null) {
  return {
    hidden: { opacity: 0, y: reduce ? 0 : 14, scale: reduce ? 1 : 0.97 },
    show: { opacity: 1, y: 0, scale: 1, transition: { duration: reduce ? 0 : 0.45, ease: EASE } },
  };
}

function AnimatedNumber({ value }: { value: number }) {
  const reduce = useReducedMotion();
  return (
    <span className="inline-block tabular-nums">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={value}
          initial={{ opacity: 0, y: reduce ? 0 : 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: reduce ? 0 : -10 }}
          transition={{ duration: reduce ? 0 : 0.28, ease: EASE }}
          className="block"
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function Dashboard() {
  const { user } = useAuth();
  const { openAdd } = useAddItem();
  const [layout, save] = useLayout();
  const [editing, setEditing] = useState(false);
  const [drag, setDrag] = useState<number | null>(null);
  const { data: stats } = useQuery(statsQuery);
  const reduce = useReducedMotion();
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const name = (user?.user_metadata?.full_name as string | undefined)?.split(" ")[0];

  const patch = (i: number, p: Partial<W>) =>
    save(layout.map((w, j) => (j === i ? { ...w, ...p } : w)));
  const move = (from: number, to: number) => {
    if (to < 0 || to >= layout.length) return;
    const next = [...layout];
    const [w] = next.splice(from, 1);
    next.splice(to, 0, w);
    save(next);
  };

  return (
    <>
      <motion.div
        {...rise(reduce, 0)}
        className="relative mb-8 flex flex-wrap items-end justify-between gap-5"
      >
        <div>
          <motion.div
            {...rise(reduce, 0.04)}
            className="mb-2 flex items-center gap-2 font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-primary"
          >
            <span className="inline-block size-1.5 rounded-full bg-primary shadow-[0_0_12px_var(--primary)]" />
            Personal library <span className="text-muted-foreground/40">/</span>{" "}
            <span className="text-muted-foreground">overview</span>
          </motion.div>
          <motion.p
            {...rise(reduce, 0.08)}
            className="font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground"
          >
            {new Date().toLocaleDateString(undefined, {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </motion.p>
          <motion.h1
            {...rise(reduce, 0.12)}
            className="mt-2 max-w-2xl font-display text-[clamp(2.4rem,5vw,3.8rem)] font-semibold leading-[0.98] tracking-[-0.045em] text-balance"
          >
            {greet}
            {name ? <span className="text-gradient-violet">, {name}</span> : null}
            <span className="text-primary">.</span>
          </motion.h1>
        </div>
        <motion.div {...rise(reduce, 0.16)} className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() => openAdd({ mode: "file" })}
            className="hidden sm:inline-flex"
          >
            <FileUp /> File
          </Button>
          <Button variant={editing ? "default" : "outline"} onClick={() => setEditing(!editing)}>
            <SlidersHorizontal /> {editing ? "Done" : "Customize"}
          </Button>
          <motion.div
            whileHover={reduce ? undefined : { y: -3, scale: 1.02, transition: SPRING }}
            whileTap={reduce ? undefined : { scale: 0.97 }}
          >
            <Button onClick={() => openAdd()} className="hidden ember-glow sm:inline-flex">
              <Plus /> Add link
            </Button>
          </motion.div>
        </motion.div>
      </motion.div>

      <AnimatePresence>
        {stats && stats.length === 0 && !editing && (
          <motion.div
            {...rise(reduce, 0.2)}
            exit={{ opacity: 0, y: reduce ? 0 : -8 }}
            className="glass paper-grain hairline mb-6 flex flex-col items-start gap-4 rounded-[20px] bg-gradient-to-br from-accent to-card p-6 sm:flex-row sm:items-center"
          >
            <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary ember-glow">
              <Sparkles className="size-6" strokeWidth={1.75} />
            </div>
            <div className="flex-1">
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-primary">
                A fresh start
              </p>
              <h2 className="mt-1 font-display text-lg font-semibold">Your vault is ready</h2>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                Paste any link — LinkVault fills in the title, description and image for you. Tip:
                press Ctrl/⌘ V anywhere to save a copied link.
              </p>
            </div>
            <Button onClick={() => openAdd()} className="ember-glow">
              <Plus /> Save your first link
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {editing && (
          <motion.div
            initial={{ opacity: 0, y: reduce ? 0 : -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduce ? 0 : -8 }}
            className="hairline mb-4 flex flex-wrap items-center gap-3 rounded-xl border-dashed bg-card/60 p-3 text-sm text-muted-foreground"
          >
            Drag cards, or use the arrows, to rearrange. Hide, collapse or widen any card.
            <Button size="sm" variant="ghost" className="ml-auto" onClick={() => save(DEFAULT)}>
              <RotateCcw /> Restore default
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div layout className="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {layout.map((w, i) => {
            if (w.hidden && !editing) return null;
            return (
              <motion.section
                key={w.id}
                layout
                draggable={editing}
                onDragStart={() => setDrag(i)}
                onDragOver={(e) => editing && e.preventDefault()}
                onDrop={() => {
                  if (drag !== null && drag !== i) move(drag, i);
                  setDrag(null);
                }}
                initial={{ opacity: 0, y: reduce ? 0 : 20, scale: reduce ? 1 : 0.98 }}
                animate={{ opacity: w.hidden ? 0.5 : 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: reduce ? 1 : 0.96 }}
                transition={{
                  duration: reduce ? 0 : 0.45,
                  delay: reduce ? 0 : Math.min(i, 8) * 0.045,
                  ease: EASE,
                  layout: { type: "spring", stiffness: 350, damping: 30 },
                }}
                whileHover={editing || reduce ? undefined : { y: -4, transition: SPRING }}
                className={cn(
                  "group flex min-w-0 flex-col rounded-[24px] border border-border/70 bg-card/60 shadow-card backdrop-blur-sm transition-colors hover:border-primary/30",
                  w.wide && "lg:col-span-2 2xl:col-span-3",
                  editing && "cursor-grab ring-1 ring-dashed ring-border",
                  drag === i && "opacity-40",
                )}
              >
                <header className="flex items-center gap-2 px-4 pt-3.5">
                  {editing && <GripVertical className="size-4 text-muted-foreground" />}
                  <h2 className="flex-1 font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                    {TITLES[w.id]}
                  </h2>
                  {editing ? (
                    <span className="flex">
                      <IconBtn label="Move up" onClick={() => move(i, i - 1)}>
                        <ArrowUp />
                      </IconBtn>
                      <IconBtn label="Move down" onClick={() => move(i, i + 1)}>
                        <ArrowDown />
                      </IconBtn>
                      <IconBtn
                        label={w.wide ? "Make narrow" : "Make wide"}
                        onClick={() => patch(i, { wide: !w.wide })}
                      >
                        {w.wide ? <Minimize2 /> : <Maximize2 />}
                      </IconBtn>
                      <IconBtn
                        label={w.hidden ? "Show" : "Hide"}
                        onClick={() => patch(i, { hidden: !w.hidden })}
                      >
                        {w.hidden ? <EyeOff /> : <Eye />}
                      </IconBtn>
                    </span>
                  ) : (
                    <IconBtn
                      label={w.collapsed ? "Expand" : "Collapse"}
                      onClick={() => patch(i, { collapsed: !w.collapsed })}
                    >
                      <ChevronDown
                        className={cn("transition-transform", w.collapsed && "-rotate-90")}
                      />
                    </IconBtn>
                  )}
                </header>
                <div className="mx-4 mt-3 h-px bg-gradient-to-r from-border via-primary/25 to-transparent" />
                <AnimatePresence initial={false}>
                  {!w.collapsed && (
                    <motion.div
                      key="body"
                      initial={{ opacity: 0, height: reduce ? 0 : 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: reduce ? 0 : 0.3, ease: EASE }}
                      className="min-w-0 flex-1 overflow-hidden"
                    >
                      <div className="p-4">
                        <Widget id={w.id} />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.section>
            );
          })}
        </AnimatePresence>
      </motion.div>
    </>
  );
}

function IconBtn({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Button
      variant="ghost"
      size="icon"
      className="size-7 rounded-lg hover:bg-accent hover:text-primary"
      aria-label={label}
      title={label}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}

function Widget({ id }: { id: WidgetId }) {
  switch (id) {
    case "overview":
      return <Overview />;
    case "pinned":
      return <ItemList mode="pinned" empty="Pin items for quick access." more="/pinned" />;
    case "favorites":
      return <ItemList mode="favorites" empty="Star items you love." more="/favorites" />;
    case "recent":
      return <ItemList mode="recent" empty="Nothing saved yet." more="/items" />;
    case "weekly":
      return <Weekly />;
    case "kinds":
      return <Kinds />;
    case "pinnedFolders":
      return <FolderList pinnedOnly />;
    case "folders":
      return <FolderList />;
    case "tags":
      return <TagCloud />;
    case "activity":
      return <ActivityFeed />;
  }
}

function Overview() {
  const reduce = useReducedMotion();
  const { data } = useQuery(statsQuery);
  const { data: folders } = useFolders();
  const d = data ?? [];
  const weekAgo = Date.now() - 7 * 864e5;
  const tiles = [
    { label: "Total saved", value: d.length, icon: Layers, to: "/items" as const, search: {} },
    {
      label: "Links",
      value: d.filter((i) => i.kind === "link" || i.kind === "article").length,
      icon: Link2,
      to: "/items" as const,
      search: { kind: "link" },
    },
    {
      label: "Files",
      value: d.filter((i) => isFileItem(i)).length,
      icon: FileUp,
      to: "/items" as const,
      search: { kind: "file" },
    },
    {
      label: "Folders",
      value: folders?.length ?? 0,
      icon: Folder,
      to: "/folders" as const,
      search: {},
    },
    {
      label: "Favorites",
      value: d.filter((i) => i.is_favorite).length,
      icon: Star,
      to: "/favorites" as const,
      search: {},
    },
    {
      label: "Pinned",
      value: d.filter((i) => i.is_pinned).length,
      icon: Pin,
      to: "/pinned" as const,
      search: {},
    },
    {
      label: "This week",
      value: d.filter((i) => Date.parse(i.created_at) > weekAgo).length,
      icon: Clock,
      to: "/items" as const,
      search: { range: "7d" },
    },
  ];
  return (
    <motion.div
      variants={container(reduce)}
      initial="hidden"
      animate="show"
      className="grid grid-cols-2 gap-2 min-[480px]:grid-cols-3 md:grid-cols-5 xl:grid-cols-7"
    >
      {tiles.map((t) => (
        <motion.div
          key={t.label}
          variants={cell(reduce)}
          whileHover={reduce ? undefined : { y: -3, scale: 1.02, transition: SPRING }}
          whileTap={reduce ? undefined : { scale: 0.98 }}
        >
          <Link
            to={t.to}
            search={t.search as never}
            className="group block rounded-xl border border-border/70 bg-background/50 p-3 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:bg-accent/50 hover:shadow-ember"
          >
            <t.icon
              className="size-4 text-muted-foreground transition-colors group-hover:text-primary"
              strokeWidth={1.75}
            />
            <p className="mt-3 font-display text-2xl font-semibold leading-none">
              <AnimatedNumber value={t.value} />
            </p>
            <p className="mt-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              {t.label}
            </p>
          </Link>
        </motion.div>
      ))}
    </motion.div>
  );
}

function ItemList({
  mode,
  empty,
  more,
}: {
  mode: "pinned" | "favorites" | "recent";
  empty: string;
  more: string;
}) {
  const reduce = useReducedMotion();
  // One shared list powers all three widgets, avoiding duplicate requests and
  // making the dashboard reuse the Items page cache instantly.
  const { data } = useQuery(itemsQuery({}));
  const list = useMemo(() => {
    const all = data ?? [];
    if (mode === "pinned")
      return [...all]
        .filter((i) => i.is_pinned)
        .sort((a, b) => (b.pin_order ?? 0) - (a.pin_order ?? 0));
    if (mode === "favorites") return all.filter((i) => i.is_favorite);
    return [...all].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  }, [data, mode]);
  if (!list.length)
    return (
      <p className="py-6 text-center font-mono text-xs uppercase tracking-wider text-muted-foreground">
        {empty}
      </p>
    );
  return (
    <div>
      <motion.ul variants={container(reduce)} initial="hidden" animate="show" className="-mx-2">
        {list.slice(0, 5).map((i) => (
          <motion.li key={i.id} variants={cell(reduce)}>
            <Link
              to="/item/$id"
              params={{ id: i.id }}
              className="group flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-accent/70"
            >
              <Favicon item={i} className="size-4" />
              <span className="min-w-0 flex-1 truncate text-sm">{i.title}</span>
              <span className="hidden font-mono text-[10px] text-muted-foreground sm:block">
                {i.domain ?? KIND_LABEL[i.kind]}
              </span>
              <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
            </Link>
          </motion.li>
        ))}
      </motion.ul>
      {list.length > 5 && (
        <Link
          to={more}
          className="mt-1 block text-xs font-medium text-primary transition-colors hover:text-foreground"
        >
          View all {list.length} →
        </Link>
      )}
    </div>
  );
}

function Weekly() {
  const { data } = useQuery(statsQuery);
  const navigate = useNavigate();
  const days = useMemo(() => {
    const out = [] as { label: string; count: number }[];
    for (let k = 13; k >= 0; k--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - k);
      const next = d.getTime() + 864e5;
      out.push({
        label: d.toLocaleDateString(undefined, { day: "numeric", month: "short" }),
        count: (data ?? []).filter((i) => {
          const t = Date.parse(i.created_at);
          return t >= d.getTime() && t < next;
        }).length,
      });
    }
    return out;
  }, [data]);
  const month = (data ?? []).filter(
    (i) => Date.parse(i.created_at) > Date.now() - 30 * 864e5,
  ).length;
  return (
    <div>
      <p className="mb-2 font-mono text-[11px] text-muted-foreground">
        <span className="font-display text-lg font-semibold text-foreground">
          <AnimatedNumber value={month} />
        </span>{" "}
        saved in the last 30 days · last 14 days shown
      </p>
      <div className="h-36">
        <ResponsiveContainer>
          <BarChart
            data={days}
            onClick={() => navigate({ to: "/items", search: { range: "30d" } })}
          >
            <defs>
              <linearGradient id="weeklyBar" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.95} />
                <stop offset="100%" stopColor="var(--primary)" stopOpacity={0.3} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 6" />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
              axisLine={false}
              tickLine={false}
              interval={2}
            />
            <Tooltip
              cursor={{ fill: "var(--muted)" }}
              contentStyle={{
                background: "var(--popover)",
                border: "1px solid var(--border)",
                borderRadius: 12,
                fontSize: 12,
                boxShadow: "var(--lv-shadow-lift)",
              }}
            />
            <Bar
              dataKey="count"
              name="Saved"
              fill="url(#weeklyBar)"
              radius={[6, 6, 2, 2]}
              className="cursor-pointer"
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function Kinds() {
  const { data } = useQuery(statsQuery);
  const navigate = useNavigate();
  const rows = Object.entries(
    (data ?? []).reduce<Record<string, number>>((a, i) => {
      const k = i.kind === "article" ? "link" : i.kind;
      a[k] = (a[k] ?? 0) + 1;
      return a;
    }, {}),
  )
    .map(([kind, value]) => ({ kind, name: KIND_LABEL[kind], value }))
    .sort((a, b) => b.value - a.value);
  if (!rows.length)
    return (
      <p className="py-6 text-center font-mono text-xs uppercase tracking-wider text-muted-foreground">
        No items yet.
      </p>
    );
  const colors = [
    "var(--chart-1)",
    "var(--chart-2)",
    "var(--chart-3)",
    "var(--chart-4)",
    "var(--chart-5)",
  ];
  const total = rows.reduce((a, r) => a + r.value, 0);
  return (
    <div className="flex items-center gap-4">
      <div className="relative size-32 shrink-0">
        <ResponsiveContainer>
          <PieChart>
            <Pie
              data={rows}
              dataKey="value"
              innerRadius={34}
              outerRadius={60}
              paddingAngle={2}
              cornerRadius={4}
              stroke="none"
              onClick={(d) =>
                navigate({ to: "/items", search: { kind: (d as { kind: string }).kind } })
              }
              className="cursor-pointer"
            >
              {rows.map((r, i) => (
                <Cell
                  key={r.kind}
                  fill={colors[i % colors.length]}
                  aria-label={`${r.name}: ${r.value}`}
                />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <div className="font-display text-xl font-semibold leading-none">
              <AnimatedNumber value={total} />
            </div>
            <div className="mt-1 font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
              items
            </div>
          </div>
        </div>
      </div>
      <ul className="flex-1 space-y-1 text-sm">
        {rows.map((r, i) => (
          <li key={r.kind}>
            <Link
              to="/items"
              search={{ kind: r.kind }}
              className="flex items-center gap-2 rounded px-1 py-0.5 transition-colors hover:bg-accent/70"
            >
              <span
                className="size-2.5 rounded-full"
                style={{ background: colors[i % colors.length] }}
              />
              <span className="flex-1">{r.name}</span>
              <span className="font-mono text-xs text-muted-foreground">
                <AnimatedNumber value={r.value} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FolderList({ pinnedOnly }: { pinnedOnly?: boolean }) {
  const reduce = useReducedMotion();
  const { data: folders } = useFolders();
  const { data } = useQuery(statsQuery);
  const list = (folders ?? []).filter((f) => !pinnedOnly || f.is_pinned);
  if (!list.length)
    return (
      <p className="py-6 text-center font-mono text-xs uppercase tracking-wider text-muted-foreground">
        {pinnedOnly ? (
          "Pin folders from the Folders page."
        ) : (
          <>
            No folders yet.{" "}
            <Link to="/folders" search={{ new: "1" }} className="text-primary">
              Create one
            </Link>
          </>
        )}
      </p>
    );
  return (
    <motion.div
      variants={container(reduce)}
      initial="hidden"
      animate="show"
      className="grid grid-cols-2 gap-2"
    >
      {list.slice(0, 8).map((f) => (
        <motion.div key={f.id} variants={cell(reduce)}>
          <Link
            to="/folders/$id"
            params={{ id: f.id }}
            className="group flex items-center gap-2 rounded-xl hairline bg-background px-3 py-2.5 text-sm transition-colors hover:border-primary/50 hover:bg-accent/60"
          >
            <Folder
              className="size-4 shrink-0 text-primary transition-transform group-hover:scale-110"
              strokeWidth={1.75}
            />
            <span className="min-w-0 flex-1 truncate">{f.name}</span>
            <span className="font-mono text-[10px] text-muted-foreground">
              <AnimatedNumber value={(data ?? []).filter((i) => i.folder_id === f.id).length} />
            </span>
          </Link>
        </motion.div>
      ))}
    </motion.div>
  );
}

function TagCloud() {
  const reduce = useReducedMotion();
  const { data } = useTags();
  const tags = [...(data ?? [])]
    .sort((a, b) => (b.item_tags[0]?.count ?? 0) - (a.item_tags[0]?.count ?? 0))
    .slice(0, 16);
  if (!tags.length)
    return (
      <p className="py-6 text-center font-mono text-xs uppercase tracking-wider text-muted-foreground">
        Tags you add will appear here.
      </p>
    );
  return (
    <motion.div
      variants={container(reduce, 0.03)}
      initial="hidden"
      animate="show"
      className="flex flex-wrap gap-1.5"
    >
      {tags.map((t) => (
        <motion.div key={t.id} variants={cell(reduce)}>
          <Link
            to="/items"
            search={{ tag: t.id }}
            className="inline-flex items-center gap-1 rounded-full hairline bg-background px-2.5 py-1 font-mono text-xs transition-colors hover:border-primary/50 hover:text-primary"
          >
            <Hash className="size-3" />
            {t.name}
            <span className="text-muted-foreground">{t.item_tags[0]?.count ?? 0}</span>
          </Link>
        </motion.div>
      ))}
    </motion.div>
  );
}

function ActivityFeed() {
  const reduce = useReducedMotion();
  const { data } = useQuery(activityQuery);
  if (!data?.length)
    return (
      <p className="py-6 text-center font-mono text-xs uppercase tracking-wider text-muted-foreground">
        <Activity className="mx-auto mb-2 size-5" />
        Your activity will show here.
      </p>
    );
  const label = (a: string) =>
    (
      ({
        added: "Saved",
        edited: "Edited",
        trashed: "Moved to Trash",
        restored: "Restored",
        favorited: "Favorited",
        unfavorited: "Unfavorited",
        pinned: "Pinned",
        unpinned: "Unpinned",
        moved: "Moved",
        processed: "Organized",
      }) as Record<string, string>
    )[a] ?? a;
  return (
    <motion.ol
      variants={container(reduce, 0.04)}
      initial="hidden"
      animate="show"
      className="thin-scrollbar -mx-1 max-h-72 space-y-0 overflow-y-auto px-1"
    >
      {data.slice(0, 8).map((a) => {
        const it = a.items as { id: string; title: string } | null;
        return (
          <motion.li
            key={a.id}
            variants={cell(reduce)}
            className="flex items-center gap-3 border-b border-border/60 py-2 text-sm last:border-0"
          >
            <span className="w-24 shrink-0 font-mono text-[10px] uppercase tracking-wider text-primary/80">
              {label(a.action)}
            </span>
            {it ? (
              <Link
                to="/item/$id"
                params={{ id: it.id }}
                className="min-w-0 flex-1 truncate rounded px-1 py-1 transition-colors hover:bg-accent/70"
              >
                {it.title}
              </Link>
            ) : (
              <span className="flex-1 text-muted-foreground">Deleted item</span>
            )}
            <time className="shrink-0 font-mono text-[10px] text-muted-foreground">
              {new Date(a.created_at).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
              })}
            </time>
          </motion.li>
        );
      })}
    </motion.ol>
  );
}
