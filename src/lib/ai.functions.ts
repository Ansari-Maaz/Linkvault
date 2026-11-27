import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isDevAuthBypass } from "./dev-auth";

export type AiSummary =
  { ok: true; summary: string; tags: string[] } | { ok: false; error: string };

const SYSTEM_PROMPT =
  'You summarise a saved web page or note for a personal bookmark vault. Reply only with JSON: {"summary": at most two plain sentences, "tags": 2 to 5 short lowercase topic tags}. Use only the information provided.';

/**
 * Summarises one saved item and suggests tags. Uses any OpenAI-compatible
 * chat endpoint: set AI_API_KEY (required), and optionally AI_BASE_URL and
 * AI_MODEL on the server. Without a key the function reports it is off.
 */
export const summarizeItem = createServerFn({ method: "POST" })
  .middleware(isDevAuthBypass ? [] : [requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        title: z.string().max(500),
        url: z.string().max(2048).nullable(),
        description: z.string().max(4000).nullable(),
        content: z.string().max(8000).nullable(),
      })
      .parse(d),
  )
  .handler(async ({ data }): Promise<AiSummary> => {
    const key = process.env.AI_API_KEY;
    if (!key) return { ok: false, error: "AI is off. Set AI_API_KEY on the server to enable it." };
    const base = (process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
    const model = process.env.AI_MODEL || "gpt-4o-mini";

    let res: Response;
    try {
      res = await fetch(`${base}/chat/completions`, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model,
          temperature: 0.2,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: JSON.stringify(data) },
          ],
        }),
        signal: AbortSignal.timeout(20_000),
      });
    } catch {
      return { ok: false, error: "The AI provider could not be reached." };
    }
    if (!res.ok) return { ok: false, error: `The AI provider answered ${res.status}.` };

    const json = (await res.json().catch(() => null)) as {
      choices?: { message?: { content?: string } }[];
    } | null;
    let parsed: { summary?: unknown; tags?: unknown } = {};
    try {
      parsed = JSON.parse(json?.choices?.[0]?.message?.content ?? "{}");
    } catch {
      return { ok: false, error: "The AI answer could not be read." };
    }
    const summary = typeof parsed.summary === "string" ? parsed.summary.trim().slice(0, 600) : "";
    if (!summary) return { ok: false, error: "The AI returned no summary." };
    const tags = Array.isArray(parsed.tags)
      ? parsed.tags
          .filter((t): t is string => typeof t === "string")
          .map((t) => t.trim().toLowerCase().slice(0, 32))
          .filter(Boolean)
          .slice(0, 5)
      : [];
    return { ok: true, summary, tags };
  });
