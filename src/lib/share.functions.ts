import { createServerFn } from "@tanstack/react-start";
import {
  isValidShareToken,
  parseProfileSnapshot,
  type SharedFolder,
  type SharedProfile,
} from "./share";

/** Public: anyone with the link can read a folder its owner chose to share. */
export const getSharedFolder = createServerFn({ method: "GET" })
  .inputValidator((input: { token: string }) => ({
    token: String(input?.token ?? "").slice(0, 64),
  }))
  .handler(async ({ data }): Promise<SharedFolder | null> => {
    if (!isValidShareToken(data.token)) return null;
    const url = (process.env["VITE_SUPABASE_URL"] ?? process.env["SUPABASE_URL"] ?? "").replace(
      /\/$/,
      "",
    );
    const key =
      process.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ?? process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) throw new Error("Couldn't load this shared folder");

    // Direct PostgREST call: avoids starting Realtime in the server runtime and
    // works with both legacy anon keys and the newer sb_publishable_ keys.
    const headers: Record<string, string> = { apikey: key, "Content-Type": "application/json" };
    if (!key.startsWith("sb_")) headers.Authorization = `Bearer ${key}`;
    const response = await fetch(`${url}/rest/v1/rpc/get_shared_folder`, {
      method: "POST",
      headers,
      body: JSON.stringify({ _token: data.token }),
    }).catch(() => null);
    if (!response?.ok) throw new Error("Couldn't load this shared folder");
    return ((await response.json().catch(() => null)) as SharedFolder | null) ?? null;
  });

/** Public: anyone with the link can read a vault its owner chose to share. */
export const getSharedProfile = createServerFn({ method: "GET" })
  .inputValidator((input: { token: string }) => ({
    token: String(input?.token ?? "").slice(0, 64),
  }))
  .handler(async ({ data }): Promise<SharedProfile | null> => {
    if (!isValidShareToken(data.token)) return null;
    const url = (process.env["VITE_SUPABASE_URL"] ?? process.env["SUPABASE_URL"] ?? "").replace(
      /\/$/,
      "",
    );
    const key =
      process.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ?? process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) throw new Error("Couldn't load this shared profile");

    // Direct PostgREST call: avoids starting Realtime in the server runtime and
    // works with both legacy anon keys and the newer sb_publishable_ keys.
    const headers: Record<string, string> = { apikey: key, "Content-Type": "application/json" };
    if (!key.startsWith("sb_")) headers.Authorization = `Bearer ${key}`;
    const profileResponse = await fetch(`${url}/rest/v1/rpc/get_shared_profile`, {
      method: "POST",
      headers,
      body: JSON.stringify({ _token: data.token }),
    }).catch(() => null);
    if (profileResponse?.ok) {
      const profile = (await profileResponse.json().catch(() => null)) as SharedProfile | null;
      if (profile) return profile;
    }

    // Compatibility path for databases still waiting on the profile-share
    // migration: profile snapshots are stored in a reserved folder, so the
    // existing folder RPC can serve them without any schema change.
    const folderResponse = await fetch(`${url}/rest/v1/rpc/get_shared_folder`, {
      method: "POST",
      headers,
      body: JSON.stringify({ _token: data.token }),
    }).catch(() => null);
    if (!folderResponse?.ok) throw new Error("Couldn't load this shared profile");
    const folder = (await folderResponse.json().catch(() => null)) as SharedFolder | null;
    return parseProfileSnapshot(folder?.description ?? null);
  });
