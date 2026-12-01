import { describe, expect, it } from "vitest";
import {
  AUTO_METADATA_FIELDS,
  shouldUseFetchedValue,
  staleAutoFields,
} from "@/lib/metadata-fields";

describe("metadata replacement", () => {
  it("clears page-derived fields that the user has not edited", () => {
    const auto = new Set<string>(["title", "description", "image_url", "favicon_url"]);
    const touched = new Set<string>(["title"]);

    expect(staleAutoFields(auto, touched)).toEqual(["description", "image_url", "favicon_url"]);
  });

  it("does not treat a manually edited field as page-derived", () => {
    const auto = new Set<string>();
    const touched = new Set<string>(["title", "description"]);

    expect(staleAutoFields(auto, touched)).toEqual([]);
  });

  it("accepts a new value when the field is untouched", () => {
    expect(shouldUseFetchedValue("description", "New page", {}, new Set())).toBe(true);
  });

  it("replaces a field the user cleared when the new page has a value", () => {
    expect(
      shouldUseFetchedValue(
        "image_url",
        "https://example.com/new.png",
        { image_url: "" },
        new Set(["image_url"]),
      ),
    ).toBe(true);
  });

  it("preserves a non-empty value the user typed", () => {
    expect(
      shouldUseFetchedValue("title", "Fetched title", { title: "My title" }, new Set(["title"])),
    ).toBe(false);
  });

  it("ignores missing metadata instead of keeping an old value", () => {
    expect(shouldUseFetchedValue("description", null, {}, new Set())).toBe(false);
    expect(shouldUseFetchedValue("description", "", {}, new Set())).toBe(false);
  });

  it("covers every field that can be filled from a page", () => {
    expect(AUTO_METADATA_FIELDS).toEqual([
      "title",
      "description",
      "image_url",
      "favicon_url",
      "site_name",
      "author",
      "kind",
    ]);
  });
});
