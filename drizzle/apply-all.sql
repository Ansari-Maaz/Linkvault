-- LinkVault — fresh database install
-- Generated from drizzle/migrations/0000 through 0009.
-- Run once in the Supabase SQL Editor on an EMPTY project.
-- Do not run this against a database that already has these tables.

begin;

-- ============================================================
-- 0000_migration.sql
-- ============================================================
create table public.folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  name text not null check (char_length(name) between 1 and 120),
  description text,
  color text not null default 'amber',
  parent_id uuid references public.folders(id) on delete cascade,
  is_pinned boolean not null default false,
  pin_order int not null default 0,
  position int not null default 0,
  created_at timestamptz not null default now()
);
create index on public.folders(user_id);

create table public.items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  kind text not null default 'link' check (kind in ('link','article','video','repo','pdf','image','doc','note','other')),
  url text,
  normalized_url text,
  title text not null check (char_length(title) between 1 and 500),
  description text,
  content text,
  favicon_url text,
  image_url text,
  site_name text,
  domain text,
  author text,
  published_at timestamptz,
  folder_id uuid references public.folders(id) on delete set null,
  is_favorite boolean not null default false,
  is_pinned boolean not null default false,
  pin_order int not null default 0,
  reading_status text not null default 'none' check (reading_status in ('none','unread','reading','completed')),
  in_inbox boolean not null default true,
  duplicate_of uuid references public.items(id) on delete set null,
  deleted_at timestamptz,
  last_viewed_at timestamptz,
  view_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.items(user_id, created_at desc);
create unique index items_unique_url on public.items(user_id, normalized_url)
  where normalized_url is not null and duplicate_of is null and deleted_at is null;

create table public.tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  name text not null check (char_length(name) between 1 and 60),
  created_at timestamptz not null default now(),
  unique (user_id, name)
);
create table public.item_tags (
  item_id uuid not null references public.items(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  user_id uuid not null default auth.uid(),
  primary key (item_id, tag_id)
);
create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  item_id uuid references public.items(id) on delete cascade,
  action text not null,
  created_at timestamptz not null default now()
);
create index on public.activity_logs(user_id, created_at desc);
create table public.user_preferences (
  user_id uuid primary key default auth.uid(),
  dashboard jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

grant select, insert, update, delete on public.folders, public.items, public.tags, public.item_tags, public.activity_logs, public.user_preferences to authenticated;
grant all on public.folders, public.items, public.tags, public.item_tags, public.activity_logs, public.user_preferences to service_role;

alter table public.folders enable row level security;
alter table public.items enable row level security;
alter table public.tags enable row level security;
alter table public.item_tags enable row level security;
alter table public.activity_logs enable row level security;
alter table public.user_preferences enable row level security;

create policy "own folders" on public.folders for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own items" on public.items for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own tags" on public.tags for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own item_tags" on public.item_tags for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own activity" on public.activity_logs for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own prefs" on public.user_preferences for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end $$;
create trigger items_touch before update on public.items for each row execute function public.touch_updated_at();

-- ============================================================
-- 0001_create_profiles.sql
-- ============================================================
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid(),
  display_name text,
  headline text,
  bio text,
  location text,
  website text,
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT profiles_display_name_len CHECK (char_length(display_name) <= 80),
  CONSTRAINT profiles_headline_len CHECK (char_length(headline) <= 120),
  CONSTRAINT profiles_bio_len CHECK (char_length(bio) <= 500),
  CONSTRAINT profiles_location_len CHECK (char_length(location) <= 80),
  CONSTRAINT profiles_website_len CHECK (char_length(website) <= 300),
  CONSTRAINT profiles_avatar_len CHECK (char_length(avatar_url) <= 1000)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "own profile" ON public.profiles FOR ALL TO authenticated
  USING (id = auth.uid()) WITH CHECK (id = auth.uid());

CREATE TRIGGER profiles_touch_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ============================================================
-- 0002_avatar_storage_policies.sql
-- ============================================================
CREATE POLICY "avatar upload own folder" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "avatar update own folder" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "avatar delete own folder" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "avatar read own folder" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

-- ============================================================
-- 0003_items_custom_order.sql
-- ============================================================
ALTER TABLE public.items ADD COLUMN IF NOT EXISTS sort_order double precision NOT NULL DEFAULT (-extract(epoch from now()));
UPDATE public.items SET sort_order = -extract(epoch from created_at);
CREATE INDEX IF NOT EXISTS items_user_sort_order_idx ON public.items (user_id, sort_order);
COMMENT ON COLUMN public.items.in_inbox IS 'DEPRECATED: inbox feature removed';
COMMENT ON COLUMN public.items.reading_status IS 'DEPRECATED: reading queue feature removed';

-- ============================================================
-- 0004_folder_share_links.sql
-- ============================================================
ALTER TABLE public.folders ADD COLUMN share_token text;
ALTER TABLE public.folders ADD CONSTRAINT folders_share_token_len CHECK (share_token IS NULL OR char_length(share_token) BETWEEN 20 AND 64);
CREATE UNIQUE INDEX folders_share_token_key ON public.folders(share_token) WHERE share_token IS NOT NULL;

CREATE OR REPLACE FUNCTION public.get_shared_folder(_token text)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'name', f.name,
    'description', f.description,
    'owner', (SELECT p.display_name FROM public.profiles p WHERE p.id = f.user_id),
    'items', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'title', i.title,
        'url', i.url,
        'description', i.description,
        'domain', i.domain,
        'kind', i.kind,
        'image_url', i.image_url,
        'favicon_url', i.favicon_url,
        'content', CASE WHEN i.kind = 'note' THEN i.content END
      ) ORDER BY i.sort_order, i.created_at DESC)
      FROM public.items i
      WHERE i.folder_id = f.id AND i.user_id = f.user_id AND i.deleted_at IS NULL
    ), '[]'::jsonb)
  )
  FROM public.folders f
  WHERE _token IS NOT NULL AND char_length(_token) >= 20 AND f.share_token = _token
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_shared_folder(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_shared_folder(text) TO anon, authenticated, service_role;

-- ============================================================
-- 0005_vault_files_and_shared_tree.sql
-- ============================================================
-- Uploaded files are a first-class item kind.
ALTER TABLE public.items DROP CONSTRAINT IF EXISTS items_kind_check;
ALTER TABLE public.items ADD CONSTRAINT items_kind_check
  CHECK (kind IN ('link', 'article', 'video', 'repo', 'pdf', 'image', 'doc', 'note', 'file', 'other'));

-- Storage for uploaded files. The app falls back to a same-origin local store
-- when this bucket is not present, so uploads keep working in development.
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('vault-files', 'vault-files', true, 20971520)
ON CONFLICT (id) DO UPDATE SET public = true, file_size_limit = 20971520;

-- Avatars have policies from 0002 but the bucket itself was never created.
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('avatars', 'avatars', false, 3145728)
ON CONFLICT (id) DO UPDATE SET public = false, file_size_limit = 3145728;

-- Files are served through unguessable public URLs. Only their owner may list
-- the bucket, so one vault can never enumerate another vault's uploads.
DROP POLICY IF EXISTS "vault files read" ON storage.objects;
CREATE POLICY "vault files read" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'vault-files' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "vault files upload own" ON storage.objects;
CREATE POLICY "vault files upload own" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'vault-files' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "vault files update own" ON storage.objects;
CREATE POLICY "vault files update own" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'vault-files' AND (storage.foldername(name))[1] = auth.uid()::text)
  WITH CHECK (bucket_id = 'vault-files' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "vault files delete own" ON storage.objects;
CREATE POLICY "vault files delete own" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'vault-files' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Share a folder and everything inside its subfolders. File metadata travels in
-- `content` so the public page can show a download card without exposing the vault.
CREATE OR REPLACE FUNCTION public.get_shared_folder(_token text)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH RECURSIVE shared_folders AS (
    SELECT id, user_id FROM public.folders WHERE share_token = _token
    UNION ALL
    SELECT c.id, c.user_id FROM public.folders c
    JOIN shared_folders s ON c.parent_id = s.id AND c.user_id = s.user_id
  )
  SELECT jsonb_build_object(
    'name', f.name,
    'description', f.description,
    'owner', (SELECT p.display_name FROM public.profiles p WHERE p.id = f.user_id),
    'items', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'title', i.title,
        'url', i.url,
        'description', i.description,
        'domain', i.domain,
        'kind', i.kind,
        'image_url', i.image_url,
        'favicon_url', i.favicon_url,
        'content', i.content,
        'folder', (SELECT sf.name FROM public.folders sf WHERE sf.id = i.folder_id)
      ) ORDER BY i.sort_order, i.created_at DESC)
      FROM public.items i
      WHERE i.folder_id IN (SELECT id FROM shared_folders)
        AND i.user_id = f.user_id
        AND i.deleted_at IS NULL
    ), '[]'::jsonb)
  )
  FROM public.folders f
  WHERE _token IS NOT NULL AND char_length(_token) >= 20 AND f.share_token = _token
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_shared_folder(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_shared_folder(text) TO anon, authenticated, service_role;

-- ============================================================
-- 0006_profile_trash_views_perf.sql
-- ============================================================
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

-- ============================================================
-- 0007_profile_share_links.sql
-- ============================================================
-- Share an entire profile: profile details, every folder and every non-deleted item.
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS share_token text;

DO $$
BEGIN
  ALTER TABLE public.profiles ADD CONSTRAINT profiles_share_token_len
    CHECK (share_token IS NULL OR char_length(share_token) BETWEEN 20 AND 64);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS profiles_share_token_key
  ON public.profiles(share_token) WHERE share_token IS NOT NULL;

CREATE OR REPLACE FUNCTION public.get_shared_profile(_token text)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH shared_profile AS (
    SELECT *
    FROM public.profiles
    WHERE _token IS NOT NULL
      AND char_length(_token) BETWEEN 20 AND 64
      AND share_token = _token
    LIMIT 1
  ),
  profile_folders AS (
    SELECT
      f.id,
      f.name,
      f.description,
      f.parent_id,
      f.color,
      f.position,
      f.created_at,
      (
        SELECT count(*)::int
        FROM public.items i
        WHERE i.folder_id = f.id
          AND i.user_id = f.user_id
          AND i.deleted_at IS NULL
      ) AS item_count
    FROM public.folders f
    JOIN shared_profile p ON p.id = f.user_id
  ),
  profile_items AS (
    SELECT
      i.title,
      i.url,
      i.description,
      i.domain,
      i.kind,
      i.image_url,
      i.favicon_url,
      i.content,
      i.folder_id,
      i.sort_order,
      i.created_at,
      (SELECT f.name FROM public.folders f WHERE f.id = i.folder_id) AS folder
    FROM public.items i
    JOIN shared_profile p ON p.id = i.user_id
    WHERE i.deleted_at IS NULL
  )
  SELECT jsonb_build_object(
    'profile', jsonb_build_object(
      'name', COALESCE(NULLIF(p.display_name, ''), 'A LinkVault member'),
      'display_name', p.display_name,
      'headline', p.headline,
      'bio', p.bio,
      'location', p.location,
      'website', p.website,
      'avatar_url', p.avatar_url,
      'occupation', to_jsonb(p) -> 'occupation',
      'company', to_jsonb(p) -> 'company',
      'interests', to_jsonb(p) -> 'interests',
      'github_url', to_jsonb(p) -> 'github_url',
      'twitter_url', to_jsonb(p) -> 'twitter_url',
      'linkedin_url', to_jsonb(p) -> 'linkedin_url'
    ),
    'folders', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', f.id,
        'name', f.name,
        'description', f.description,
        'parent_id', f.parent_id,
        'color', f.color,
        'position', f.position,
        'item_count', f.item_count
      ) ORDER BY f.position, f.created_at)
      FROM profile_folders f
    ), '[]'::jsonb),
    'items', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'title', i.title,
        'url', i.url,
        'description', i.description,
        'domain', i.domain,
        'kind', i.kind,
        'image_url', i.image_url,
        'favicon_url', i.favicon_url,
        'content', CASE WHEN i.kind = 'file' THEN i.content END,
        'folder_id', i.folder_id,
        'folder', i.folder
      ) ORDER BY i.folder_id NULLS LAST, i.sort_order, i.created_at DESC)
      FROM profile_items i
    ), '[]'::jsonb)
  )
  FROM shared_profile p;
$$;

REVOKE ALL ON FUNCTION public.get_shared_profile(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_shared_profile(text) TO anon, authenticated, service_role;

-- ============================================================
-- 0008_security_hardening.sql
-- ============================================================
-- Security hardening: block cross-tenant references and non-web link schemes.
-- Policies previously checked only user_id, so a signed-in user could attach
-- their rows to another user's folder, item or tag.

DROP POLICY IF EXISTS "own folders" ON public.folders;
CREATE POLICY "own folders" ON public.folders FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (
    user_id = auth.uid()
    AND (parent_id IS NULL OR EXISTS (
      SELECT 1 FROM public.folders p WHERE p.id = parent_id AND p.user_id = auth.uid()
    ))
  );

DROP POLICY IF EXISTS "own items" ON public.items;
CREATE POLICY "own items" ON public.items FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (
    user_id = auth.uid()
    AND (folder_id IS NULL OR EXISTS (
      SELECT 1 FROM public.folders f WHERE f.id = folder_id AND f.user_id = auth.uid()
    ))
  );

DROP POLICY IF EXISTS "own item_tags" ON public.item_tags;
CREATE POLICY "own item_tags" ON public.item_tags FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (SELECT 1 FROM public.items i WHERE i.id = item_id AND i.user_id = auth.uid())
    AND EXISTS (SELECT 1 FROM public.tags t WHERE t.id = tag_id AND t.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "own activity" ON public.activity_logs;
CREATE POLICY "own activity" ON public.activity_logs FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (
    user_id = auth.uid()
    AND (item_id IS NULL OR EXISTS (
      SELECT 1 FROM public.items i WHERE i.id = item_id AND i.user_id = auth.uid()
    ))
  );

-- Stored links are rendered as <a href>. Only http(s) may be stored, which
-- blocks javascript: and data: URLs in shared pages. NOT VALID enforces the
-- rule on new and updated rows without scanning existing data; run
-- VALIDATE CONSTRAINT after cleaning up old rows.
ALTER TABLE public.items DROP CONSTRAINT IF EXISTS items_url_scheme_check;
ALTER TABLE public.items ADD CONSTRAINT items_url_scheme_check
  CHECK (url IS NULL OR url = '' OR url ~* '^https?://') NOT VALID;

-- ============================================================
-- 0009_ai_summaries.sql
-- ============================================================
-- AI summaries and suggested tags. Both are filled in by the server after save
-- when AI_API_KEY is configured; the user can accept or ignore suggestions.
ALTER TABLE public.items ADD COLUMN IF NOT EXISTS summary text;
ALTER TABLE public.items ADD COLUMN IF NOT EXISTS suggested_tags text[] NOT NULL DEFAULT '{}';

commit;
