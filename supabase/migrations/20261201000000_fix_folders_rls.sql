-- Fix infinite recursion in the folders RLS policy.
-- A folder may only point at a parent owned by the same user; checking that
-- through a SECURITY DEFINER helper avoids re-entering the folders policy.
create or replace function public.is_owned_folder(p_folder_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.folders f
    where f.id = p_folder_id and f.user_id = auth.uid()
  );
$$;

revoke all on function public.is_owned_folder(uuid) from public, anon;
grant execute on function public.is_owned_folder(uuid) to authenticated;

drop policy if exists "own folders" on public.folders;
create policy "own folders" on public.folders
for all to authenticated
using (user_id = auth.uid())
with check (
  user_id = auth.uid()
  and (
    parent_id is null
    or (parent_id <> id and public.is_owned_folder(parent_id))
  )
);