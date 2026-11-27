import { describe, expect, it } from "vitest";
import {
  folderAsText,
  isValidShareToken,
  newShareToken,
  parseProfileSnapshot,
  profileShareUrl,
  serializeProfileSnapshot,
  type SharedProfile,
} from "@/lib/share";

describe("folder share links", () => {
  it("creates unguessable 32-character tokens that the shared page accepts", () => {
    const a = newShareToken();
    const b = newShareToken();
    expect(a).toMatch(/^[a-f0-9]{32}$/);
    expect(a).not.toBe(b);
    expect(isValidShareToken(a)).toBe(true);
  });

  it("rejects short or malformed tokens", () => {
    expect(isValidShareToken("abc123")).toBe(false);
    expect(isValidShareToken("../../etc/passwd/aaaaaaaaaaaa")).toBe(false);
  });

  it("lists every link in the folder when shared as text", () => {
    const text = folderAsText("Design", [
      { title: "Figma", url: "https://figma.com" },
      { title: "A note", url: null },
    ]);
    expect(text).toContain("https://figma.com");
    expect(text).toContain("A note");
    expect(text).toContain("2 items");
  });
});

describe("profile share links", () => {
  it("builds a readable public profile link from the owner name", () => {
    const token = "a".repeat(32);
    expect(profileShareUrl(token, { handle: "Maaz Khan", origin: "https://linkvault.test" })).toBe(
      "https://linkvault.test/u/maaz-khan/" + token,
    );
  });

  it("falls back to a safe handle when the name has no slug characters", () => {
    const token = "b".repeat(32);
    expect(profileShareUrl(token, { handle: "✨", origin: "https://linkvault.test" })).toBe(
      "https://linkvault.test/u/vault/" + token,
    );
  });

  it("round-trips a snapshot used when the profile share migration is pending", () => {
    const shared: SharedProfile = {
      profile: {
        name: "Maaz Khan",
        display_name: "Maaz",
        headline: "Designer",
        bio: null,
        location: null,
        website: "https://maaz.test",
        avatar_url: null,
      },
      folders: [
        {
          id: "folder-1",
          name: "Design",
          description: null,
          parent_id: null,
          color: "#111111",
          position: 0,
          item_count: 1,
        },
      ],
      items: [
        {
          title: "Figma",
          url: "https://figma.com",
          description: null,
          domain: "figma.com",
          kind: "link",
          image_url: null,
          favicon_url: null,
          content: null,
          folder_id: "folder-1",
          folder: "Design",
        },
      ],
    };
    expect(parseProfileSnapshot(serializeProfileSnapshot(shared))).toEqual(shared);
    expect(parseProfileSnapshot("not json")).toBeNull();
    expect(parseProfileSnapshot(JSON.stringify({ profile: { name: "No marker" } }))).toBeNull();
  });
});
