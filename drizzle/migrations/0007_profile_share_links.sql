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
