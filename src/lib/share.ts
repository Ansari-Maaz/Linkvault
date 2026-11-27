export type SharedItem = {
  title: string;
  url: string | null;
  description: string | null;
  domain: string | null;
  kind: string;
  image_url: string | null;
  favicon_url: string | null;
  content: string | null;
  folder?: string | null;
  folder_id?: string | null;
};

export type SharedFolder = {
  name: string;
  description: string | null;
  owner: string | null;
  items: SharedItem[];
};

export type SharedProfileDetails = {
  name: string;
  display_name: string | null;
  headline: string | null;
  bio: string | null;
  location: string | null;
  website: string | null;
  avatar_url: string | null;
  occupation?: string | null;
  company?: string | null;
  interests?: string | null;
  github_url?: string | null;
  twitter_url?: string | null;
  linkedin_url?: string | null;
};

export type SharedProfileFolder = {
  id: string;
  name: string;
  description: string | null;
  parent_id: string | null;
  color: string;
  position: number;
  item_count: number;
};

export type SharedProfile = {
  profile: SharedProfileDetails;
  folders: SharedProfileFolder[];
  items: SharedItem[];
};

/** Reserved row used to keep a profile snapshot when the share-token migration is unavailable. */
export const PROFILE_SHARE_FOLDER_NAME = "__linkvault_profile_share__";
export const PROFILE_SHARE_MARKER = "linkvault-profile-share";

export type ProfileSnapshot = SharedProfile & {
  kind: typeof PROFILE_SHARE_MARKER;
  version: 1;
};

export function serializeProfileSnapshot(shared: SharedProfile): string {
  const snapshot: ProfileSnapshot = {
    kind: PROFILE_SHARE_MARKER,
    version: 1,
    ...shared,
  };
  return JSON.stringify(snapshot);
}

export function parseProfileSnapshot(value: string | null | undefined): SharedProfile | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value) as Partial<ProfileSnapshot>;
    const name = parsed?.profile?.name ?? parsed?.profile?.display_name;
    if (
      parsed?.kind !== PROFILE_SHARE_MARKER ||
      !parsed.profile ||
      typeof name !== "string" ||
      !name.trim() ||
      !Array.isArray(parsed.folders) ||
      !Array.isArray(parsed.items)
    )
      return null;
    return {
      profile: { ...parsed.profile, name },
      folders: parsed.folders,
      items: parsed.items,
    };
  } catch {
    return null;
  }
}

/** 32 random hex chars — unguessable, and within the database's 20–64 length limit. */
export function newShareToken(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function isValidShareToken(token: string): boolean {
  return /^[a-f0-9]{20,64}$/.test(token);
}

export function shareUrl(
  token: string,
  origin = typeof window !== "undefined" ? window.location.origin : "",
): string {
  return `${origin}/shared/${token}`;
}

export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

/** Readable public link: /u/<name>/f/<folder>/<unguessable-token>. The token is authority. */
export function prettyFolderShareUrl(
  token: string,
  options: { handle: string; folder: string; origin?: string },
): string {
  const origin = options.origin ?? (typeof window !== "undefined" ? window.location.origin : "");
  const handle = slugify(options.handle) || "vault";
  const folder = slugify(options.folder) || "folder";
  return `${origin}/u/${encodeURIComponent(handle)}/f/${encodeURIComponent(folder)}/${token}`;
}

/** Public profile link: /u/<name>/<unguessable-token>. The token is authority. */
export function profileShareUrl(
  token: string,
  options: { handle: string; origin?: string },
): string {
  const origin = options.origin ?? (typeof window !== "undefined" ? window.location.origin : "");
  const handle = slugify(options.handle) || "vault";
  return `${origin}/u/${encodeURIComponent(handle)}/${token}`;
}

/** Plain-text version of a folder for messages, email or notes apps. */
export function folderAsText(name: string, items: { title: string; url: string | null }[]): string {
  const lines = items.map((i) => (i.url ? `• ${i.title}\n  ${i.url}` : `• ${i.title}`));
  return [
    `📁 ${name} (${items.length} ${items.length === 1 ? "item" : "items"})`,
    "",
    ...lines,
  ].join("\n");
}
