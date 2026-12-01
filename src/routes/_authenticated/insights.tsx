import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { motion, useReducedMotion } from "motion/react";
import { useMemo } from "react";
import { BarChart3 } from "lucide-react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { PageHeader } from "@/components/shell/AppShell";
import { KIND_LABEL, statsQuery, useFolders } from "@/lib/vault";
import {
  ContentMix,
  OrganisationRings,
  Records,
  SaveHeatmap,
  SaveStreak,
  WeekdayRhythm,
} from "@/components/insights/ExtraInsights";

export const Route = createFileRoute("/_authenticated/insights")({
  head: () => ({
    meta: [
      { title: "Insights — LinkVault" },
      { name: "description", content: "How your vault is growing and what it contains." },
      { property: "og:title", content: "Insights — LinkVault" },
      { property: "og:description", content: "How your vault is growing and what it contains." },
    ],
  }),
  component: Page,
});

const WEEK = 7 * 864e5;
const WEEKS = 12;

function Card({
  title,
  hint,
  children,
  index = 0,
}: {
  title: string;
  hint: string;
  children: React.ReactNode;
  index?: number;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.section
      initial={reduce ? false : { opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.07, ease: [0.22, 1, 0.36, 1] }}
      whileHover={reduce ? undefined : { y: -3 }}
      className="rounded-3xl border bg-card p-6 shadow-card transition-colors hover:border-primary/25"
      aria-label={title}
    >
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-primary">
        {String(index + 1).padStart(2, "0")}
      </p>
      <h2 className="mt-2 font-display text-xl font-semibold">{title}</h2>
      <p className="mb-5 text-xs text-muted-foreground">{hint}</p>
      {children}
    </motion.section>
  );
}

function BarList({
  rows,
}: {
  rows: { key: string; label: string; value: number; link?: () => React.ReactNode }[];
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  const reduce = useReducedMotion();
  if (!rows.length)
    return <p className="py-8 text-center text-sm text-muted-foreground">Nothing to show yet.</p>;
  return (
    <ul className="space-y-4">
      {rows.map((r, i) => (
        <motion.li
          key={r.key}
          initial={reduce ? false : { opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: i * 0.05 }}
        >
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate font-medium">{r.link ? r.link() : r.label}</span>
            <span className="font-mono text-xs tabular-nums text-muted-foreground">{r.value}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <motion.div
              className="h-full rounded-full bg-primary"
              initial={reduce ? false : { width: 0 }}
              animate={{ width: `${(r.value / max) * 100}%` }}
              transition={{ duration: 0.7, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
        </motion.li>
      ))}
    </ul>
  );
}

function Page() {
  const { data, isLoading } = useQuery(statsQuery);
  const { data: folders } = useFolders();
  const items = useMemo(() => data ?? [], [data]);
  const reduce = useReducedMotion();

  const weekly = useMemo(() => {
    const start = Date.now() - WEEKS * WEEK;
    const buckets = Array.from({ length: WEEKS }, (_, i) => {
      const from = start + i * WEEK;
      return {
        label: new Date(from + WEEK).toLocaleDateString(undefined, {
          day: "numeric",
          month: "short",
        }),
        from,
        count: 0,
      };
    });
    for (const i of items) {
      const idx = Math.floor((Date.parse(i.created_at) - start) / WEEK);
      if (idx >= 0 && idx < WEEKS) buckets[idx].count++;
    }
    return buckets;
  }, [items]);

  const byFolder = useMemo(() => {
    const m = new Map<string, number>();
    for (const i of items) m.set(i.folder_id ?? "", (m.get(i.folder_id ?? "") ?? 0) + 1);
    return [...m]
      .map(([id, value]) => ({
        id,
        value,
        name: id ? (folders?.find((f) => f.id === id)?.name ?? "Folder") : "No folder",
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6)
      .map((r) => ({
        key: r.id || "none",
        label: r.name,
        value: r.value,
        link: r.id
          ? () => (
              <Link to="/folders/$id" params={{ id: r.id }} className="hover:text-primary">
                {r.name}
              </Link>
            )
          : undefined,
      }));
  }, [items, folders]);

  const byKind = useMemo(() => {
    const m = new Map<string, number>();
    for (const i of items) m.set(i.kind, (m.get(i.kind) ?? 0) + 1);
    return [...m]
      .sort((a, b) => b[1] - a[1])
      .map(([k, value]) => ({
        key: k,
        label: KIND_LABEL[k] ?? k,
        value,
        link: () => (
          <Link to="/items" search={{ kind: k }} className="hover:text-primary">
            {KIND_LABEL[k] ?? k}
          </Link>
        ),
      }));
  }, [items]);

  const last30 = items.filter((i) => Date.parse(i.created_at) > Date.now() - 30 * 864e5).length;

  return (
    <>
      <PageHeader
        title="Insights"
        icon={BarChart3}
        description="Built from your save dates, folders, item types and notes."
      />
      {isLoading ? (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="py-16 text-center text-sm text-muted-foreground"
        >
          Loading…
        </motion.p>
      ) : items.length === 0 ? (
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl border border-dashed bg-card/50 p-12 text-center paper-grain"
        >
          <span className="mx-auto mb-4 grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
            <BarChart3 className="size-5" />
          </span>
          <p className="text-sm text-muted-foreground">
            Save a few links and your insights will appear here.
          </p>
        </motion.div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-5 [&>*]:min-w-0">
          <div className="min-w-0 lg:col-span-3">
            <Card
              index={0}
              title="Saved per week"
              hint={`${items.length} items in total · ${last30} saved in the last 30 days`}
            >
              <div
                className="h-56"
                role="img"
                aria-label="Bar chart of items saved per week over the last 12 weeks"
              >
                <ResponsiveContainer>
                  <BarChart data={weekly}>
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                      axisLine={false}
                      tickLine={false}
                      interval="preserveStartEnd"
                    />
                    <Tooltip
                      cursor={{ fill: "var(--muted)" }}
                      contentStyle={{
                        background: "var(--popover)",
                        border: "1px solid var(--border)",
                        borderRadius: 12,
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="count" name="Saved" fill="var(--primary)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
          <div className="lg:col-span-2">
            <Card index={1} title="By folder" hint="Where your items live">
              <BarList rows={byFolder} />
            </Card>
          </div>
          <div className="lg:col-span-2">
            <Card index={2} title="By type" hint="Links, videos, notes and more">
              <BarList rows={byKind} />
            </Card>
          </div>
          <div className="lg:col-span-3">
            <WeekdayRhythm items={items} index={3} />
          </div>
          <div className="lg:col-span-3">
            <OrganisationRings items={items} index={4} />
          </div>
          <div className="lg:col-span-2">
            <Records items={items} index={5} />
          </div>
          <div className="lg:col-span-2">
            <SaveStreak items={items} index={6} />
          </div>
          <div className="lg:col-span-3">
            <ContentMix items={items} index={7} />
          </div>
          <div className="lg:col-span-5">
            <SaveHeatmap items={items} index={8} />
          </div>
        </div>
      )}
    </>
  );
}
