# LinkVault — Design System “LUMEN”

LUMEN is the visual language of LinkVault: **obsidian glass, electric violet, and mint aurora**.
It treats motion as a material, not a garnish — light bends, words reveal, panels lift, and the
interface stays quiet enough for the content to lead.

Two modes, one identity:

- **Obsidian** (default) — near-black violet, luminous accents, glass panels floating in aurora light.
- **Porcelain** (light) — warm white paper, ink typography, the same violet → mint gradient at full clarity.

---

## Libraries

All open source, already installed unless noted:

- **Tailwind CSS v4** — tokens via `@theme inline`, utilities via `@utility`
- **Motion 14** (`motion/react`) — entrances, springs, `useScroll`, `useTransform`, `AnimatePresence`
- **Radix UI** primitives wrapped in `src/components/ui/*` (shadcn pattern)
- **lucide-react** — icon set, 1.75 stroke
- **cmdk**, **sonner**, **vaul**, **recharts**, **embla-carousel** — palette, toasts, drawers, charts, carousel
- **clsx + tailwind-merge** via `cn()`

Design rule: compose with these primitives. Do not add a second UI framework for a single screen.

---

## Palette

Base tokens live in `src/styles.css` as `oklch()` for perceptual consistency. The ten preset
palettes add curated hex cores on `html[data-palette]`; neutrals, borders, shadows and semantic
colours are then derived with `color-mix(in oklab, …)` so every surface stays in the same family.

### Obsidian (`.dark`)

| Token        | Value                    | Role                                 |
| ------------ | ------------------------ | ------------------------------------ |
| `background` | `oklch(0.145 0.017 285)` | page canvas                          |
| `foreground` | `oklch(0.962 0.006 282)` | primary text                         |
| `card`       | `oklch(0.202 0.019 285)` | raised glass                         |
| `popover`    | `oklch(0.222 0.021 285)` | overlays, dialogs                    |
| `primary`    | `oklch(0.712 0.205 288)` | electric violet — CTA, active, focus |
| `aurora-1`   | `oklch(0.66 0.25 292)`   | violet glow                          |
| `aurora-2`   | `oklch(0.68 0.19 255)`   | blue                                 |
| `aurora-3`   | `oklch(0.85 0.14 178)`   | mint                                 |
| `aurora-4`   | `oklch(0.74 0.19 335)`   | magenta                              |
| `forest`     | `oklch(0.175 0.025 285)` | deep brand ink panels                |
| `border`     | `oklch(0.318 0.02 285)`  | hairlines                            |

### Porcelain (default `:root`)

| Token              | Value                    | Role                |
| ------------------ | ------------------------ | ------------------- |
| `background`       | `oklch(0.982 0.004 280)` | warm white canvas   |
| `foreground`       | `oklch(0.185 0.018 285)` | ink                 |
| `card`             | `oklch(1 0 0)`           | white surfaces      |
| `primary`          | `oklch(0.545 0.235 288)` | violet, AA on white |
| `muted-foreground` | `oklch(0.515 0.022 285)` | supporting copy     |
| `border`           | `oklch(0.895 0.014 282)` | hairlines           |

Theme is set with `html.dark`. Default for new visitors is **dark**.
`useTheme()` (`src/hooks/use-theme.tsx`) persists `light` / `dark` / `system` under `lv-theme`
and runs a pre-paint init script so there is no flash.

### Preset palettes

Every preset is a complete two-mode palette, not a single accent swap. The light and dark
columns below show `background / primary`; `card`, `muted`, `border`, `ring`, `chart-*`,
`forest` and the shadow recipes are derived from those cores.

| id         | Name        | Mood                   | Light                 | Dark                  |
| ---------- | ----------- | ---------------------- | --------------------- | --------------------- |
| `lumen`    | Lumen       | signature, cool, vivid | `#FAF9FE` / `#6D3BE8` | `#0D0B16` / `#A78BFA` |
| `ember`    | Ember       | warm, editorial, soft  | `#F8F3EB` / `#B84722` | `#17110E` / `#FF8A5B` |
| `tidal`    | Tidal       | cool, nature, minimal  | `#F0F8F7` / `#0E7C7B` | `#071717` / `#4FD1C5` |
| `sakura`   | Sakura      | warm, soft, editorial  | `#FDF4F7` / `#C0416C` | `#190F15` / `#FF8FB1` |
| `citrus`   | Citrus      | vivid, nature, airy    | `#F8F8EC` / `#55701C` | `#111408` / `#C6E36A` |
| `cobalt`   | Cobalt      | cool, vivid, minimal   | `#F3F6FC` / `#2C4FD6` | `#080E1B` / `#7DA2FF` |
| `verdant`  | Verdant     | nature, soft, minimal  | `#F3F7F0` / `#2F7A4D` | `#0A130E` / `#7EE2A8` |
| `graphite` | Graphite    | minimal, luxe, cool    | `#F4F4F3` / `#262626` | `#0E0E0E` / `#E5E5E5` |
| `noir`     | Noir & Gold | luxe, warm, editorial  | `#FAF6EC` / `#8A6A1F` | `#0C0A06` / `#E8C77A` |
| `cielo`    | Cielo       | airy, soft, cool       | `#F2F8FD` / `#2E6FAE` | `#09141D` / `#8ECDF5` |

Ember is the default. Every preset, including Lumen, writes `html[data-palette="<id>"]`;
the dark block is scoped with `html.dark[data-palette="<id>"]`.

---

## Typography

Loaded from Google Fonts in `src/styles.css`:

- **Display:** Bricolage Grotesque — `font-display`, 300–800, optical size 12–96
- **Sans:** Geist — `font-sans`, 300–700
- **Mono:** Geist Mono — `font-mono`, 400/500

Rules:

- Display: `tracking-[-0.045em]`, `leading-[0.98–1.1]`, fluid `clamp()` sizes. A trailing violet
  period (`<span className="text-primary">.</span>`) is the recurring signature on page titles.
- Eyebrows: mono, `text-[10px]`, uppercase, `tracking-[0.18em–0.2em]`, primary, with a glowing dot.
- Body: `text-sm leading-7` (13–15px) and `text-muted-foreground`; never pure grey on pure black.
- Numbers: `tabular-nums`, display face for large statistics.

### Type systems

The app is fixed to the **Lumen** pairing: Bricolage Grotesque for display, Geist for body and
Geist Mono for code. Settings no longer exposes a typeface picker. The ten pairings below remain
in `src/lib/design-presets.ts` as an extension point; each sets display, sans and mono
independently, so body copy stays readable even when the display face is expressive.

| id          | Name           | Display             | Sans    | Mono           | Category |
| ----------- | -------------- | ------------------- | ------- | -------------- | -------- |
| `lumen`     | Lumen          | Bricolage Grotesque | Geist   | Geist Mono     | Sans     |
| `editorial` | Editorial      | Instrument Serif    | Geist   | Geist Mono     | Serif    |
| `neo`       | Neo Grotesk    | Space Grotesk       | Geist   | JetBrains Mono | Sans     |
| `fraunces`  | Fraunces       | Fraunces            | Manrope | Geist Mono     | Serif    |
| `syne`      | Syne           | Syne                | Geist   | Space Mono     | Display  |
| `playfair`  | Playfair       | Playfair Display    | Geist   | Geist Mono     | Serif    |
| `outfit`    | Outfit         | Outfit              | Geist   | Geist Mono     | Sans     |
| `archivo`   | Archivo        | Archivo             | Geist   | Roboto Mono    | Sans     |
| `unbounded` | Unbounded      | Unbounded           | Geist   | Geist Mono     | Display  |
| `mono`      | Mono Brutalist | Space Mono          | Geist   | Space Mono     | Mono     |

A font preset would write `--lv-font-display`, `--lv-font-sans` and `--lv-font-mono` under
`html[data-font="<id>"]`. `html[data-font]` is pinned to `lumen` and has no storage key; the
Lumen tokens are the base, so no override block is needed.

---

### Marks

Thirty logo directions share one 40×40 stage, so any mark drops into the header, sidebar, auth
screen and welcome page without layout changes. All are vectors, not type, and remain legible at
20–64px. **Hex is the fixed brand mark**; the full set stays in code for future brand work, but
Settings no longer exposes a logo picker.

- **Tile glyphs** — the ten original marks sit on the aurora-gradient tile and use the
  foreground/primary-foreground ink pair, so the glyph stays crisp against every gradient stop.
- **Standalone marks** — nineteen of the new concepts are drawn directly on the page and use
  `currentColor`. They inherit the local text colour, which keeps them visible on the page,
  sidebar, dark auth panel and forest summary without hard-coded fills. `Keyhole` is the
  twentieth: a deliberate tile silhouette with the vault cut out of it.

| id              | Name          | Family    | Construction                             |
| --------------- | ------------- | --------- | ---------------------------------------- |
| `aperture`      | Aperture      | Signature | The original lens: rings and a V         |
| `vault`         | Vault Door    | Vault     | Porthole, bolts and a keyway             |
| `bookmark`      | Bookmark      | Signature | Ribbon with the V tucked inside          |
| `orbit`         | Orbit         | Abstract  | One orbit, two nodes, a central V        |
| `monogram`      | LV            | Letter    | Geometric L and V cut from one stroke    |
| `portal`        | Portal        | Abstract  | A lit arch; the V is the threshold       |
| `stack`         | Stack         | Minimal   | Three V cards, layered like saved items  |
| `compass`       | Compass       | Vault     | A rose with the V as its needle          |
| `spark`         | Spark         | Abstract  | A diamond tile for the lighter side      |
| `chain`         | Chain Link    | Signature | Two links overlapped into a lens         |
| `vglyph`        | V-Glyph       | Letter    | One folded V band, edge to edge          |
| `lowercase`     | lowercase lv  | Letter    | Two quiet lowercase strokes              |
| `bracket`       | Bracket       | Letter    | A V held between open brackets           |
| `keyhole`       | Keyhole       | Object    | Rounded tile with a keyhole aperture     |
| `key`           | Key           | Object    | Ring, shaft and cut bit                  |
| `folder`        | Folder        | Object    | Folder silhouette with a V notch         |
| `archive`       | Archive Box   | Object    | Isometric box, lid and V face            |
| `padlock`       | Padlock       | Object    | Shackle, body and V keyway               |
| `magnet`        | Magnet        | Object    | Horseshoe magnet with open poles         |
| `cards`         | Card Stack    | Minimal   | Two cards; the front carries a V notch   |
| `layers`        | Layers        | Minimal   | Stacked planes with a V cut              |
| `mosaic`        | Mosaic        | Minimal   | A grid with the V held in negative space |
| `constellation` | Constellation | Abstract  | Nodes and links across the dark          |
| `ribbon`        | Ribbon        | Abstract  | A spiral that keeps folding back         |
| `loop`          | Loop          | Abstract  | A tilted infinity loop                   |
| `shield`        | Shield        | Emblem    | A shield with a V-shaped aperture        |
| `hex`           | Hex           | Emblem    | A hexagon with the V cut through it      |
| `roundel`       | Roundel       | Emblem    | A circular stamp with a V aperture       |
| `ticket`        | Ticket        | Emblem    | Notched ticket, perforation and V        |
| `tag`           | Tag           | Emblem    | Luggage tag with an eyelet and V         |

`html[data-logo]` is pinned to `hex`; there is no logo storage key or picker. Tile glyphs use
`foreground` in light mode and `primary-foreground` in dark mode. Standalone marks use
`currentColor` and `mono` switches them to `background`. Graphite light applies its solid
graphite tile and pale ink only to SVGs that contain a tile, so standalone marks keep the page's
`#171717` ink against the light surface.

---

## Palette selection

Settings → Appearance is the only design control. It keeps the selected palette preview and opens
a themed dropdown with the ten presets.

- **Preview** — the trigger shows the active palette's 2×2 swatch block, name and mood.
- **Options** — every row shows that palette's four swatches before its name, so the choice can be
  made by colour rather than by label.
- **Selection** — choosing a row applies it immediately to every page through the root provider.
- **Persistence** — `lv-palette` in `localStorage`; the pre-paint script applies it before React
  hydrates to avoid a flash. **Reset** clears the key and returns to Ember.
- **Fixed brand defaults** — typography and logo mark are no longer selectable. `html[data-font]`
  is always `lumen` and `html[data-logo]` is always `hex`; legacy `lv-font` and `lv-logo` keys
  are removed on load.
- There is no standalone `/design` route.

---

## Shape, glass, light

- Radius scale: 16px base, 22–24px cards, 26–32px dialogs and hero panels, full pills for CTAs.
- Glass recipes: `.glass` (62% card, 20px blur), `.glass-strong` (88%, 28px blur).
- Surfaces: `.panel`, `.panel-hover`, `bg-card/60` + `border-border/70` + `backdrop-blur-sm`.
- Depth: `shadow-card`, `shadow-lift`, `shadow-ember` (violet glow).
- Light sources: `.aurora` (layered radial violet/blue/mint), `.halo`, `.grid-lines`, `.dot-grid`,
  `.noise`, `.paper-grain`, `.mask-fade-x/b`.
- Gradient text: `.text-gradient` (foreground → violet → mint), `.text-gradient-violet`.

---

## Motion language

The signature ease is `EASE = [0.22, 1, 0.36, 1]`; the signature spring is
`{ stiffness: 300, damping: 22 }`.

| Intent        | Recipe                                                                                         |
| ------------- | ---------------------------------------------------------------------------------------------- |
| Page enter    | `opacity 0→1`, `y 12→0`, 0.45s, keyed by pathname                                              |
| Hero entrance | staged `y 24→0` + opacity, 0.6–0.8s, 60–90ms stagger                                           |
| Hover lift    | `y: -4`, spring 300/22; cards also warm their border to `primary/30`                           |
| Tap           | `scale: 0.97` (0.9 for icon buttons)                                                           |
| Scroll reveal | `whileInView`, `once: true`, margin `-80px`                                                    |
| Parallax      | `useScroll` + `useTransform` (hero preview, manifesto words)                                   |
| Presence      | `AnimatePresence` for menu, drawer, dialogs, palette, toasts                                   |
| Ambient       | `.animate-float`, `.animate-glow`, `.animate-drift`, `.animate-marquee`, `.animate-gradient-x` |

Always respect `useReducedMotion()` and the global `prefers-reduced-motion` rule.

Signature moments:

- **Word curtain hero** — each word of the headline rises through an overflow mask.
- **Manifesto** — a paragraph reveals word by word as you scroll, tied to `useScroll`.
- **3D hero preview** — pointer-driven `rotateX/rotateY` springs over a floating app mock.
- **Magnetic CTAs** — buttons drift toward the cursor by a few pixels.
- **Gradient nav pill** — active app navigation animates between items with `layoutId`.

---

## Components

- **Buttons** — gradient violet primary (`from-primary to-aurora-4`), glass outline, full radius.
  Primary hovers glow and lift; icon buttons are circular ghosts.
- **Cards** — `rounded-[22–28px]`, `border-border/70`, `bg-card/60–80`, `backdrop-blur-sm`.
- **Inputs** — `bg-background/60`, hairline, primary focus ring, rounded-xl.
- **Dialogs** — 26px radius, `bg-popover/95`, heavy blur, display-face titles, scroll-safe on short viewports.
- **Nav / shell** — floating glass sidebar (`rounded-[28px]`), gradient active pill, glass sticky top bar,
  rounded mobile drawer, floating bottom nav, gradient FAB.
- **Charts** — Recharts with `--chart-1…5` mapped to violet, mint, gold, blue, magenta; grid and axes muted.

---

## Page map

- `/welcome` — hero, marquee, bento features, manifesto, stats, how-it-works, testimonials, FAQ, CTA, footer.
- `/auth` — split Obsidian brand panel + Porcelain glass sign-in card, Google OAuth, atmosphere on mobile.
- `/` — dashboard hero, KPI row, draggable/customizable widgets.
- `/items`, `/item/$id`, `/favorites`, `/pinned`, `/recent`, `/trash` — library surfaces and item detail.
- `/folders`, `/folders/$id`, `/tags` — organization with gradient icon tiles.
- `/insights` — charts and activity, all theme-aware.
- `/settings`, `/profile` — glass sections, preview-based theme picker, palette dropdown, export cards.
- 404 / error — branded Obsidian backdrop with a single clear action.

---

## Accessibility

- Body text ≥ 4.5:1 in both modes; muted text is tuned per theme, not a fixed grey.
  All 20 palette/mode combinations were audited for text, muted, button, forest and card contrast.
- Tile glyphs hold at least 3.8:1 against every gradient stop; standalone marks inherit the
  surrounding text colour (≥ 4.5:1) and Graphite light switches only tiled SVGs to a solid tile
  with pale ink.
- Focus rings use `--ring`; interactive icons always have `aria-label`.
- Menus and drawers are modal dialogs with Escape-to-close and scroll locking.
- The palette dropdown is a radio menu: it supports arrow keys, typeahead, Enter/Space selection,
  Escape/outside-click close and a visible focus ring.
- Every animation is gated by `useReducedMotion()`; no information is conveyed by motion alone.
- Mobile targets are ≥ 36px; primary actions ≥ 44px.

## Files

- `src/styles.css` — tokens, base, utilities, keyframes, Google Fonts
- `src/design-presets.css` — attribute-scoped palette + type tokens
- `src/lib/design-presets.ts` — palette/type data, defaults, palette storage key
- `src/lib/logo-presets.ts` — thirty mark presets and the fixed Hex default
- `src/hooks/use-theme.tsx` — theme state + pre-paint init
- `src/hooks/use-design.tsx` — palette state, persistence, reset, fixed type/mark attributes
- `src/components/brand/Logo.tsx` — thirty vector marks + wordmark lockup (Hex fixed)
- `src/components/shell/AppShell.tsx` — sidebar, top bar, page header, drawer, bottom nav
- `src/components/ui/*` — shadcn/Radix primitives restyled for LUMEN
- `src/routes/welcome.tsx`, `auth.tsx`, `_authenticated/*` — pages
