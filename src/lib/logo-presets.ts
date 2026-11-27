export type LogoFamily =
  "Signature" | "Vault" | "Letter" | "Abstract" | "Minimal" | "Object" | "Emblem";

export type LogoPreset = {
  id: string;
  name: string;
  tagline: string;
  family: LogoFamily;
};

export const LOGOS: LogoPreset[] = [
  {
    id: "aperture",
    name: "Aperture",
    tagline: "The original vault lens",
    family: "Signature",
  },
  {
    id: "vault",
    name: "Vault Door",
    tagline: "A wheel, a keyway, a promise",
    family: "Vault",
  },
  {
    id: "bookmark",
    name: "Bookmark",
    tagline: "The save, made a symbol",
    family: "Signature",
  },
  {
    id: "orbit",
    name: "Orbit",
    tagline: "Everything circles back",
    family: "Abstract",
  },
  {
    id: "monogram",
    name: "LV",
    tagline: "Letters built like a lock",
    family: "Letter",
  },
  {
    id: "portal",
    name: "Portal",
    tagline: "A door left open",
    family: "Abstract",
  },
  {
    id: "stack",
    name: "Stack",
    tagline: "One saved thing after another",
    family: "Minimal",
  },
  {
    id: "compass",
    name: "Compass",
    tagline: "A north for your links",
    family: "Vault",
  },
  {
    id: "spark",
    name: "Spark",
    tagline: "A diamond in the stack",
    family: "Abstract",
  },
  {
    id: "chain",
    name: "Chain Link",
    tagline: "Two links, one V",
    family: "Signature",
  },
  {
    id: "vglyph",
    name: "V-Glyph",
    tagline: "One letter, all the way down",
    family: "Letter",
  },
  {
    id: "lowercase",
    name: "lowercase lv",
    tagline: "Quiet, rounded, close",
    family: "Letter",
  },
  {
    id: "bracket",
    name: "Bracket",
    tagline: "A V held in place",
    family: "Letter",
  },
  {
    id: "keyhole",
    name: "Keyhole",
    tagline: "The shape of a secret",
    family: "Object",
  },
  {
    id: "key",
    name: "Key",
    tagline: "A key for every link",
    family: "Object",
  },
  {
    id: "folder",
    name: "Folder",
    tagline: "A V cut into the archive",
    family: "Object",
  },
  {
    id: "archive",
    name: "Archive Box",
    tagline: "Everything in its place",
    family: "Object",
  },
  {
    id: "padlock",
    name: "Padlock",
    tagline: "Locked, but never lost",
    family: "Object",
  },
  {
    id: "magnet",
    name: "Magnet",
    tagline: "Keep what pulls you in",
    family: "Object",
  },
  {
    id: "cards",
    name: "Card Stack",
    tagline: "Saved, one on top of another",
    family: "Minimal",
  },
  {
    id: "layers",
    name: "Layers",
    tagline: "Depth without clutter",
    family: "Minimal",
  },
  {
    id: "mosaic",
    name: "Mosaic",
    tagline: "A place for everything",
    family: "Minimal",
  },
  {
    id: "constellation",
    name: "Constellation",
    tagline: "Links in the dark",
    family: "Abstract",
  },
  {
    id: "ribbon",
    name: "Ribbon",
    tagline: "A thread that keeps folding back",
    family: "Abstract",
  },
  {
    id: "loop",
    name: "Loop",
    tagline: "No end, no beginning",
    family: "Abstract",
  },
  {
    id: "shield",
    name: "Shield",
    tagline: "A vault around the V",
    family: "Emblem",
  },
  {
    id: "hex",
    name: "Hex",
    tagline: "Precision, six sides",
    family: "Emblem",
  },
  {
    id: "roundel",
    name: "Roundel",
    tagline: "A stamp of ownership",
    family: "Emblem",
  },
  {
    id: "ticket",
    name: "Ticket",
    tagline: "Saved for later",
    family: "Emblem",
  },
  {
    id: "tag",
    name: "Tag",
    tagline: "Name it, keep it",
    family: "Emblem",
  },
];

export const DEFAULT_LOGO = "hex";
export const LOGO_STORAGE_KEY = "lv-logo";

export const getLogo = (id: string) =>
  LOGOS.find((logo) => logo.id === id) ??
  LOGOS.find((logo) => logo.id === DEFAULT_LOGO) ??
  LOGOS[0];
