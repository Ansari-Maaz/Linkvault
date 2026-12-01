import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const STORAGE_PAGE_SIZE = 1_000;
const STORAGE_DELETE_BATCH_SIZE = 1_000;
const STORAGE_BUCKETS = ["avatars", "vault-files"] as const;

type StorageEntry = { name: string; id: string | null };

async function deleteUserStorage(
  supabaseAdmin: typeof import("@/integrations/supabase/client.server").supabaseAdmin,
  userId: string,
  bucket: string,
) {
  const paths: string[] = [];

  async function collect(directory: string, depth = 0): Promise<void> {
    if (depth > 20) throw new Error("Your stored files could not be safely enumerated.");

    let offset = 0;
    for (;;) {
      const { data, error } = await supabaseAdmin.storage.from(bucket).list(directory, {
        limit: STORAGE_PAGE_SIZE,
        offset,
      });

      // File uploads fall back to the app's local store if a bucket hasn't been
      // provisioned, so a missing optional bucket is equivalent to no files.
      if (error?.message.toLowerCase().includes("bucket not found")) return;
      if (error) throw new Error("Couldn't prepare your stored files for deletion.");

      const entries = (data ?? []) as StorageEntry[];
      for (const entry of entries) {
        if (!entry.name || entry.name === "." || entry.name === ".." || /[\\/]/.test(entry.name)) {
          throw new Error("Your stored files could not be safely enumerated.");
        }

        const path = `${directory}/${entry.name}`;
        if (!path.startsWith(`${userId}/`)) {
          throw new Error("Your stored files could not be safely enumerated.");
        }

        if (entry.id) paths.push(path);
        else await collect(path, depth + 1);
      }

      if (entries.length < STORAGE_PAGE_SIZE) break;
      offset += entries.length;
    }
  }

  await collect(userId);
  if (paths.length > 200_000) {
    throw new Error(
      "This account has too many stored files to delete automatically. Contact support.",
    );
  }

  for (let offset = 0; offset < paths.length; offset += STORAGE_DELETE_BATCH_SIZE) {
    const { error } = await supabaseAdmin.storage
      .from(bucket)
      .remove(paths.slice(offset, offset + STORAGE_DELETE_BATCH_SIZE));
    if (error)
      throw new Error("Couldn't remove all of your stored files. Nothing else was deleted.");
  }
}

async function deleteLocalFallbackFiles(userId: string): Promise<void> {
  // Vercel's function filesystem is ephemeral; only the Supabase Storage
  // buckets hold durable uploads in production.
  if (typeof process === "undefined" || !process.versions?.node || process.env["VERCEL"]) return;

  try {
    const specifier = "node:fs/promises";
    const fs = (await import(/* @vite-ignore */ specifier)) as typeof import("node:fs/promises");
    const directory = `${process.cwd()}/.data/files`;
    const entries = await fs.readdir(directory, { withFileTypes: true });

    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.endsWith(".json")) continue;

      const metadataPath = `${directory}/${entry.name}`;
      let metadata: { id?: unknown; owner?: unknown };
      try {
        metadata = JSON.parse(await fs.readFile(metadataPath, "utf8")) as {
          id?: unknown;
          owner?: unknown;
        };
      } catch {
        continue;
      }

      if (
        metadata.owner !== userId ||
        typeof metadata.id !== "string" ||
        !/^[a-f0-9-]{36}$/i.test(metadata.id)
      )
        continue;

      await Promise.all([
        fs.rm(`${directory}/${metadata.id}`, { force: true }),
        fs.rm(metadataPath, { force: true }),
      ]);
    }
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return;
    throw new Error("Couldn't prepare your locally stored files for deletion.");
  }
}

export const deleteMyAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const userId = context.userId;
    if (!userId) throw new Error("Sign in again before deleting your account.");

    if (!process.env["SUPABASE_URL"] || !process.env["SUPABASE_SERVICE_ROLE_KEY"]) {
      throw new Error("Account deletion is temporarily unavailable. Please contact support.");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Storage blocks Auth-user deletion while the user owns any objects. Remove
    // both app buckets first, then clean up the development fallback store.
    for (const bucket of STORAGE_BUCKETS) {
      await deleteUserStorage(supabaseAdmin, userId, bucket);
    }
    await deleteLocalFallbackFiles(userId);

    // These application tables intentionally don't all have auth.users foreign
    // keys, so remove every user-owned row explicitly before the Auth user.
    const { error: profileError } = await supabaseAdmin.from("profiles").delete().eq("id", userId);
    if (profileError) throw new Error("Couldn't delete your profile. Please try again.");

    const ownedTables = [
      "activity_logs",
      "item_tags",
      "items",
      "folders",
      "tags",
      "user_preferences",
    ] as const;

    for (const table of ownedTables) {
      const { error } = await supabaseAdmin.from(table).delete().eq("user_id", userId);
      if (error) throw new Error("Couldn't remove all of your LinkVault data. Please try again.");
    }

    const { error: authError } = await supabaseAdmin.auth.admin.deleteUser(userId);
    if (authError) {
      throw new Error(
        "Your LinkVault data was removed, but account deletion didn't finish. Please try again.",
      );
    }

    return { success: true };
  });
