import { describe, expect, it } from "vitest";
import {
  detectImportFormat,
  parseCsvImport,
  parseImportFile,
  parseJsonImport,
  splitFolderPath,
} from "@/lib/import";

const BOOKMARKS = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Bookmarks</TITLE>
<H1>Bookmarks</H1>
<DL><p>
  <DT><H3 ADD_DATE="1710000000">Bookmarks bar</H3>
  <DL><p>
    <DT><A HREF="https://example.com/a?utm_source=news&utm_medium=email" ADD_DATE="1710000000" TAGS="Design, reading">A useful article</A>
    <DD>A short description
    <DT><H3>Nested</H3>
    <DL><p>
      <DT><A HREF="https://www.example.com/b">B inside a folder</A>
    </DL><p>
    <DT><A HREF="javascript:alert(1)">Bad link</A>
  </DL><p>
</DL><p>`;

describe("bookmark import", () => {
  it("reads links, folders, tags, descriptions, and dates", () => {
    const result = parseImportFile("bookmarks.html", BOOKMARKS);
    expect(result.format).toBe("html");
    expect(result.records).toHaveLength(2);
    const [a, b] = result.records;
    expect(a.title).toBe("A useful article");
    expect(a.url).toBe("https://example.com/a?utm_source=news&utm_medium=email");
    expect(a.normalizedUrl).toBe("example.com/a");
    expect(a.folderPath).toEqual(["Bookmarks bar"]);
    expect(a.tags).toEqual(["design", "reading"]);
    expect(a.description).toBe("A short description");
    expect(a.createdAt).toMatch(/^2024-/);
    expect(b.folderPath).toEqual(["Bookmarks bar", "Nested"]);
  });

  it("throws when the file has no bookmark list", () => {
    expect(() => parseImportFile("empty.html", "<html></html>")).toThrow(/bookmark list/);
  });
});

describe("CSV import", () => {
  it("handles quoted commas and newlines", () => {
    const csv = [
      "title,url,description,tags,folder,favorite",
      '"A, comma title",https://example.com/a,"Line one',
      'Line two","design, reading",Design/Inspiration,yes',
    ].join("\n");
    const result = parseCsvImport(csv);
    expect(result.records[0].title).toBe("A, comma title");
    expect(result.records[0].description).toBe("Line one Line two");
    expect(result.records[0].tags).toEqual(["design", "reading"]);
    expect(result.records[0].folderPath).toEqual(["Design", "Inspiration"]);
    expect(result.records[0].favorite).toBe(true);
  });

  it("rejects a CSV without useful headers", () => {
    expect(() => parseCsvImport("name,value\nfoo,bar")).toThrow(/url or title/);
  });
});

describe("JSON import", () => {
  it("accepts an array or an items wrapper, including notes", () => {
    const json = JSON.stringify({
      items: [
        {
          title: "Saved link",
          url: "example.com/no-scheme",
          tags: ["one", "two"],
          folder: "Research > Papers",
          saved: "2025-01-02T03:04:05Z",
        },
        { title: "A note", content: "Remember this", kind: "note" },
      ],
    });
    const result = parseJsonImport(json);
    expect(result.records).toHaveLength(2);
    expect(result.records[0].url).toBe("https://example.com/no-scheme");
    expect(result.records[0].folderPath).toEqual(["Research", "Papers"]);
    expect(result.records[1].kind).toBe("note");
    expect(result.records[1].content).toBe("Remember this");
  });

  it("reports invalid JSON clearly", () => {
    expect(() => parseJsonImport("{ nope")).toThrow(/valid JSON/);
  });
});

describe("import helpers", () => {
  it("detects formats from extension and content", () => {
    expect(detectImportFormat("bookmarks.html", "")).toBe("html");
    expect(detectImportFormat("backup", '{"items":[]}')).toBe("json");
    expect(detectImportFormat("bookmarks", BOOKMARKS)).toBe("html");
    expect(detectImportFormat("vault", "title,url\nOne,https://example.com")).toBe("csv");
    expect(splitFolderPath("Design / Inspiration")).toEqual(["Design", "Inspiration"]);
  });

  it("skips invalid links and records the count", () => {
    const result = parseImportFile("bookmarks.html", BOOKMARKS);
    expect(result.skipped).toBe(1);
    expect(result.warnings[0]).toMatch(/1 entries were skipped/);
  });
});
