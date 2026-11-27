import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { FolderInput, Star, Tag, Trash2, X } from "lucide-react";
import { useBulkItems, useFolders, type Item } from "@/lib/vault";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const NO_FOLDER = "__no_folder";

/** Floating action bar for the items currently selected in a list. */
export function BulkBar({ items, onDone }: { items: Item[]; onDone: () => void }) {
  const reduce = useReducedMotion();
  const bulk = useBulkItems();
  const { data: folders } = useFolders();
  const [tag, setTag] = useState("");
  const ids = items.map((i) => i.id);
  const count = items.length;
  const busy = bulk.isPending;

  const addTag = () => {
    const names = tag
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    if (!names.length) return;
    bulk.mutate({ op: "tag", items, names }, { onSuccess: () => setTag("") });
  };

  return (
    <AnimatePresence>
      {count > 0 && (
        <motion.div
          role="toolbar"
          aria-label={`${count} selected`}
          initial={reduce ? false : { opacity: 0, y: 28, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.97 }}
          transition={{ type: "spring", stiffness: 380, damping: 30 }}
          className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+1rem)] z-40 mx-auto flex max-w-3xl flex-wrap items-center gap-2 rounded-[26px] border border-primary/25 bg-card/90 p-2.5 pl-4 shadow-lift backdrop-blur-xl"
        >
          <span className="mr-1 font-display text-sm font-semibold">{count} selected</span>

          <Select
            value=""
            onValueChange={(v) =>
              bulk.mutate(
                { op: "move", ids, folderId: v === NO_FOLDER ? null : v },
                { onSuccess: onDone },
              )
            }
            disabled={busy}
          >
            <SelectTrigger
              className="h-9 w-auto gap-1.5 rounded-full px-3 text-xs"
              aria-label="Move to folder"
            >
              <FolderInput className="size-3.5" />
              <SelectValue placeholder="Move to…" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_FOLDER}>No folder</SelectItem>
              {(folders ?? []).map((f) => (
                <SelectItem key={f.id} value={f.id}>
                  {f.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <form
            className="flex items-center gap-1.5"
            onSubmit={(e) => {
              e.preventDefault();
              addTag();
            }}
          >
            <Input
              value={tag}
              onChange={(e) => setTag(e.target.value)}
              placeholder="Add tags…"
              aria-label="Tags to add"
              className="h-9 w-32 rounded-full text-xs sm:w-40"
              disabled={busy}
            />
            <Button
              type="submit"
              variant="outline"
              size="sm"
              className="h-9 rounded-full"
              disabled={busy || !tag.trim()}
            >
              <Tag /> Tag
            </Button>
          </form>

          <Button
            variant="outline"
            size="sm"
            className="h-9 rounded-full"
            disabled={busy}
            onClick={() => bulk.mutate({ op: "favorite", ids, on: true }, { onSuccess: onDone })}
          >
            <Star /> Favorite
          </Button>
          <Button
            variant="destructive"
            size="sm"
            className="h-9 rounded-full"
            disabled={busy}
            onClick={() => bulk.mutate({ op: "trash", ids }, { onSuccess: onDone })}
          >
            <Trash2 /> Trash
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-9 rounded-full"
            onClick={onDone}
            aria-label="Clear selection"
          >
            <X />
          </Button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
