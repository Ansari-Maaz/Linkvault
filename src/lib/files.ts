import { supabase } from "@/integrations/supabase/client";

/** Largest file a vault can hold. Kept in one place so the picker and server agree. */
export const FILE_MAX_BYTES = 20 * 1024 * 1024;
export const FILE_BUCKET = "vault-files";

export type VaultFile = {
  name: string;
  size: number;
  type: string;
  path: string;
  url: string;
  storage: "supabase" | "local" | string;
};

function safeName(name: string) {
  return (
    name
      .replace(/[^a-zA-Z0-9._-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(-90) || "file"
  );
}

/**
 * Stores a file in Supabase Storage when the public `vault-files` bucket is available.
 * A local, same-origin store is used as a fallback so uploads still work before the
 * storage migration has been applied (for example on a fresh development database).
 */
export async function storeVaultFile(file: File, userId: string): Promise<VaultFile> {
  if (file.size > FILE_MAX_BYTES) throw new Error(`Files must be 20 MB or smaller.`);
  if (file.size === 0) throw new Error("That file is empty.");

  // Try storage directly. A missing bucket or policy error is cheap; falling
  // back keeps uploads usable until the migration has been applied.
  const path = `${userId}/${crypto.randomUUID()}-${safeName(file.name)}`;
  const { error } = await supabase.storage.from(FILE_BUCKET).upload(path, file, {
    contentType: file.type || "application/octet-stream",
    cacheControl: "3600",
    upsert: false,
  });
  if (!error) {
    const { data } = supabase.storage.from(FILE_BUCKET).getPublicUrl(path);
    return {
      name: file.name,
      size: file.size,
      type: file.type || "application/octet-stream",
      path,
      url: data.publicUrl,
      storage: "supabase",
    };
  }

  const body = new FormData();
  body.set("file", file, file.name);
  const { data: session } = await supabase.auth.getSession();
  const headers: Record<string, string> = {};
  if (session.session?.access_token)
    headers.Authorization = `Bearer ${session.session.access_token}`;
  const response = await fetch("/api/files", { method: "POST", body, headers });
  const payload = (await response.json().catch(() => ({}))) as {
    error?: string;
    path?: string;
    url?: string;
    type?: string;
  };
  if (!response.ok || !payload.url) throw new Error(payload.error || "Couldn't store that file");
  return {
    name: file.name,
    size: file.size,
    type: file.type || payload.type || "application/octet-stream",
    path: payload.path ?? payload.url,
    url: payload.url,
    storage: "local",
  };
}

export function parseVaultFile(content: string | null | undefined): VaultFile | null {
  if (!content) return null;
  try {
    const parsed = JSON.parse(content) as { file?: Partial<VaultFile> } | Partial<VaultFile>;
    const raw = (parsed as { file?: Partial<VaultFile> }).file ?? (parsed as Partial<VaultFile>);
    if (!raw || typeof raw.name !== "string" || typeof raw.url !== "string") return null;
    return {
      name: raw.name,
      size: typeof raw.size === "number" ? raw.size : 0,
      type: typeof raw.type === "string" ? raw.type : "application/octet-stream",
      path: typeof raw.path === "string" ? raw.path : raw.url,
      url: raw.url,
      storage: typeof raw.storage === "string" ? raw.storage : "local",
    };
  } catch {
    return null;
  }
}

export function isFileItem(item: { kind?: string | null; content?: string | null }) {
  return item.kind === "file" || parseVaultFile(item.content) !== null;
}

export function fileContent(file: VaultFile) {
  return JSON.stringify({ file });
}

export function formatBytes(bytes: number) {
  if (!bytes || bytes < 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0)} MB`;
}

export function fileExtension(name: string) {
  const ext = name.split(".").pop();
  if (!ext || ext === name) return "FILE";
  return ext.slice(0, 5).toUpperCase();
}
