import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useState } from "react";
import {
  ArrowUpRight,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileUp,
  FolderOpen,
  Loader2,
  LockKeyhole,
  Share2,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { KindIcon } from "@/components/items/ItemVisual";
import { Button } from "@/components/ui/button";
import { getSharedFolder } from "@/lib/share.functions";
import { folderAsText, isValidShareToken, type SharedFolder, type SharedItem } from "@/lib/share";
import { fileExtension, formatBytes, parseVaultFile } from "@/lib/files";
import { safeHttpHref } from "@/lib/url";

export function SharedFolderView({ token }: { token: string }) {
  const fetchShared = useServerFn(getSharedFolder);
  const valid = isValidShareToken(token);
  const { data, isLoading, error } = useQuery({
    queryKey: ["shared-folder", token],
    queryFn: () => fetchShared({ data: { token } }),
    enabled: valid,
    staleTime: 1000 * 30,
    retry: false,
  });
  const folder = data as SharedFolder | null | undefined;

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
        ) : !valid || error || !folder ? (
          <div className="mx-auto max-w-md py-20 text-center">
            <span className="mx-auto grid size-14 place-items-center rounded-2xl border border-border/70 bg-card/70 text-muted-foreground">
              <LockKeyhole className="size-6" />
            </span>
            <h1 className="mt-5 font-display text-2xl font-semibold tracking-tight">
              This folder isn't shared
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
          <SharedFolderContent folder={folder} />
        )}
      </main>
    </div>
  );
}

function SharedFolderContent({ folder }: { folder: SharedFolder }) {
  const [copied, setCopied] = useState(false);
  const count = folder.items.length;

  const copyList = useCallback(async () => {
    const text = folderAsText(
      folder.name,
      folder.items.map((item) => ({
        title: item.title,
        url: item.url ? new URL(item.url, window.location.origin).toString() : null,
      })),
    );
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard can be blocked in embedded browsers */
    }
  }, [folder]);

  return (
    <>
      <section className="glass relative overflow-hidden rounded-[26px] border border-border/70 p-5 shadow-card sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-20 -top-24 size-64 rounded-full bg-primary/15 blur-3xl"
        />
        <div className="relative flex flex-wrap items-start justify-between gap-5">
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-primary">
              <span className="size-1.5 rounded-full bg-primary shadow-[0_0_12px_var(--primary)]" />{" "}
              Shared folder <span className="text-muted-foreground/40">/</span>{" "}
              <span className="text-muted-foreground">read-only</span>
            </p>
            <h1 className="mt-3 text-balance font-display text-[clamp(2rem,6vw,3.6rem)] font-semibold leading-[1.02] tracking-[-0.045em]">
              {folder.name}
              <span className="text-primary">.</span>
            </h1>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              {folder.owner ? `Shared by ${folder.owner}` : "Shared from LinkVault"} · {count}{" "}
              {count === 1 ? "item" : "items"}
              {folder.description ? ` · ${folder.description}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={copyList}>
              {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy list"}
            </Button>
            <Button asChild>
              <Link to="/dashboard">
                <FolderOpen /> My vault
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {count === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-border/70 bg-card/40 px-5 py-14 text-center">
          <FolderOpen className="mx-auto size-7 text-muted-foreground" />
          <p className="mt-3 font-display text-lg font-semibold">Nothing here yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            The owner hasn't added anything to this folder.
          </p>
        </div>
      ) : (
        <ul className="mt-6 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {folder.items.map((item, index) => (
            <SharedItemCard key={`${item.title}-${index}`} item={item} />
          ))}
        </ul>
      )}

      <p className="mt-8 flex items-center justify-center gap-1.5 text-center font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
        <Share2 className="size-3" /> Shared with LinkVault
      </p>
    </>
  );
}

export function SharedItemCard({ item }: { item: SharedItem }) {
  const file = parseVaultFile(item.content);
  // Older share RPCs don't return `content`. The URL still identifies a stored
  // file, so public folder links keep their download cards after deployment.
  const isFile =
    Boolean(file) ||
    item.kind === "file" ||
    Boolean(
      item.url && /\/api\/files\?|\/storage\/v1\/object\/public\/vault-files\//.test(item.url),
    );
  const href = safeHttpHref(item.url);
  const meta = isFile
    ? [file?.size ? formatBytes(file.size) : null, fileExtension(file?.name ?? item.title)]
        .filter(Boolean)
        .join(" · ")
    : item.domain || "Saved link";

  const body = (
    <>
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl border border-border/60 bg-background/70 text-primary">
          {item.image_url && !isFile ? (
            <img
              src={item.image_url}
              alt=""
              loading="lazy"
              referrerPolicy="no-referrer"
              className="size-full object-cover"
            />
          ) : isFile ? (
            <FileUp className="size-4" />
          ) : (
            <KindIcon kind={item.kind} domain={item.domain} className="size-4" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-sm font-semibold leading-5">{item.title}</p>
          <p className="mt-1 truncate font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            {meta}
          </p>
        </div>
        {href ? (
          <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" />
        ) : null}
      </div>
      {item.description && (
        <p className="mt-3 line-clamp-3 text-xs leading-5 text-muted-foreground">
          {item.description}
        </p>
      )}
      <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-3">
        {item.folder && (
          <span className="max-w-full truncate rounded-full border border-border/60 bg-background/50 px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
            {item.folder}
          </span>
        )}
        {isFile && (
          <span className="rounded-full border border-primary/20 bg-primary/5 px-2 py-0.5 font-mono text-[10px] text-primary">
            Download
          </span>
        )}
      </div>
    </>
  );

  return (
    <li className="min-w-0">
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="group flex h-full flex-col rounded-2xl border border-border/70 bg-card/65 p-4 text-left shadow-card backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:border-primary/35 hover:bg-card/90 hover:shadow-ember"
        >
          {body}
        </a>
      ) : (
        <div className="flex h-full flex-col rounded-2xl border border-border/70 bg-card/65 p-4 shadow-card backdrop-blur-sm">
          {body}
        </div>
      )}
    </li>
  );
}

export function SharedFileMeta({ item }: { item: SharedItem }) {
  const file = parseVaultFile(item.content);
  if (!file) return null;
  return (
    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
      <Download className="size-3" /> {formatBytes(file.size)}
    </span>
  );
}

export function SharedLinkIcon() {
  return <ExternalLink className="size-3.5" />;
}
