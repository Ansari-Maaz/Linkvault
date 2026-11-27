import { createMiddleware } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";

type SupabaseUser = {
  id?: string;
  email?: string;
  role?: string;
  aud?: string;
  app_metadata?: Record<string, unknown>;
  user_metadata?: Record<string, unknown>;
};

export const requireSupabaseAuth = createMiddleware({ type: "function" }).server(
  async ({ next }) => {
    // Prefer the same public project credentials the browser session uses.
    // A stale server-only publishable key will reject otherwise valid tokens.
    const SUPABASE_URL = process.env["VITE_SUPABASE_URL"] ?? process.env["SUPABASE_URL"];
    const SUPABASE_PUBLISHABLE_KEY =
      process.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ?? process.env["SUPABASE_PUBLISHABLE_KEY"];

    if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
      const missing = [
        ...(!SUPABASE_URL ? ["SUPABASE_URL"] : []),
        ...(!SUPABASE_PUBLISHABLE_KEY ? ["SUPABASE_PUBLISHABLE_KEY"] : []),
      ];
      const message = `Missing Supabase environment variable(s): ${missing.join(", ")}. Add them to .env and restart the app.`;
      console.error(`[Supabase] ${message}`);
      throw new Error(message);
    }

    const request = getRequest();

    if (!request?.headers) {
      throw new Error("Unauthorized: No request headers available");
    }

    const authHeader = request.headers.get("authorization");

    if (!authHeader) {
      throw new Error("Unauthorized: No authorization header provided");
    }

    if (!authHeader.startsWith("Bearer ")) {
      throw new Error("Unauthorized: Only Bearer tokens are supported");
    }

    const token = authHeader.replace("Bearer ", "");
    if (!token) {
      throw new Error("Unauthorized: No token provided");
    }

    // Verify the access token against GoTrue directly. Constructing a
    // supabase-js client here also starts Realtime, which requires a native
    // WebSocket (Node 22+) in the dev server. No realtime feature is used by
    // these server functions, so the REST verification is sufficient.
    let response: Response;
    try {
      response = await fetch(`${SUPABASE_URL.replace(/\/$/, "")}/auth/v1/user`, {
        headers: {
          apikey: SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${token}`,
        },
        signal: AbortSignal.timeout(10_000),
      });
    } catch {
      throw new Error("Unauthorized: Could not verify token");
    }

    if (!response.ok) {
      throw new Error("Unauthorized: Invalid token");
    }

    const user = (await response.json().catch(() => null)) as SupabaseUser | null;
    if (!user?.id) {
      throw new Error("Unauthorized: No user ID found in token");
    }

    const claims = {
      ...(user.app_metadata ?? {}),
      ...(user.user_metadata ?? {}),
      sub: user.id,
      email: user.email,
      role: user.role,
      aud: user.aud,
    };

    return next({
      context: {
        userId: user.id,
        claims,
        user,
      },
    });
  },
);
