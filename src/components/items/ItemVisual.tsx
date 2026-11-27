import {
  FileText,
  Github,
  Image as ImageIcon,
  Link2,
  NotebookPen,
  PlayCircle,
  File,
  FileUp,
  Youtube,
  FileType2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { faviconFor } from "@/lib/url";
import type { Item } from "@/lib/vault";

export function KindIcon({
  kind,
  domain,
  className,
}: {
  kind: string;
  domain?: string | null;
  className?: string;
}) {
  const c = cn("size-4", className);
  if (kind === "video")
    return domain?.includes("youtu") ? <Youtube className={c} /> : <PlayCircle className={c} />;
  if (kind === "repo") return <Github className={c} />;
  if (kind === "pdf") return <FileType2 className={c} />;
  if (kind === "image") return <ImageIcon className={c} />;
  if (kind === "note") return <NotebookPen className={c} />;
  if (kind === "file") return <FileUp className={c} />;
  if (kind === "doc") return <FileText className={c} />;
  if (kind === "other") return <File className={c} />;
  return <Link2 className={c} />;
}

export function Favicon({
  item,
  className,
}: {
  item: Pick<Item, "favicon_url" | "domain" | "kind">;
  className?: string;
}) {
  const [failed, setFailed] = useState(0);
  const sources = [item.favicon_url, faviconFor(item.domain)].filter(Boolean) as string[];
  const src = sources[failed];
  if (!src || item.kind === "note")
    return (
      <span
        className={cn(
          "grid size-5 place-items-center rounded bg-muted text-muted-foreground",
          className,
        )}
      >
        <KindIcon kind={item.kind} domain={item.domain} className="size-3" />
      </span>
    );
  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed((f) => f + 1)}
      className={cn("size-5 rounded object-contain", className)}
    />
  );
}

export function PreviewImage({
  item,
  className,
  compact = false,
}: {
  item: Item;
  className?: string;
  /** Smaller logo tile for list rows. */
  compact?: boolean;
}) {
  const [broken, setBroken] = useState(false);
  const [logoFailed, setLogoFailed] = useState(0);
  useEffect(() => {
    setBroken(false);
    setLogoFailed(0);
  }, [item.id, item.image_url, item.favicon_url]);

  if (item.image_url && !broken)
    return (
      <img
        src={item.image_url}
        alt=""
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setBroken(true)}
        className={cn("size-full object-cover", className)}
      />
    );

  if (item.kind === "note")
    return (
      <div
        className={cn(
          "grid size-full place-items-center bg-gradient-to-br from-accent to-muted",
          className,
        )}
      >
        <p className="line-clamp-5 p-4 text-left text-xs leading-relaxed text-muted-foreground">
          {item.content || item.description}
        </p>
      </div>
    );

  const logo = [item.favicon_url, faviconFor(item.domain)].filter(Boolean)[logoFailed];
  return (
    <div
      className={cn(
        "relative grid size-full place-items-center overflow-hidden bg-gradient-to-br from-accent to-muted text-accent-foreground/60",
        className,
      )}
    >
      <span aria-hidden className="pointer-events-none absolute inset-0 dot-grid opacity-20" />
      <span
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/2 size-28 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/10 blur-3xl"
      />
      {logo ? (
        <span
          className={cn(
            "relative grid place-items-center border border-border/60 bg-background/80 shadow-card backdrop-blur-sm",
            compact ? "size-9 rounded-lg p-1.5" : "size-[4.5rem] rounded-[1.15rem] p-3",
          )}
        >
          <img
            src={logo}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setLogoFailed((n) => n + 1)}
            className="size-full object-contain"
          />
        </span>
      ) : (
        <span
          className={cn(
            "relative grid place-items-center border border-border/60 bg-background/70 shadow-card backdrop-blur-sm",
            compact ? "size-9 rounded-lg" : "size-[4.5rem] rounded-[1.15rem]",
          )}
        >
          <KindIcon
            kind={item.kind}
            domain={item.domain}
            className={compact ? "size-4" : "size-7"}
          />
        </span>
      )}
    </div>
  );
}

export function repoParts(url: string | null) {
  try {
    const p = new URL(url ?? "").pathname.split("/").filter(Boolean);
    return { owner: p[0], repo: p[1] };
  } catch {
    return { owner: undefined, repo: undefined };
  }
}
