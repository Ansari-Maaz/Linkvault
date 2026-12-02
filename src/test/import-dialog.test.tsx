import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const invalidate = vi.fn();
  const success = vi.fn();
  const findExistingImportUrls = vi.fn(async (_urls: string[]) => new Set<string>());
  const importIntoVault = vi.fn(
    async (records: unknown[], options: { onProgress?: (p: unknown) => void }) => {
      options.onProgress?.({
        phase: "items",
        done: records.length,
        total: records.length,
        folders: 0,
        tags: 0,
      });
      return {
        imported: records.length,
        duplicatesSkipped: 0,
        foldersCreated: 1,
        tagsCreated: 0,
        tagsLinked: 1,
      };
    },
  );
  return { invalidate, success, findExistingImportUrls, importIntoVault };
});

vi.mock("@/lib/vault", () => ({ useInvalidateVault: () => mocks.invalidate }));
vi.mock("sonner", () => ({ toast: { success: mocks.success } }));
vi.mock("@/lib/import-runner", () => ({
  findExistingImportUrls: (urls: string[]) => mocks.findExistingImportUrls(urls),
  importIntoVault: (records: unknown[], options: { onProgress?: (p: unknown) => void }) =>
    mocks.importIntoVault(records, options),
}));

import { ImportDialog } from "@/components/settings/ImportDialog";

if (typeof File.prototype.text !== "function") {
  Object.defineProperty(File.prototype, "text", {
    configurable: true,
    value(this: File) {
      return new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsText(this);
      });
    },
  });
}

const BOOKMARKS = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Bookmarks</TITLE>
<H1>Bookmarks</H1>
<DL><p>
  <DT><H3>Design</H3>
  <DL><p>
    <DT><A HREF="https://example.com/article" ADD_DATE="1700000000" TAGS="reference,reading">Example article</A>
    <DD>A useful piece of writing.
  </DL><p>
</DL><p>`;

function chooseFile(file: File) {
  const input = document.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) throw new Error("File input not found");
  Object.defineProperty(input, "files", { configurable: true, value: [file] });
  fireEvent.change(input);
}

afterEach(() => cleanup());

beforeEach(() => {
  mocks.invalidate.mockClear();
  mocks.success.mockClear();
  mocks.findExistingImportUrls.mockReset();
  mocks.findExistingImportUrls.mockResolvedValue(new Set<string>());
  mocks.importIntoVault.mockClear();
});

describe("ImportDialog", () => {
  it("previews an HTML bookmark file and imports it with folders and tags", async () => {
    render(<ImportDialog open onOpenChange={() => {}} />);
    chooseFile(new File([BOOKMARKS], "bookmarks.html", { type: "text/html" }));

    expect(await screen.findByText("Example article")).toBeInTheDocument();
    expect(screen.getByText(/Design/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Import 1 item/i }));

    await waitFor(() => expect(screen.getByText("Your library is in.")).toBeInTheDocument());
    expect(mocks.importIntoVault).toHaveBeenCalledTimes(1);
    const [records, options] = mocks.importIntoVault.mock.calls[0] as [
      Array<{ url: string; tags: string[] }>,
      { createFolders: boolean },
    ];
    expect(records).toHaveLength(1);
    expect(records[0].url).toBe("https://example.com/article");
    expect(records[0].tags).toEqual(["reference", "reading"]);
    expect(options.createFolders).toBe(true);
    expect(mocks.invalidate).toHaveBeenCalled();
    expect(mocks.success).toHaveBeenCalledWith("Imported 1 item", expect.anything());
  });

  it("marks links that are already in the vault as duplicates", async () => {
    mocks.findExistingImportUrls.mockResolvedValue(new Set(["example.com/article"]));
    render(<ImportDialog open onOpenChange={() => {}} />);
    chooseFile(new File([BOOKMARKS], "bookmarks.html", { type: "text/html" }));

    expect(await screen.findByText("Already saved")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Import 0 items/i })).toBeDisabled();
  });
});
