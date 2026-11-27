-- Richer profiles, atomic visit counts, trash retention, and query indexes.

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS occupation text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS company text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS interests text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS github_url text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS twitter_url text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS linkedin_url text;

DO $$
BEGIN
  ALTER TABLE public.profiles ADD CONSTRAINT profiles_occupation_len CHECK (char_length(occupation) <= 120);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$
BEGIN
  ALTER TABLE public.profiles ADD CONSTRAINT profiles_company_len CHECK (char_length(company) <= 120);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$
BEGIN
  ALTER TABLE public.profiles ADD CONSTRAINT profiles_interests_len CHECK (char_length(interests) <= 300);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$
BEGIN
  ALTER TABLE public.profiles ADD CONSTRAINT profiles_github_len CHECK (char_length(github_url) <= 300);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$
BEGIN
  ALTER TABLE public.profiles ADD CONSTRAINT profiles_twitter_len CHECK (char_length(twitter_url) <= 300);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$
BEGIN
  ALTER TABLE public.profiles ADD CONSTRAINT profiles_linkedin_len CHECK (char_length(linkedin_url) <= 300);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Atomic click/visit counter: no read-modify-write races between tabs.
CREATE OR REPLACE FUNCTION public.record_item_view(_item_id uuid)
RETURNS integer
LANGUAGE sql
SECURITY INVOKER
SET search_path = public
AS $$
  UPDATE public.items
  SET view_count = COALESCE(view_count, 0) + 1,
      last_viewed_at = now()
  WHERE id = _item_id
    AND user_id = auth.uid()
  RETURNING view_count;
$$;

REVOKE ALL ON FUNCTION public.record_item_view(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_item_view(uuid) TO authenticated;

-- Deletes every account's expired trash. Intended for the scheduler only.
CREATE OR REPLACE FUNCTION public.purge_expired_trash()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  removed integer;
BEGIN
  DELETE FROM public.items
  WHERE deleted_at IS NOT NULL
    AND deleted_at < now() - interval '15 days';
  GET DIAGNOSTICS removed = ROW_COUNT;
  RETURN removed;
END;
$$;

REVOKE ALL ON FUNCTION public.purge_expired_trash() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.purge_expired_trash() TO service_role;

DO $$
BEGIN
  EXECUTE 'CREATE EXTENSION IF NOT EXISTS pg_cron';
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'pg_cron is unavailable; the app still purges trash on launch';
END $$;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.schedule(
      'linkvault-purge-trash',
      '17 3 * * *',
      'SELECT public.purge_expired_trash()'
    );
  END IF;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'Could not schedule trash cleanup; the app still purges on launch';
END $$;

-- Composite indexes match the list, pinned and recently-viewed queries.
CREATE INDEX IF NOT EXISTS items_user_deleted_sort_idx
  ON public.items (user_id, deleted_at, sort_order);
CREATE INDEX IF NOT EXISTS items_user_deleted_pin_idx
  ON public.items (user_id, deleted_at, pin_order);
CREATE INDEX IF NOT EXISTS items_user_last_viewed_idx
  ON public.items (user_id, last_viewed_at DESC);
CREATE INDEX IF NOT EXISTS items_user_deleted_updated_idx
  ON public.items (user_id, deleted_at, updated_at DESC);