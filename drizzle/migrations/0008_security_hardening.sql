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
