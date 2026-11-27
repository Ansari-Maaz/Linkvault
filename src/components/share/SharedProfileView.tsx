import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useMemo, useState } from "react";
import {
  BriefcaseBusiness,
  Building2,
  Check,
  Copy,
  ExternalLink,
  FolderOpen,
  Github,
  Globe2,
  Linkedin,
  Loader2,
  LockKeyhole,
  MapPin,
  Share2,
  Twitter,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { SharedItemCard } from "@/components/share/SharedFolderView";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { getSharedProfile } from "@/lib/share.functions";
import { safeHttpHref } from "@/lib/url";
import {
  isValidShareToken,
  type SharedItem,
  type SharedProfile,
  type SharedProfileFolder,
} from "@/lib/share";

export function SharedProfileView({ token }: { token: string }) {
  const fetchShared = useServerFn(getSharedProfile);
  const valid = isValidShareToken(token);
  const { data, isLoading, error } = useQuery({
    queryKey: ["shared-profile", token],
    queryFn: () => fetchShared({ data: { token } }),
    enabled: valid,
    staleTime: 1000 * 30,
    retry: false,
  });
  const shared = data as SharedProfile | null | undefined;

  return (
    <div className="relative min-h-dvh overflow-x-hidden bg-background text-foreground">
      <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute inset-0 aurora opacity-35" />
        <div className="absolute inset-0 grid-lines opacity-[0.14] [mask-image:radial-gradient(ellipse_at_50%_0%,black,transparent_70%)]" />
      </div>

      <header className="relative mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-5 sm:px-6">
        <Link to="/" aria-label="LinkVault home">
          <Logo />
        </Link>
        <Link
          to="/dashboard"
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-border/70 bg-card/60 px-3 text-xs font-medium text-muted-foreground backdrop-blur-sm transition-colors hover:border-primary/40 hover:text-foreground"
        >
          <LockKeyhole className="size-3.5" /> Open LinkVault
        </Link>
      </header>

      <main className="relative mx-auto w-full max-w-5xl px-4 pb-16 pt-4 sm:px-6 sm:pt-8">
        {isLoading ? (
          <div className="flex min-h-[45vh] items-center justify-center">
            <Loader2 className="size-6 animate-spin text-primary" />
          </div>
        ) : !valid || error || !shared ? (
          <div className="mx-auto max-w-md py-20 text-center">
            <span className="mx-auto grid size-14 place-items-center rounded-2xl border border-border/70 bg-card/70 text-muted-foreground">
              <LockKeyhole className="size-6" />
            </span>
            <h1 className="mt-5 font-display text-2xl font-semibold tracking-tight">
              This profile isn't shared
            </h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              The link may have been turned off, or the address is incomplete. Ask the owner for a
              fresh link.
            </p>
            <Button asChild className="mt-5">
              <Link to="/">Visit LinkVault</Link>
            </Button>
          </div>
        ) : (
          <SharedProfileContent shared={shared} />
        )}
      </main>
    </div>
  );
}

type FolderEntry = {
  folder: SharedProfileFolder;
  path: string[];
};

function flattenFolders(folders: SharedProfileFolder[]): FolderEntry[] {
  const sorted = [...folders].sort(
    (a, b) => a.position - b.position || a.name.localeCompare(b.name),
  );
  const known = new Set(sorted.map((folder) => folder.id));
  const children = new Map<string | null, SharedProfileFolder[]>();
  for (const folder of sorted) {
    const parent = folder.parent_id && known.has(folder.parent_id) ? folder.parent_id : null;
    const list = children.get(parent) ?? [];
    list.push(folder);
    children.set(parent, list);
  }

  const out: FolderEntry[] = [];
  const seen = new Set<string>();
  const walk = (parent: string | null, parentPath: string[]) => {
    for (const folder of children.get(parent) ?? []) {
      if (seen.has(folder.id)) continue;
      seen.add(folder.id);
      const path = [...parentPath, folder.name];
      out.push({ folder, path });
      walk(folder.id, path);
    }
  };
  walk(null, []);
  for (const folder of sorted) {
    if (seen.has(folder.id)) continue;
    seen.add(folder.id);
    out.push({ folder, path: [folder.name] });
    walk(folder.id, [folder.name]);
  }
  return out;
}

function safeHttpUrl(value: string | null | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol === "http:" || url.protocol === "https:") return url.toString();
  } catch {
    return null;
  }
  return null;
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "L";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return (parts[0]![0]! + parts[parts.length - 1]![0]!).toUpperCase();
}

function SharedProfileContent({ shared }: { shared: SharedProfile }) {
  const { profile, folders, items } = shared;
  const entries = useMemo(() => flattenFolders(folders), [folders]);
  const folderIds = useMemo(() => new Set(folders.map((folder) => folder.id)), [folders]);
  const [copied, setCopied] = useState(false);

  const grouped = useMemo(() => {
    const byFolder = new Map<string, SharedItem[]>();
    const unsorted: SharedItem[] = [];
    for (const item of items) {
      if (item.folder_id && folderIds.has(item.folder_id)) {
        const list = byFolder.get(item.folder_id) ?? [];
        list.push(item);
        byFolder.set(item.folder_id, list);
      } else {
        unsorted.push(item);
      }
    }
    const sections = entries.flatMap((entry) => {
      const list = byFolder.get(entry.folder.id) ?? [];
      return list.length > 0
        ? [{ key: entry.folder.id, name: entry.folder.name, path: entry.path, items: list }]
        : [];
    });
    if (unsorted.length > 0) {
      sections.push({
        key: "unsorted",
        name: "Unsorted links",
        path: ["Unsorted links"],
        items: unsorted,
      });
    }
    return sections;
  }, [entries, folderIds, items]);

  const copyLinks = useCallback(async () => {
    const text = items
      .filter((item) => item.url)
      .map((item) => (item.url ? `${item.title}\n${item.url}` : item.title))
      .join("\n\n");
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard can be blocked in embedded browsers */
    }
  }, [items]);

  const avatar = safeHttpUrl(profile.avatar_url);
  const website = safeHttpUrl(profile.website);
  const socials = [
    { label: "Website", href: website, icon: Globe2 },
    { label: "GitHub", href: safeHttpUrl(profile.github_url), icon: Github },
    { label: "X / Twitter", href: safeHttpUrl(profile.twitter_url), icon: Twitter },
    { label: "LinkedIn", href: safeHttpUrl(profile.linkedin_url), icon: Linkedin },
  ].filter((link): link is { label: string; href: string; icon: typeof Globe2 } =>
    Boolean(link.href),
  );

  return (
    <>
      <section className="glass relative overflow-hidden rounded-[26px] border border-border/70 p-5 shadow-card sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-20 -top-24 size-64 rounded-full bg-primary/15 blur-3xl"
        />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-6">
          <Avatar className="size-20 shrink-0 border-4 border-card shadow-card sm:size-24">
            {avatar && <AvatarImage src={avatar} alt={profile.name} className="object-cover" />}
            <AvatarFallback className="bg-primary/15 font-display text-2xl font-semibold text-primary">
              {initials(profile.name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-primary">
              <span className="size-1.5 rounded-full bg-primary shadow-[0_0_12px_var(--primary)]" />
              Shared profile <span className="text-muted-foreground/40">/</span>
              <span className="text-muted-foreground">read-only</span>
            </p>
            <h1 className="mt-3 text-balance font-display text-[clamp(2rem,6vw,3.6rem)] font-semibold leading-[1.02] tracking-[-0.045em]">
              {profile.name}
              <span className="text-primary">.</span>
            </h1>
            {profile.headline && (
              <p className="mt-1 text-base font-medium text-foreground/90">{profile.headline}</p>
            )}
            {profile.bio && (
              <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
                {profile.bio}
              </p>
            )}
            {profile.interests && (
              <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
                <span className="font-medium text-foreground/80">Interests:</span>{" "}
                {profile.interests}
              </p>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
              {profile.location && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="size-3.5 text-primary" /> {profile.location}
                </span>
              )}
              {profile.occupation && (
                <span className="inline-flex items-center gap-1.5">
                  <BriefcaseBusiness className="size-3.5 text-primary" /> {profile.occupation}
                </span>
              )}
              {profile.company && (
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="size-3.5 text-primary" /> {profile.company}
                </span>
              )}
            </div>

            {socials.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {socials.map((link) => (
                  <a
                    key={link.label}
                    href={safeHttpHref(link.href)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card/60 px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                  >
                    <link.icon className="size-3.5" /> {link.label}
                    <ExternalLink className="size-3" />
                  </a>
                ))}
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-border/60 bg-background/50 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                {items.length} {items.length === 1 ? "item" : "items"}
              </span>
              <span className="rounded-full border border-border/60 bg-background/50 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                {folders.length} {folders.length === 1 ? "folder" : "folders"}
              </span>
              {items.some((item) => item.url) && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 rounded-full"
                  onClick={copyLinks}
                >
                  {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy all links"}
                </Button>
              )}
            </div>
          </div>
        </div>
      </section>

      {folders.length > 0 && (
        <section className="mt-10">
          <div className="mb-4 flex items-end justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-primary">
                Organized
              </p>
              <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight">Folders</h2>
            </div>
            <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              {folders.length} total
            </span>
          </div>
          <ul className="grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
            {entries.map(({ folder, path }) => {
              const body = (
                <>
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-border/60 bg-background/70 text-primary">
                    <FolderOpen className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{folder.name}</p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {path.length > 1
                        ? path.slice(0, -1).join(" / ")
                        : folder.description || "Folder"}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full border border-border/60 bg-background/50 px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                    {folder.item_count}
                  </span>
                </>
              );
              return (
                <li key={folder.id} className="min-w-0">
                  {folder.item_count > 0 ? (
                    <a
                      href={"#folder-" + folder.id}
                      className="flex h-full items-center gap-3 rounded-2xl border border-border/70 bg-card/65 p-4 text-left shadow-card backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:border-primary/35 hover:bg-card/90 hover:shadow-ember"
                    >
                      {body}
                    </a>
                  ) : (
                    <div className="flex h-full items-center gap-3 rounded-2xl border border-dashed border-border/70 bg-card/40 p-4 text-left">
                      {body}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="mt-10">
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-primary">
              Everything saved
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight">Links</h2>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            {items.length} total
          </span>
        </div>

        {items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border/70 bg-card/40 px-5 py-14 text-center">
            <FolderOpen className="mx-auto size-7 text-muted-foreground" />
            <p className="mt-3 font-display text-lg font-semibold">Nothing here yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              This vault doesn't have any saved links right now.
            </p>
          </div>
        ) : (
          <div className="space-y-9">
            {grouped.map((group) => (
              <section key={group.key} id={"folder-" + group.key} className="scroll-mt-24">
                <div className="mb-3 flex items-center gap-2">
                  <span className="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary">
                    <FolderOpen className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-lg font-semibold tracking-tight">
                      {group.name}
                    </h3>
                    {group.path.length > 1 && (
                      <p className="truncate font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                        {group.path.slice(0, -1).join(" / ")}
                      </p>
                    )}
                  </div>
                  <span className="ml-auto rounded-full border border-border/60 bg-background/50 px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                    {group.items.length}
                  </span>
                </div>
                <ul className="grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
                  {group.items.map((item, index) => (
                    <SharedItemCard key={item.url ?? group.key + "-" + index} item={item} />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </section>

      <p className="mt-10 flex items-center justify-center gap-1.5 text-center font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
        <Share2 className="size-3" /> Shared with LinkVault
      </p>
    </>
  );
}
