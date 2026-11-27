-- AI summaries and suggested tags. Both are filled in by the server after save
-- when AI_API_KEY is configured; the user can accept or ignore suggestions.
ALTER TABLE public.items ADD COLUMN IF NOT EXISTS summary text;
ALTER TABLE public.items ADD COLUMN IF NOT EXISTS suggested_tags text[] NOT NULL DEFAULT '{}';
