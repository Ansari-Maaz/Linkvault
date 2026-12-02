import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { ImportRecord } from "./import";

type FolderRow = Pick<Database["public"]["Tables"]["folders"]["Row"], "id" | "name" | "parent_id">;
type ItemInsert = Database["public"]["Tables"]["items"]["Insert"] & { id: string };
type ItemTagInsert = Database["public"]["Tables"]["item_tags"]["Insert"];

export type ImportSummary = {
  imported: number;
  duplicatesSkipped: number;
  foldersCreated: number;
  tagsLinked: number;
};

export type ImportProgress = {
  done: number;
  total: number;
  phase: "folders" | "items" | "tags";
};

const CHUNK = 100;

function chunks<T>(items: T[], size = CHUNK): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

function folderKey(parentId: string | null, name: string) {
  return `${parentId ?? "root"}\u0000${name.trim().toLowerCase()}`;
}

function pathKey(path: string[]) {
  return path.map((part) => part.trim().toLowerCase()).join("\u0000");
}

/** Find which normalized URLs already exist so the review step can skip them. */
export async function findExistingImportUrls(urls: string[]): Promise<Set<string>> {
  const unique = [...new Set(urls.filter(Boolean))];
  const found = new Set<string>();
  for (const batch of chunks(unique, 200)) {
    if (!batch.length) continue;
    const { data, error } = await supabase
      .from("items")
      .select("normalized_url")
      .in("normalized_url", batch)
      .is("deleted_at", null);
    if (error) throw error;
    for (const row of data ?? []) if (row.normalized_url) found.add(row.normalized_url);
  }
  return found;
}

async function ensureFolders(paths: string[][], enabled: boolean) {
  if (!enabled) return { ids: new Map<string, string>(), created: 0 };

  const { data, error } = await supabase
    .from("folders")
    .select("id,name,parent_id")
    .order("position")
    .limit(5000);
  if (error) throw error;

  const known = new Map<string, string>();
  const counts = new Map<string, number>();
  for (const folder of (data ?? []) as FolderRow[]) {
    known.set(folderKey(folder.parent_id, folder.name), folder.id);
    const parent = folder.parent_id ?? "root";
    counts.set(parent, (counts.get(parent) ?? 0) + 1);
  }

  const ids = new Map<string, string>();
  let created = 0;
  const ordered = [...paths].sort((a, b) => a.length - b.length);
  for (const path of ordered) {
    let parentId: string | null = null;
    for (const segment of path) {
      const key = folderKey(parentId, segment);
      let id = known.get(key);
      if (!id) {
        const position: number = counts.get(parentId ?? "root") ?? 0;
        const parent_id: string | null = parentId;
        const folderResult: unknown = await supabase
          .from("folders")
          .insert({ name: segment, parent_id, position })
          .select("id")
          .single();
        const folderRow = folderResult as {
          data: { id: string } | null;
          error: { message: string } | null;
        };
        if (folderRow.error) throw folderRow.error;
        id = folderRow.data!.id;
        known.set(key, id);
        counts.set(parentId ?? "root", position + 1);
        created++;
      }
      parentId = id;
    }
    if (parentId) ids.set(pathKey(path), parentId);
  }
  return { ids, created };
}

async function ensureTags(names: string[]) {
  const unique = [...new Set(names.map((name) => name.trim().toLowerCase()).filter(Boolean))];
  if (!unique.length) return new Map<string, string>();

  const map = new Map<string, string>();
  const { data: existing, error: readError } = await supabase
    .from("tags")
    .select("id,name")
    .limit(5000);
  if (readError) throw readError;
  for (const tag of existing ?? []) map.set(tag.name.toLowerCase(), tag.id);

  const missing = unique.filter((name) => !map.has(name));
  if (missing.length) {
    const { data, error } = await supabase
      .from("tags")
      .insert(missing.map((name) => ({ name })))
      .select("id,name");
    if (error && error.code !== "23505") throw error;
    for (const tag of data ?? []) map.set(tag.name.toLowerCase(), tag.id);
    if (error?.code === "23505") {
      const { data: retry } = await supabase
        .from("tags")
        .select("id,name")
        .in(
          "name",
          missing.filter((name) => !map.has(name)),
        );
      for (const tag of retry ?? []) map.set(tag.name.toLowerCase(), tag.id);
    }
  }
  return map;
}

function itemPayload(record: ImportRecord, folderId: string | null, id: string): ItemInsert {
  return {
    id,
    kind: record.kind,
    url: record.url,
    normalized_url: record.normalizedUrl,
    title: record.title.slice(0, 500),
    description: record.description,
    content: record.content,
    domain: record.url ? new URL(record.url).hostname.replace(/^www\./, "") : null,
    folder_id: folderId,
    is_favorite: record.favorite,
    is_pinned: record.pinned,
    in_inbox: false,
    created_at: record.createdAt ?? new Date().toISOString(),
  };
}

/** Insert reviewed records. Duplicate URLs that slipped through are skipped. */
export async function importIntoVault(
  records: ImportRecord[],
  options: { createFolders: boolean; onProgress?: (progress: ImportProgress) => void },
): Promise<ImportSummary> {
  const paths = options.createFolders
    ? records.map((record) => record.folderPath).filter((p) => p.length)
    : [];
  options.onProgress?.({ done: 0, total: records.length, phase: "folders" });
  const { ids: folderIds, created: foldersCreated } = await ensureFolders(
    paths,
    options.createFolders,
  );

  const tagNames = records.flatMap((record) => record.tags);
  const tagIds = await ensureTags(tagNames);

  const rows: { payload: ItemInsert; record: ImportRecord }[] = records.map((record) => {
    const id = crypto.randomUUID();
    const folderId = options.createFolders
      ? (folderIds.get(pathKey(record.folderPath)) ?? null)
      : null;
    return { payload: itemPayload(record, folderId, id), record };
  });

  const imported: { id: string; tags: string[] }[] = [];
  let duplicatesSkipped = 0;
  let done = 0;
  options.onProgress?.({ done, total: rows.length, phase: "items" });

  for (const batch of chunks(rows)) {
    const { error } = await supabase
      .from("items")
      .insert(batch.map((row) => row.payload))
      .select("id");
    if (!error) {
      imported.push(...batch.map((row) => ({ id: row.payload.id, tags: row.record.tags })));
    } else if (error.code === "23505") {
      // A partial unique index can reject one row and fail the whole batch.
      // Retry individually so one duplicate does not discard the rest.
      for (const row of batch) {
        const { error: oneError } = await supabase.from("items").insert(row.payload).select("id");
        if (!oneError) imported.push({ id: row.payload.id, tags: row.record.tags });
        else if (oneError.code === "23505") duplicatesSkipped++;
        else throw oneError;
      }
    } else throw error;
    done += batch.length;
    options.onProgress?.({ done, total: rows.length, phase: "items" });
  }

  const links: ItemTagInsert[] = [];
  for (const item of imported) {
    for (const name of item.tags) {
      const tagId = tagIds.get(name.trim().toLowerCase());
      if (tagId) links.push({ item_id: item.id, tag_id: tagId });
    }
  }
  for (const batch of chunks(links, 500)) {
    if (!batch.length) continue;
    const { error } = await supabase.from("item_tags").insert(batch);
    if (error) throw error;
  }

  options.onProgress?.({ done: rows.length, total: rows.length, phase: "tags" });
  return {
    imported: imported.length,
    duplicatesSkipped,
    foldersCreated,
    tagsLinked: links.length,
  };
}
