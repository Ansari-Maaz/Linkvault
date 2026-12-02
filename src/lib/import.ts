import { detectKind, domainOf, normalizeUrl, parseHttpUrl, type ItemKind } from "./url";

export const IMPORT_MAX_BYTES = 10 * 1024 * 1024;
export const MAX_IMPORT_ITEMS = 5000;
export const IMPORT_ACCEPT = ".html,.htm,.json,.csv,text/html,application/json,text/csv";

export type ImportFormat = "html" | "json" | "csv";

export type ImportRecord = {
  url: string | null;
  normalizedUrl: string | null;
  title: string;
  description: string | null;
  content: string | null;
  kind: ItemKind;
  folderPath: string[];
  tags: string[];
  favorite: boolean;
  pinned: boolean;
  createdAt: string | null;
};

export type ParsedImport = {
  format: ImportFormat;
  records: ImportRecord[];
  skipped: number;
  warnings: string[];
};

type Row = Record<string, unknown>;

const KINDS: ItemKind[] = [
  "link",
  "article",
  "video",
  "repo",
  "pdf",
  "image",
  "doc",
  "note",
  "other",
];

const ALIASES = {
  url: ["url", "href", "link", "address"],
  title: ["title", "name", "label"],
  description: ["description", "summary", "excerpt", "notes"],
  content: ["content", "body", "text", "note"],
  folder: ["folder", "collection", "category", "path"],
  tags: ["tags", "tag", "labels"],
  kind: ["kind", "type"],
  favorite: ["favorite", "favourite", "starred", "is_favorite"],
  pinned: ["pinned", "is_pinned"],
  createdAt: ["saved", "created_at", "created", "date", "added", "added_at"],
} as const;

function text(value: unknown, max = 2000): string {
  return typeof value === "string" || typeof value === "number"
    ? String(value).replace(/\s+/g, " ").trim().slice(0, max)
    : "";
}

function longText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const clean = value.trim();
  return clean ? clean.slice(0, 100_000) : null;
}

function bool(value: unknown): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value === 1;
  return /^(true|yes|1|y)$/i.test(String(value ?? "").trim());
}

function isoDate(value: unknown): string | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number" || /^\d{9,13}$/.test(String(value).trim())) {
    const raw = Number(value);
    if (!Number.isFinite(raw)) return null;
    const ms = raw < 10_000_000_000 ? raw * 1000 : raw;
    const date = new Date(ms);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function splitTags(value: unknown): string[] {
  const list = Array.isArray(value) ? value : String(value ?? "").split(/[,;]/);
  return [
    ...new Set(
      list.map((tag) => text(tag, 60).toLowerCase().replace(/^#/, "").trim()).filter(Boolean),
    ),
  ];
}

/** Split "Design / Inspiration" into nested folder names. */
export function splitFolderPath(value: unknown): string[] {
  return text(value, 500)
    .split(/\s*(?:\/|>|\\|→)\s*/)
    .map((part) => text(part, 120))
    .filter(Boolean)
    .slice(0, 8);
}

function normalizeKind(value: unknown, url: string | null): ItemKind {
  const candidate = text(value, 20).toLowerCase() as ItemKind;
  if (KINDS.includes(candidate) && (url || candidate === "note")) return candidate;
  if (!url) return "note";
  return detectKind(url);
}

function toRecord(input: {
  url?: unknown;
  title?: unknown;
  description?: unknown;
  content?: unknown;
  kind?: unknown;
  folderPath?: unknown;
  tags?: unknown;
  favorite?: unknown;
  pinned?: unknown;
  createdAt?: unknown;
}): ImportRecord | null {
  const rawUrl = text(input.url, 4000);
  const parsed = rawUrl ? parseHttpUrl(rawUrl) : null;
  const url = parsed?.toString() ?? null;
  const content = longText(input.content);
  if (!url && !content) return null;

  const normalizedUrl = url ? normalizeUrl(url) : null;
  if (url && !normalizedUrl) return null;

  const title = text(input.title, 500) || (url ? domainOf(url) : null) || "Untitled note";
  const kind = normalizeKind(input.kind, url);
  const folderPath = Array.isArray(input.folderPath)
    ? input.folderPath
        .map((part) => text(part, 120))
        .filter(Boolean)
        .slice(0, 8)
    : splitFolderPath(input.folderPath);

  return {
    url,
    normalizedUrl,
    title,
    description: text(input.description, 2000) || null,
    content,
    kind,
    folderPath,
    tags: splitTags(input.tags),
    favorite: bool(input.favorite),
    pinned: bool(input.pinned),
    createdAt: isoDate(input.createdAt),
  };
}

function assertRecords(
  records: ImportRecord[],
  skipped: number,
  format: ImportFormat,
): ParsedImport {
  if (!records.length) {
    throw new Error(
      "No importable links or notes were found. Export your bookmarks as HTML, or use a LinkVault JSON/CSV export.",
    );
  }
  const warnings: string[] = [];
  if (skipped)
    warnings.push(`${skipped} entries were skipped because they were invalid or incomplete.`);
  if (records.length === MAX_IMPORT_ITEMS) {
    warnings.push(`Only the first ${MAX_IMPORT_ITEMS.toLocaleString()} items were read.`);
  }
  return { format, records, skipped, warnings };
}

function walkBookmarks(
  dl: Element,
  path: string[],
  out: ImportRecord[],
  state: { skipped: number },
) {
  let pendingFolder: string | null = null;

  for (const node of Array.from(dl.children)) {
    if (node.tagName === "DT") {
      const children = Array.from(node.children);
      const heading = children.find((child) => child.tagName === "H3");
      const anchor = children.find((child) => child.tagName === "A");
      if (heading) pendingFolder = text(heading.textContent ?? "", 120) || null;

      if (anchor) {
        const href = anchor.getAttribute("HREF") ?? "";
        const date = anchor.getAttribute("ADD_DATE");
        const tags = anchor.getAttribute("TAGS");
        const description =
          node.nextElementSibling?.tagName === "DD" ? node.nextElementSibling.textContent : null;
        const record = toRecord({
          url: href,
          title: anchor.textContent,
          description,
          folderPath: path,
          tags,
          createdAt: date,
        });
        if (record) out.push(record);
        else state.skipped++;
      }

      const nested = children.find((child) => child.tagName === "DL");
      if (nested) {
        walkBookmarks(nested, pendingFolder ? [...path, pendingFolder] : path, out, state);
        pendingFolder = null;
      }
    } else if (node.tagName === "DL") {
      walkBookmarks(node, pendingFolder ? [...path, pendingFolder] : path, out, state);
      pendingFolder = null;
    }
    if (out.length >= MAX_IMPORT_ITEMS) return;
  }
}

export function parseBookmarksHtml(html: string): ParsedImport {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const roots = Array.from(doc.querySelectorAll("dl"));
  const out: ImportRecord[] = [];
  const state = { skipped: 0 };
  const root = roots[0];
  if (!root) throw new Error("That HTML file does not contain a bookmark list.");
  walkBookmarks(root, [], out, state);
  return assertRecords(out, state.skipped, "html");
}

/** Small RFC-4180 parser: quoted commas, escaped quotes, and newlines are supported. */
export function parseCsv(textValue: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < textValue.length; i++) {
    const char = textValue[i];
    if (quoted) {
      if (char === '"') {
        if (textValue[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += char;
    } else if (char === '"') quoted = true;
    else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (char !== "\r") field += char;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((cells) => cells.some((cell) => cell.trim()));
}

function pick(row: Row, keys: readonly string[]): unknown {
  for (const key of Object.keys(row)) {
    if (keys.includes(key.trim().toLowerCase())) return row[key];
  }
  return undefined;
}

function fromRow(row: Row): ImportRecord | null {
  return toRecord({
    url: pick(row, ALIASES.url),
    title: pick(row, ALIASES.title),
    description: pick(row, ALIASES.description),
    content: pick(row, ALIASES.content),
    kind: pick(row, ALIASES.kind),
    folderPath: pick(row, ALIASES.folder),
    tags: pick(row, ALIASES.tags),
    favorite: pick(row, ALIASES.favorite),
    pinned: pick(row, ALIASES.pinned),
    createdAt: pick(row, ALIASES.createdAt),
  });
}

export function parseCsvImport(csv: string): ParsedImport {
  const rows = parseCsv(csv);
  if (rows.length < 2) throw new Error("That CSV does not contain any rows to import.");
  const headers = rows[0].map((cell) => cell.trim().toLowerCase());
  if (
    !headers.some((h) => (ALIASES.url as readonly string[]).includes(h)) &&
    !headers.includes("title")
  ) {
    throw new Error("That CSV needs a url or title column.");
  }

  const out: ImportRecord[] = [];
  let skipped = 0;
  for (const cells of rows.slice(1)) {
    if (out.length >= MAX_IMPORT_ITEMS) break;
    const row: Row = {};
    headers.forEach((header, index) => {
      row[header] = cells[index] ?? "";
    });
    const record = fromRow(row);
    if (record) out.push(record);
    else skipped++;
  }
  return assertRecords(out, skipped, "csv");
}

export function parseJsonImport(json: string): ParsedImport {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error("That file is not valid JSON.");
  }

  const candidate = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === "object"
      ? ((parsed as { items?: unknown; bookmarks?: unknown }).items ??
        (parsed as { bookmarks?: unknown }).bookmarks)
      : null;
  if (!Array.isArray(candidate)) {
    throw new Error("That JSON needs to be an array of items, or an object with an items array.");
  }

  const out: ImportRecord[] = [];
  let skipped = 0;
  for (const entry of candidate) {
    if (out.length >= MAX_IMPORT_ITEMS) break;
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      skipped++;
      continue;
    }
    const record = fromRow(entry as Row);
    if (record) out.push(record);
    else skipped++;
  }
  return assertRecords(out, skipped, "json");
}

export function detectImportFormat(filename: string, source: string): ImportFormat {
  const ext = filename.toLowerCase().split(".").pop();
  if (ext === "html" || ext === "htm") return "html";
  if (ext === "json") return "json";
  if (ext === "csv") return "csv";
  const start = source.trimStart().toLowerCase();
  if (start.startsWith("{") || start.startsWith("[")) return "json";
  if (start.includes("<!doctype netscape-bookmark-file") || /<a\s[^>]*href=/i.test(start))
    return "html";
  return "csv";
}

export function parseImportFile(filename: string, source: string): ParsedImport {
  const clean = source.replace(/^\uFEFF/, "");
  const format = detectImportFormat(filename, clean);
  if (format === "html") return parseBookmarksHtml(clean);
  if (format === "json") return parseJsonImport(clean);
  return parseCsvImport(clean);
}
