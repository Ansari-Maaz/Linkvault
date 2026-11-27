import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
export type ProfileFields = Pick<
  ProfileRow,
  | "display_name"
  | "headline"
  | "bio"
  | "location"
  | "website"
  | "occupation"
  | "company"
  | "interests"
  | "github_url"
  | "twitter_url"
  | "linkedin_url"
>;

export const PROFILE_LIMITS = {
  display_name: 80,
  headline: 120,
  bio: 500,
  location: 80,
  website: 300,
  occupation: 120,
  company: 120,
  interests: 300,
  github_url: 300,
  twitter_url: 300,
  linkedin_url: 300,
} as const;
export const AVATAR_MAX_BYTES = 3 * 1024 * 1024;

/** Turns "example.com" into "https://example.com"; returns null for blank, throws for anything that isn't a web address. */
export function normalizeWebsite(input: string | null | undefined): string | null {
  const raw = (input ?? "").trim();
  if (!raw) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    throw new Error("Must be a valid web address");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:")
    throw new Error("Must start with http or https");
  if (!url.hostname.includes(".")) throw new Error("Must be a valid web address");
  return url.toString();
}

const TEXT_KEYS = [
  "display_name",
  "headline",
  "bio",
  "location",
  "occupation",
  "company",
  "interests",
] as const;
const URL_KEYS = ["website", "github_url", "twitter_url", "linkedin_url"] as const;
const EXTENDED_KEYS = [
  "occupation",
  "company",
  "interests",
  "github_url",
  "twitter_url",
  "linkedin_url",
] as const;

/** Trims fields, turns blanks into null and enforces length limits. */
export function cleanProfile(fields: Partial<ProfileFields>): ProfileFields {
  const out = {} as ProfileFields;
  for (const key of TEXT_KEYS) {
    const v = (fields[key] ?? "").trim();
    if (v.length > PROFILE_LIMITS[key])
      throw new Error(`${labelFor(key)} can be at most ${PROFILE_LIMITS[key]} characters`);
    out[key] = v || null;
  }
  for (const key of URL_KEYS) {
    let value: string | null = null;
    try {
      value = normalizeWebsite(fields[key]);
    } catch {
      throw new Error(`${labelFor(key)} must be a valid web address`);
    }
    if (value && value.length > PROFILE_LIMITS[key])
      throw new Error(`${labelFor(key)} is too long`);
    out[key] = value;
  }
  return out;
}

function labelFor(key: keyof ProfileFields) {
  return {
    display_name: "Name",
    headline: "Headline",
    bio: "Bio",
    location: "Location",
    website: "Website",
    occupation: "Occupation",
    company: "Company",
    interests: "Interests",
    github_url: "GitHub",
    twitter_url: "X / Twitter",
    linkedin_url: "LinkedIn",
  }[key];
}

function metaString(user: User | null | undefined, ...keys: string[]) {
  const meta = (user?.user_metadata ?? {}) as Record<string, unknown>;
  for (const k of keys) if (typeof meta[k] === "string" && meta[k]) return meta[k] as string;
  return null;
}

/** Extended profile fields can live in auth metadata until the DB migration is applied. */
function metadataProfile(user: User | null | undefined): Partial<ProfileFields> {
  const meta = (user?.user_metadata ?? {}) as Record<string, unknown>;
  const source = meta.linkvault_profile;
  if (!source || typeof source !== "object") return {};
  const values = source as Record<string, unknown>;
  const out: Partial<ProfileFields> = {};
  for (const key of EXTENDED_KEYS) {
    const value = values[key];
    if (typeof value === "string" || value === null) out[key] = value;
  }
  return out;
}

function isMissingColumn(error: { code?: string; message?: string } | null) {
  return Boolean(
    error &&
    (error.code === "PGRST204" ||
      error.code === "42703" ||
      /column .* does not exist|could not find the '.*' column/i.test(error.message ?? "")),
  );
}

export type Profile = ProfileRow & { avatarSrc: string | null; name: string };

async function resolveAvatar(path: string | null) {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return path;
  const { data } = await supabase.storage.from("avatars").createSignedUrl(path, 60 * 60 * 6);
  return data?.signedUrl ?? null;
}

export const profileQuery = (user: User | null) =>
  queryOptions({
    queryKey: ["profile", user?.id ?? "anon"],
    enabled: !!user,
    staleTime: 1000 * 60 * 30,
    queryFn: async (): Promise<Profile> => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user!.id)
        .maybeSingle();
      if (error) throw error;
      const row: ProfileRow = data ?? {
        id: user!.id,
        display_name: null,
        headline: null,
        bio: null,
        location: null,
        website: null,
        occupation: null,
        company: null,
        interests: null,
        github_url: null,
        twitter_url: null,
        linkedin_url: null,
        avatar_url: null,
        share_token: null,
        created_at: user!.created_at,
        updated_at: user!.created_at,
      };
      const merged = { ...row, ...metadataProfile(user) };
      const avatarSrc =
        (await resolveAvatar(merged.avatar_url)) ?? metaString(user, "avatar_url", "picture");
      const name =
        merged.display_name ??
        metaString(user, "full_name", "name") ??
        user!.email?.split("@")[0] ??
        "You";
      return { ...merged, avatarSrc, name };
    },
  });

export function useProfile(user: User | null) {
  return useQuery(profileQuery(user));
}

export function useSaveProfile(user: User | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (fields: Partial<ProfileFields>) => {
      const clean = cleanProfile(fields);
      const { error } = await supabase.from("profiles").upsert({ id: user!.id, ...clean });
      if (!error) {
        // If older extended details were stashed in auth metadata, clear them so
        // the real columns remain the source of truth after the migration lands.
        if (Object.keys(metadataProfile(user)).length > 0) {
          await supabase.auth.updateUser({ data: { linkvault_profile: null } });
        }
        return clean;
      }
      if (!isMissingColumn(error)) throw error;

      // Migration 0006 may not be applied yet. Keep the original columns working
      // and persist the extended details in auth metadata as a compatible fallback.
      const { error: legacyError } = await supabase.from("profiles").upsert({
        id: user!.id,
        display_name: clean.display_name,
        headline: clean.headline,
        bio: clean.bio,
        location: clean.location,
        website: clean.website,
      });
      if (legacyError) throw legacyError;
      const { error: metadataError } = await supabase.auth.updateUser({
        data: {
          linkvault_profile: Object.fromEntries(EXTENDED_KEYS.map((key) => [key, clean[key]])),
        },
      });
      if (metadataError) throw metadataError;
      return clean;
    },
    onSuccess: (clean) => {
      qc.setQueryData<Profile>(profileQuery(user).queryKey, (old) =>
        old ? { ...old, ...clean, name: clean.display_name ?? old.name } : old,
      );
      void qc.invalidateQueries({ queryKey: ["profile"] });
    },
  });
}

export function useAvatar(user: User | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ file, previous }: { file: File | null; previous: string | null }) => {
      let path: string | null = null;
      if (file) {
        if (!file.type.startsWith("image/")) throw new Error("Please choose an image file");
        if (file.size > AVATAR_MAX_BYTES) throw new Error("Image must be 3 MB or smaller");
        const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
        path = `${user!.id}/avatar-${Date.now()}.${ext}`;
        const { error } = await supabase.storage
          .from("avatars")
          .upload(path, file, { contentType: file.type, upsert: true });
        if (error) throw error;
      }
      const { error } = await supabase.from("profiles").upsert({ id: user!.id, avatar_url: path });
      if (error) throw error;
      if (previous && !/^https?:\/\//.test(previous))
        await supabase.storage.from("avatars").remove([previous]);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["profile"] }),
  });
}
