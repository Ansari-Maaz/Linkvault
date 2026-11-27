import { createFileRoute } from "@tanstack/react-router";

export const FILE_LIMIT_BYTES = 20 * 1024 * 1024;

type Fs = typeof import("node:fs/promises");
type FileMeta = {
  id: string;
  name: string;
  size: number;
  type: string;
  owner: string;
  createdAt: string;
};

function supabaseEnv() {
  // The VITE_ key is the one the browser session was issued against. Prefer it
  // so server-side token checks use the same Supabase project credentials.
  const url = process.env["VITE_SUPABASE_URL"] ?? process.env["SUPABASE_URL"];
  const key =
    process.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ?? process.env["SUPABASE_PUBLISHABLE_KEY"];
  return url && key ? { url, key } : null;
}

async function currentUserId(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  const env = supabaseEnv();
  if (!token || !env) return null;
  // Go straight to the auth endpoint: creating a full supabase-js client here
  // starts Realtime, which needs a WebSocket implementation in the dev server.
  const response = await fetch(`${env.url}/auth/v1/user`, {
    headers: { apikey: env.key, Authorization: `Bearer ${token}` },
  }).catch(() => null);
  if (!response?.ok) return null;
  const user = (await response.json().catch(() => null)) as { id?: string } | null;
  return user?.id ?? null;
}

/**
 * The local fallback is a development convenience for databases where the
 * `vault-files` storage bucket has not been created yet. It is deliberately
 * loaded at request time so edge deployments can still boot and return a
 * clear 'storage not configured' response instead of crashing at import.
 */
async function localFs(): Promise<Fs | null> {
  if (typeof process === "undefined" || !process.versions?.node) return null;
  try {
    const specifier = "node:fs/promises";
    return (await import(/* @vite-ignore */ specifier)) as Fs;
  } catch {
    return null;
  }
}

function storeDir() {
  return `${process.cwd()}/.data/files`;
}

async function readMeta(fs: Fs, id: string): Promise<FileMeta | null> {
  if (!/^[a-f0-9-]{36}$/i.test(id)) return null;
  try {
    return JSON.parse(await fs.readFile(`${storeDir()}/${id}.json`, "utf8")) as FileMeta;
  } catch {
    return null;
  }
}

export const Route = createFileRoute("/api/files")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const owner = await currentUserId(request);
        if (!owner) return Response.json({ error: "Sign in to upload files" }, { status: 401 });

        const form = await request.formData().catch(() => null);
        const file = form?.get("file");
        if (!(file instanceof File))
          return Response.json({ error: "Choose a file to upload" }, { status: 400 });
        if (file.size > FILE_LIMIT_BYTES)
          return Response.json({ error: "Files must be 20 MB or smaller" }, { status: 413 });
        if (file.size === 0) return Response.json({ error: "That file is empty" }, { status: 400 });

        const fs = await localFs();
        if (!fs) {
          return Response.json(
            {
              error:
                "File storage isn't set up yet. Apply the vault-files migration and try again.",
            },
            { status: 503 },
          );
        }

        const id = crypto.randomUUID();
        const meta: FileMeta = {
          id,
          name: file.name || "file",
          size: file.size,
          type: file.type || "application/octet-stream",
          owner,
          createdAt: new Date().toISOString(),
        };
        await fs.mkdir(storeDir(), { recursive: true });
        await Promise.all([
          fs.writeFile(`${storeDir()}/${id}`, new Uint8Array(await file.arrayBuffer())),
          fs.writeFile(`${storeDir()}/${id}.json`, JSON.stringify(meta)),
        ]);
        return Response.json({
          path: id,
          url: `/api/files?id=${id}`,
          name: meta.name,
          size: meta.size,
          type: meta.type,
        });
      },

      GET: async ({ request }) => {
        const id = new URL(request.url).searchParams.get("id") ?? "";
        const fs = await localFs();
        if (!fs) return new Response("File storage isn't configured", { status: 503 });
        const meta = await readMeta(fs, id);
        if (!meta) return new Response("File not found", { status: 404 });
        let body: Uint8Array;
        try {
          body = new Uint8Array(await fs.readFile(`${storeDir()}/${id}`));
        } catch {
          return new Response("File not found", { status: 404 });
        }
        const inline = [
          "image/png",
          "image/jpeg",
          "image/webp",
          "image/gif",
          "application/pdf",
        ].includes(meta.type);
        const disposition = `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(meta.name)}`;
        return new Response(body as unknown as BodyInit, {
          headers: {
            "Content-Type": meta.type,
            "Content-Length": String(meta.size),
            "Content-Disposition": disposition,
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "public, max-age=31536000, immutable",
          },
        });
      },
    },
  },
});
