import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { useState } from "react";
import { Loader2, Plus, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { summarizeItem } from "@/lib/ai.functions";
import { setItemTags, useInvalidateVault, type Item } from "@/lib/vault";
import { Button } from "@/components/ui/button";

/** AI summary and suggested tags for one item. Suggestions are only applied when accepted. */
export function AiPanel({ item }: { item: Item }) {
  const reduce = useReducedMotion();
  const invalidate = useInvalidateVault();
  const run = useServerFn(summarizeItem);
  const [busy, setBusy] = useState(false);
  const [hidden, setHidden] = useState<string[]>([]);

  const have = (item.item_tags ?? []).map((t) => t.tags?.name).filter(Boolean) as string[];
  const suggestions = (item.suggested_tags ?? []).filter(
    (t) => !have.includes(t) && !hidden.includes(t),
  );

  const summarise = async () => {
    setBusy(true);
    try {
      const r = await run({
        data: {
          title: item.title,
          url: item.url,
          description: item.description,
          content: item.kind === "note" ? (item.content ?? "").slice(0, 8000) : null,
        },
      });
      if (!r.ok) return toast.error(r.error);
      const { error } = await supabase
        .from("items")
        .update({ summary: r.summary, suggested_tags: r.tags })
        .eq("id", item.id);
      if (error) throw error;
      invalidate();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const accept = async (tag: string) => {
    try {
      await setItemTags(item.id, [...have, tag]);
      setHidden((h) => [...h, tag]);
      await supabase
        .from("items")
        .update({ suggested_tags: (item.suggested_tags ?? []).filter((t) => t !== tag) })
        .eq("id", item.id);
      invalidate();
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const dismissAll = async () => {
    setHidden(suggestions);
    await supabase.from("items").update({ suggested_tags: [] }).eq("id", item.id);
    invalidate();
  };

  return (
    <section
      aria-label="AI summary"
      className="space-y-3 rounded-2xl border border-primary/20 bg-primary/5 p-4"
    >
      <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-primary">
        <Sparkles className="size-3.5" /> AI summary
      </div>
      {item.summary ? (
        <motion.p
          key={item.summary}
          initial={reduce ? false : { opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className="leading-relaxed"
        >
          {item.summary}
        </motion.p>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-muted-foreground">No summary yet.</p>
          <Button
            variant="outline"
            size="sm"
            className="rounded-full"
            onClick={summarise}
            disabled={busy}
          >
            {busy ? <Loader2 className="animate-spin" /> : <Sparkles />} Summarise
          </Button>
        </div>
      )}
      <AnimatePresence initial={false}>
        {suggestions.length > 0 && (
          <motion.div
            key="suggestions"
            initial={reduce ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-2 overflow-hidden"
          >
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Suggested tags</span>
              <button
                type="button"
                onClick={dismissAll}
                className="ml-auto text-xs text-muted-foreground underline-offset-4 hover:underline"
              >
                Dismiss all
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center overflow-hidden rounded-full border border-dashed border-primary/50 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => accept(t)}
                    className="flex items-center gap-1 px-2.5 py-1 hover:bg-primary/10"
                  >
                    <Plus className="size-3" /> {t}
                  </button>
                  <button
                    type="button"
                    aria-label={`Dismiss ${t}`}
                    onClick={() => setHidden((h) => [...h, t])}
                    className="border-l border-dashed border-primary/50 px-1.5 py-1 text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-3" />
                  </button>
                </span>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
