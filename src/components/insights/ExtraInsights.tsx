import { motion, useReducedMotion } from "motion/react";
import { useMemo } from "react";
import {
  Area,
  AreaChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from "recharts";
import type { Item } from "@/lib/vault";

export type StatItem = Pick<
  Item,
  "created_at" | "folder_id" | "is_favorite" | "is_pinned" | "kind" | "content"
>;

const DAY = 864e5;
const EASE = [0.22, 1, 0.36, 1] as const;
const tooltipStyle = {
  background: "var(--popover)",
  border: "1px solid var(--border)",
  borderRadius: 12,
  fontSize: 12,
};

function Shell({
  index,
  title,
  hint,
  children,
  className,
}: {
  index: number;
  title: string;
  hint: string;
  children: React.ReactNode;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.section
      initial={reduce ? false : { opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.05, ease: EASE }}
      whileHover={reduce ? undefined : { y: -3 }}
      className={`rounded-3xl border bg-card p-6 shadow-card transition-colors hover:border-primary/25 ${className ?? ""}`}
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

/** Saves by weekday. */
export function WeekdayRhythm({ items, index }: { items: StatItem[]; index: number }) {
  const reduce = useReducedMotion();
  const days = useMemo(() => {
    const names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const full = [
      "Sundays",
      "Mondays",
      "Tuesdays",
      "Wednesdays",
      "Thursdays",
      "Fridays",
      "Saturdays",
    ];
    const counts = Array(7).fill(0) as number[];
    for (const i of items) counts[new Date(i.created_at).getDay()]++;
    const max = Math.max(1, ...counts);
    return names.map((name, d) => ({
      name,
      full: full[d],
      count: counts[d],
      pct: counts[d] / max,
    }));
  }, [items]);
  const busiest = days.reduce((a, b) => (b.count > a.count ? b : a));

  return (
    <Shell index={index} title="Weekday rhythm" hint={`You save most on ${busiest.full}`}>
      <div className="flex h-40 items-end gap-2">
        {days.map((d, i) => (
          <div key={d.name} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
            <span className="font-mono text-[10px] tabular-nums text-muted-foreground">
              {d.count}
            </span>
            <motion.div
              className="w-full rounded-t-lg bg-primary/80"
              initial={reduce ? false : { height: 0 }}
              animate={{ height: `${Math.max(d.pct * 100, 4)}%` }}
              transition={{ duration: 0.7, delay: i * 0.06, ease: EASE }}
            />
            <span className="text-[11px] text-muted-foreground">{d.name}</span>
          </div>
        ))}
      </div>
    </Shell>
  );
}

function Ring({ pct, label, value }: { pct: number; label: string; value: string }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const reduce = useReducedMotion();
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative grid size-24 place-items-center">
        <svg viewBox="0 0 84 84" className="absolute inset-0 size-24 -rotate-90" aria-hidden>
          <circle cx="42" cy="42" r={r} fill="none" stroke="var(--muted)" strokeWidth="8" />
          <motion.circle
            cx="42"
            cy="42"
            r={r}
            fill="none"
            stroke="var(--primary)"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={c}
            initial={reduce ? false : { strokeDashoffset: c }}
            animate={{ strokeDashoffset: c * (1 - pct) }}
            transition={{ duration: 0.9, ease: EASE }}
          />
        </svg>
        <span className="absolute font-display text-lg font-semibold tabular-nums">{value}</span>
      </div>
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  );
}

/** Share of the vault that is filed, favorited and pinned. */
export function OrganisationRings({ items, index }: { items: StatItem[]; index: number }) {
  const total = Math.max(items.length, 1);
  const filed = items.filter((i) => i.folder_id).length / total;
  const starred = items.filter((i) => i.is_favorite).length / total;
  const pinned = items.filter((i) => i.is_pinned).length / total;
  const pct = (n: number) => `${Math.round(n * 100)}%`;
  return (
    <Shell
      index={index}
      title="Organisation"
      hint="Share of your vault that is filed, starred or pinned"
    >
      <div className="grid grid-cols-3 gap-2">
        <Ring pct={filed} label="In a folder" value={pct(filed)} />
        <Ring pct={starred} label="Favorited" value={pct(starred)} />
        <Ring pct={pinned} label="Pinned" value={pct(pinned)} />
      </div>
    </Shell>
  );
}

/** Current and longest run of consecutive days with a save. */
export function SaveStreak({ items, index }: { items: StatItem[]; index: number }) {
  const { current, longest, activeDays } = useMemo(() => {
    const days = new Set(
      items.map((i) => {
        const d = new Date(i.created_at);
        d.setHours(0, 0, 0, 0);
        return d.getTime();
      }),
    );
    const sorted = [...days].sort((a, b) => a - b);
    let longest = 0;
    let run = 0;
    let prev = -Infinity;
    for (const t of sorted) {
      run = t - prev === DAY ? run + 1 : 1;
      longest = Math.max(longest, run);
      prev = t;
    }
    const today = new Date().setHours(0, 0, 0, 0);
    let cursor = days.has(today) ? today : today - DAY;
    let current = 0;
    while (days.has(cursor)) {
      current++;
      cursor -= DAY;
    }
    return { current, longest, activeDays: days.size };
  }, [items]);

  return (
    <Shell index={index} title="Save streak" hint="Consecutive days with at least one save">
      <div className="grid grid-cols-3 gap-3 text-center">
        {[
          { label: "Current", value: current },
          { label: "Longest", value: longest },
          { label: "Active", value: activeDays },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border bg-background/60 p-4">
            <p className="font-display text-3xl font-semibold tabular-nums text-primary">
              {s.value}
            </p>
            <p className="mt-1 text-[11px] uppercase tracking-wider text-muted-foreground">
              {s.label} days
            </p>
          </div>
        ))}
      </div>
    </Shell>
  );
}

/** Weekday × hour heatmap: when in the day you save. */
export function SaveHeatmap({ items, index }: { items: StatItem[]; index: number }) {
  const reduce = useReducedMotion();
  const { grid, max } = useMemo(() => {
    const g = Array.from({ length: 7 }, () => Array(24).fill(0) as number[]);
    for (const i of items) {
      const d = new Date(i.created_at);
      g[d.getDay()][d.getHours()]++;
    }
    return { grid: g, max: Math.max(1, ...g.flat()) };
  }, [items]);
  const names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return (
    <Shell
      index={index}
      title="When you save"
      hint="Weekday by hour of day · darker means more saves"
    >
      <div className="overflow-x-auto">
        <div className="min-w-[32rem] space-y-1.5">
          {grid.map((row, d) => (
            <div key={names[d]} className="flex items-center gap-2">
              <span className="w-8 shrink-0 font-mono text-[10px] text-muted-foreground">
                {names[d]}
              </span>
              <div
                className="grid flex-1 gap-1"
                style={{ gridTemplateColumns: "repeat(24, minmax(0, 1fr))" }}
              >
                {row.map((n, h) => (
                  <motion.span
                    key={h}
                    title={`${names[d]} ${h}:00 — ${n} saved`}
                    className="aspect-square rounded-[4px] bg-primary"
                    initial={reduce ? false : { opacity: 0 }}
                    animate={{ opacity: n === 0 ? 0.08 : 0.2 + (n / max) * 0.8 }}
                    transition={{ duration: 0.4, delay: (d * 24 + h) * 0.002 }}
                  />
                ))}
              </div>
            </div>
          ))}
          <div className="flex justify-between pl-10 font-mono text-[10px] text-muted-foreground">
            <span>0h</span>
            <span>6h</span>
            <span>12h</span>
            <span>18h</span>
            <span>23h</span>
          </div>
        </div>
      </div>
    </Shell>
  );
}

/** Donut of content types. */
export function ContentMix({ items, index }: { items: StatItem[]; index: number }) {
  const data = useMemo(() => {
    const m = new Map<string, number>();
    for (const i of items) m.set(i.kind, (m.get(i.kind) ?? 0) + 1);
    return [...m].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [items]);
  const colors = [
    "var(--chart-1)",
    "var(--chart-2)",
    "var(--chart-3)",
    "var(--chart-4)",
    "var(--chart-5)",
  ];

  return (
    <Shell index={index} title="Content mix" hint="Share of each content type">
      <div className="flex items-center gap-6">
        <div
          className="relative size-40 shrink-0"
          role="img"
          aria-label="Donut chart of content types"
        >
          <ResponsiveContainer>
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                innerRadius="62%"
                outerRadius="100%"
                stroke="none"
                paddingAngle={2}
              >
                {data.map((d, k) => (
                  <Cell
                    key={d.name}
                    fill={colors[k % colors.length]}
                    aria-label={`${d.name}: ${d.value}`}
                  />
                ))}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
            </PieChart>
          </ResponsiveContainer>
          <span className="absolute inset-0 grid place-items-center font-display text-2xl font-semibold tabular-nums">
            {items.length}
          </span>
        </div>
        <ul className="min-w-0 flex-1 space-y-2 text-sm">
          {data.map((d, k) => (
            <li key={d.name} className="flex items-center gap-2">
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ background: colors[k % colors.length] }}
              />
              <span className="flex-1 truncate capitalize">{d.name}</span>
              <span className="font-mono text-xs tabular-nums text-muted-foreground">
                {Math.round((d.value / Math.max(items.length, 1)) * 100)}%
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Shell>
  );
}

/** Personal records: busiest day, active-day average, and first save. */
export function Records({ items, index }: { items: StatItem[]; index: number }) {
  const { busiest, avgPerDay, firstSave } = useMemo(() => {
    const perDay = new Map<string, number>();
    let first: number | null = null;
    for (const i of items) {
      const t = Date.parse(i.created_at);
      const key = new Date(t).toDateString();
      perDay.set(key, (perDay.get(key) ?? 0) + 1);
      if (first === null || t < first) first = t;
    }
    let busiest = { day: "—", count: 0 };
    for (const [day, count] of perDay) if (count > busiest.count) busiest = { day, count };
    return {
      busiest,
      avgPerDay: perDay.size ? (items.length / perDay.size).toFixed(1) : "0",
      firstSave:
        first === null
          ? "—"
          : new Date(first).toLocaleDateString(undefined, {
              day: "numeric",
              month: "short",
              year: "numeric",
            }),
    };
  }, [items]);

  const rows = [
    {
      label: "Busiest day",
      value: String(busiest.count),
      sub: busiest.day === "—" ? "" : busiest.day,
    },
    { label: "Per active day", value: avgPerDay, sub: "items on average" },
    { label: "First save", value: firstSave, sub: "" },
  ];
  return (
    <Shell index={index} title="Records" hint="Your personal bests">
      <ul className="divide-y">
        {rows.map((r) => (
          <li
            key={r.label}
            className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
          >
            <span className="text-sm text-muted-foreground">{r.label}</span>
            <span className="text-right">
              <span className="font-display text-lg font-semibold tabular-nums">{r.value}</span>
              {r.sub && <span className="block text-[11px] text-muted-foreground">{r.sub}</span>}
            </span>
          </li>
        ))}
      </ul>
    </Shell>
  );
}
