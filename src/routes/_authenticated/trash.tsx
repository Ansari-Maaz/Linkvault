import { createFileRoute } from "@tanstack/react-router";
import { Clock, Trash2 } from "lucide-react";
import { ItemsView } from "@/components/items/ItemsView";
import { PageHeader } from "@/components/shell/AppShell";
import { parseFilter } from "@/lib/filter-search";
import { TRASH_RETENTION_DAYS } from "@/lib/trash";

export const Route = createFileRoute("/_authenticated/trash")({
  validateSearch: parseFilter,
  head: () => ({
    meta: [
      { title: "Trash — LinkVault" },
      { name: "description", content: "Items you removed. Restore them any time." },
      { property: "og:title", content: "Trash — LinkVault" },
      { property: "og:description", content: "Items you removed. Restore them any time." },
    ],
  }),
  component: Page,
});

function Page() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <>
      <PageHeader
        title="Trash"
        description={`Deleted items stay here for ${TRASH_RETENTION_DAYS} days, then disappear for good.`}
        icon={Trash2}
      />
      <div className="mb-5 flex items-start gap-3 rounded-2xl border border-border/70 bg-card/50 px-4 py-3 text-sm text-muted-foreground">
        <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
          <Clock className="size-4" />
        </span>
        <p className="leading-6">
          <span className="font-medium text-foreground">Automatic cleanup.</span> Items are
          permanently deleted {TRASH_RETENTION_DAYS} days after you move them here. Restore one any
          time before then, or delete it immediately from its menu.
        </p>
      </div>
      <ItemsView
        fixed={{ trash: true }}
        hideFilters={[]}
        filter={search}
        onChange={(f) => navigate({ search: f, replace: true })}
        empty={{
          icon: <Trash2 />,
          title: "Trash is empty",
          body: `Deleted items stay here for ${TRASH_RETENTION_DAYS} days, then they're removed automatically.`,
        }}
      />
    </>
  );
}
