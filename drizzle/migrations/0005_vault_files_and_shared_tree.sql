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
