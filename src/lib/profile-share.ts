import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Profile } from "@/lib/profile";
import {
  newShareToken,
  parseProfileSnapshot,
  PROFILE_SHARE_FOLDER_NAME,
  serializeProfileSnapshot,
  type SharedItem,
  type SharedProfile,
  type SharedProfileDetails,
  type SharedProfileFolder,
} from "@/lib/share";

const SNAPSHOT_FOLDER_POSITION = 999_999;

function publicUrl(value: string | null | undefined) {
  return value && /^https?:\/\//i.test(value) ? value : null;
}

function profileDetails(profile: Profile, avatarUrl: string | null): SharedProfileDetails {
  const name = profile.name || profile.display_name || "LinkVault";
  return {
    name,
    display_name: profile.display_name ?? name,
    headline: profile.headline ?? null,
    bio: profile.bio ?? null,
    location: profile.location ?? null,
    website: publicUrl(profile.website),
    avatar_url: avatarUrl,
    occupation: profile.occupation ?? null,
    company: profile.company ?? null,
    interests: profile.interests ?? null,
    github_url: publicUrl(profile.github_url),
    twitter_url: publicUrl(profile.twitter_url),
    linkedin_url: publicUrl(profile.linkedin_url),
  };
}

/**
 * The avatar column normally holds a private Storage path, not a URL. A shared
 * profile has no signed-in user, so sign the object once with a long expiry and
 * put that URL in the snapshot. External avatars are already usable directly.
 */
async function sharedAvatarUrl(profile: Profile): Promise<string | null> {
  const external = publicUrl(profile.avatar_url);
  if (external) return external;
  if (!profile.avatar_url) return publicUrl(profile.avatarSrc);
  try {
    const { data } = await supabase.storage
      .from("avatars")
      .createSignedUrl(profile.avatar_url, 60 * 60 * 24 * 365);
    return publicUrl(data?.signedUrl) ?? publicUrl(profile.avatarSrc);
  } catch {
    return publicUrl(profile.avatarSrc);
  }
}

type SnapshotFolderRow = {
  id: string;
  name: string;
  description: string | null;
  parent_id: string | null;
  color: string;
  position: number;
};

type SnapshotItemRow = {
  title: string;
  url: string | null;
  description: string | null;
  domain: string | null;
  kind: string;
  image_url: string | null;
  favicon_url: string | null;
  content: string | null;
  folder_id: string | null;
};

async function buildProfileSnapshot(profile: Profile): Promise<SharedProfile> {
  const [{ data: folderRows, error: folderError }, { data: itemRows, error: itemError }] =
    await Promise.all([
      supabase
        .from("folders")
        .select("id,name,description,parent_id,color,position")
        .eq("user_id", profile.id)
        .order("position")
        .order("name"),
      supabase
        .from("items")
        .select("title,url,description,domain,kind,image_url,favicon_url,content,folder_id")
        .eq("user_id", profile.id)
        .is("deleted_at", null)
        .order("sort_order")
        .order("created_at", { ascending: false })
        .limit(5000),
    ]);
  if (folderError) throw folderError;
  if (itemError) throw itemError;

  const visibleFolders = ((folderRows ?? []) as SnapshotFolderRow[]).filter(
    (folder) => folder.name !== PROFILE_SHARE_FOLDER_NAME,
  );
  const byId = new Map(visibleFolders.map((folder) => [folder.id, folder]));
  const counts = new Map<string, number>();
  for (const item of (itemRows ?? []) as SnapshotItemRow[]) {
    if (item.folder_id && byId.has(item.folder_id)) {
      counts.set(item.folder_id, (counts.get(item.folder_id) ?? 0) + 1);
    }
  }

  const folders: SharedProfileFolder[] = visibleFolders.map((folder) => ({
    id: folder.id,
    name: folder.name,
    description: folder.description,
    parent_id: folder.parent_id,
    color: folder.color,
    position: folder.position,
    item_count: counts.get(folder.id) ?? 0,
  }));

  const items: SharedItem[] = ((itemRows ?? []) as SnapshotItemRow[])
    .filter((item) => !item.folder_id || byId.has(item.folder_id))
    .map((item) => ({
      title: item.title,
      url: item.url,
      description: item.description,
      domain: item.domain,
      kind: item.kind,
      image_url: item.image_url,
      favicon_url: item.favicon_url,
      // Snapshot note bodies too? No: only uploaded-file metadata is needed by the
      // public cards. Notes and other private item content stay out of the JSON.
      content: item.kind === "file" ? item.content : null,
      folder_id: item.folder_id,
      folder: item.folder_id ? (byId.get(item.folder_id)?.name ?? null) : null,
    }));

  const avatarUrl = await sharedAvatarUrl(profile);
  return { profile: profileDetails(profile, avatarUrl), folders, items };
}

type SnapshotFolder = {
  id: string;
  share_token: string | null;
  description: string | null;
};

async function findProfileShareFolder(userId: string): Promise<SnapshotFolder | null> {
  const { data, error } = await supabase
    .from("folders")
    .select("id,share_token,description")
    .eq("user_id", userId)
    .eq("name", PROFILE_SHARE_FOLDER_NAME)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return (data as SnapshotFolder | null) ?? null;
}

export async function getProfileShareFolder(
  userId: string,
): Promise<{ id: string; token: string } | null> {
  const row = await findProfileShareFolder(userId);
  if (!row?.share_token || !parseProfileSnapshot(row.description)) return null;
  return { id: row.id, token: row.share_token };
}

export const profileShareQuery = (userId: string | null) =>
  queryOptions({
    queryKey: ["profile-share", userId ?? "anon"],
    enabled: !!userId,
    staleTime: 1000 * 30,
    queryFn: async () => (userId ? getProfileShareFolder(userId) : null),
  });

export async function saveProfileSnapshot(
  profile: Profile,
  tokenOverride?: string,
): Promise<{ token: string }> {
  const existing = await findProfileShareFolder(profile.id);
  const token = tokenOverride ?? existing?.share_token ?? newShareToken();
  const snapshot = await buildProfileSnapshot(profile);
  const description = serializeProfileSnapshot(snapshot);
  const { error } = existing
    ? await supabase
        .from("folders")
        .update({ share_token: token, description })
        .eq("id", existing.id)
    : await supabase.from("folders").insert({
        user_id: profile.id,
        name: PROFILE_SHARE_FOLDER_NAME,
        description,
        share_token: token,
        position: SNAPSHOT_FOLDER_POSITION,
      });
  if (error) throw error;
  return { token };
}

export async function refreshProfileSnapshot(profile: Profile, token: string): Promise<boolean> {
  const existing = await findProfileShareFolder(profile.id);
  if (!existing || existing.share_token !== token) return false;
  const snapshot = await buildProfileSnapshot(profile);
  const { error } = await supabase
    .from("folders")
    .update({ description: serializeProfileSnapshot(snapshot) })
    .eq("id", existing.id);
  if (error) throw error;
  return true;
}

export async function deleteProfileSnapshot(userId: string): Promise<void> {
  const { error } = await supabase
    .from("folders")
    .delete()
    .eq("user_id", userId)
    .eq("name", PROFILE_SHARE_FOLDER_NAME);
  if (error) throw error;
}
