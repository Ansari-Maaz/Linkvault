<p align="center">
  <img src="public/og.png" alt="LinkVault — Everything worth saving, kept in one calm place" width="100%" />
</p>

<h1 align="center">Link<em>Vault</em></h1>

<p align="center">
  <strong>Everything worth saving, kept in one <em>calm</em> place.</strong><br />
  A personal library for links, articles, videos, files, and notes.
</p>

<p align="center">
  <a href="https://linkvaultstudio.vercel.app"><strong>Open the live app ↗</strong></a>
  &nbsp;·&nbsp; Personal knowledge vault &nbsp;·&nbsp; Web app + browser quick save
</p>

<p align="center">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white" />
  <img alt="TypeScript 5" src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" />
  <img alt="TanStack Start" src="https://img.shields.io/badge/TanStack-Start-FF4154" />
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-Auth%20%2B%20Postgres-3FCF8E?logo=supabase&logoColor=white" />
  <img alt="Vercel" src="https://img.shields.io/badge/Hosted%20on-Vercel-000000?logo=vercel&logoColor=white" />
</p>

---

## A look inside

LinkVault pairs a warm, low-distraction workspace with quick capture. The dashboard brings your library into view, while the save composer keeps adding a link or file to a few simple steps.

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/images/dashboard-empty.png" alt="LinkVault dashboard in its empty-vault state" width="100%" />
      <p align="center"><strong>Your library at a glance</strong><br /><sub>Dashboard preview with an empty vault</sub></p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/images/add-to-vault.png" alt="LinkVault Add to vault composer for links and file uploads" width="100%" />
      <p align="center"><strong>Capture without losing context</strong><br /><sub>Add a link, organize it, or upload a file</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/images/dashboard-populated.jpg" alt="LinkVault dashboard populated with saved links, folders, favorites, and activity charts" width="100%" />
      <p align="center"><strong>A vault in motion</strong><br /><sub>Saved links, pinned items, favorites, and activity at a glance</sub></p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/images/palette-visual.png" alt="LinkVault logo shown in violet and Ember color palettes" width="100%" />
      <p align="center"><strong>Make the vault feel like yours</strong><br /><sub>Violet and Ember brand colorways</sub></p>
    </td>
  </tr>
</table>

## From discovery to retrieval

```mermaid
flowchart LR
    A[Find something useful] --> B[Save a link, file, or note]
    B --> C[Add folders, tags, and details]
    C --> D[Search, filter, or browse]
    D --> E[Open it again]
    C --> F[Share a read-only collection]
    C --> G[Export your library]
```

The goal is simple: make saving quick, keep your collection organized in a way that fits you, and make useful things easy to find again.

---

## What is LinkVault?

LinkVault is a personal knowledge vault for the useful things you find online and the things you want to keep for yourself. Save a page, article, video, repository, document, image, PDF, or note; add folders and tags; and find it again when you need it.

Instead of scattering bookmarks across browser folders, chat messages, and notes, LinkVault brings them together in one searchable library. Each account has its own private vault. Sharing is optional: a user can create a read-only link for a folder or their profile, and turn that sharing link off later.

## The experience

LinkVault is designed to feel like a quiet, personal workspace. The interface uses generous spacing, soft layered surfaces, clear typography, and small purposeful animations so that saved material stays at the center of attention.

- **Responsive workspace:** a persistent desktop sidebar and compact mobile navigation keep the library close at hand on different screen sizes.
- **A useful home dashboard:** rearrange, resize, collapse, or hide widgets for overview counts, pinned items and folders, favorites, recent additions, saving activity, content types, folders, popular tags, and activity.
- **Flexible browsing:** switch between grid, list, and compact views; filter by content type, folder, tag, date, or status; and sort by recent, oldest, title, most viewed, or your own order.
- **A personal visual style:** choose light, dark, or system appearance and one of ten curated color palettes. Your palette selection is remembered in the browser.
- **Typography with character:** the Lumen design pairs Bricolage Grotesque display headings with readable Geist interface text and compact Geist Mono labels.
- **Motion with restraint:** page transitions, hover states, and small animated counts give the workspace a responsive feel, while reduced-motion preferences are respected.

## What you can save

LinkVault keeps different kinds of material together while preserving the details that make each item useful.

- **Web pages:** save a URL and LinkVault can retrieve its title, description, site name, author, image, and favicon to help identify it later.
- **Articles, videos, repositories, PDFs, images, and documents:** content types are detected from the saved URL and can be adjusted while editing.
- **Notes:** keep text that does not need a URL alongside the rest of your library.
- **Uploaded files:** store files up to 20 MB and organize them like any other item.
- **Metadata and organization:** add a description, folder, and tags; mark an item as a favorite or pin it for quick access.
- **Duplicate awareness:** LinkVault checks normalized URLs to help prevent saving the same active link twice.

The add-item composer can be opened from the workspace controls or command palette. It supports saving a URL, adding a note, uploading a file, and editing existing items. Pasting a URL into the workspace also opens the save flow.

## Browse and organize

### All Items

The complete library, with search, filters, view modes, and sorting. Search can match titles, URLs, descriptions, and note content. Drag items to create a custom order.

### Folders

Create folders and nested subfolders for projects, topics, or any structure that fits your work. Folders can be pinned, reordered, and shared as read-only collections.

### Tags

Add multiple tags to an item and browse the library by tag. Tag pages show how many items use each label.

### Favorites and Pinned

Keep frequently used items in Favorites, and pin important items or folders so they stay easy to reach.

### Recently Viewed

Return to pages you opened recently. LinkVault records item views and lets you sort the library by popularity.

### Trash

Removed items go to Trash first. They can be restored during the retention period or deleted immediately. Trash items are automatically purged after 15 days.

## Search and quick actions

The command palette brings search and common actions together. Open it with **⌘K** on macOS or **Ctrl+K** on Windows and Linux to:

- Search items across the vault and jump straight to a result.
- Open recent searches.
- Add a link or upload a file.
- Create a folder.
- Navigate to the dashboard, items, favorites, folders, pinned items, tags, trash, profile, or settings.
- Switch the light or dark theme.

## Dashboard and insights

The dashboard is a customizable overview of the vault. Its widgets can be rearranged and tailored to show the information that matters most, including totals, saved items, favorites, pinned items, folders, tags, and recent activity.

The Insights page turns the library into a set of visual summaries. Explore when items were saved, which folders and content types are growing, and patterns in how the vault is organized and used.

## Import, export, and portability

LinkVault is designed to keep your library portable.

- **Import bookmarks:** bring in a browser bookmarks HTML export, a LinkVault JSON export, or a CSV file.
- **Review before importing:** inspect the parsed items and duplicates before anything is written to the vault. Folder creation can be included or skipped.
- **Skip duplicates:** existing URLs and duplicates within the import are identified before the import runs.
- **Import limits:** files can be up to 10 MB.
- **Export your library:** download items as JSON, CSV, Markdown, or PDF.

## Sharing

Sharing is opt-in. A user can make a folder or profile available through a unique link:

- **Folder sharing** creates a read-only page for a folder, its nested folders, and their items.
- **Profile sharing** creates a read-only public snapshot of profile details, folders, and saved items.
- **Revoke access** by turning sharing off; the existing link stops working.
- **No account required for visitors:** anyone with an active link can view its shared page, but cannot edit the owner's vault.

## Profile and account controls

The profile area lets users manage how they appear in LinkVault, including a profile image and personal details. It also provides access to profile sharing, appearance controls, settings, trash, and sign out.

Settings includes:

- Light, dark, and system appearance, plus palette selection.
- Default library view preferences.
- Import and export tools.
- Empty Trash and delete-all-data actions.
- Permanent account deletion with a typed confirmation. This removes the account and its associated LinkVault data; signing in again with the same identity starts a new, empty vault.

## Save from your browser

LinkVault Quick Save is a companion Manifest V3 extension for Chromium-based browsers, including Chrome, Edge, and Brave. It can send the current page or a link into LinkVault's save composer:

- Save the current page from the toolbar popup.
- Save a page or link from the right-click menu.
- Use **Alt+Shift+L** to save the active tab.
- Set the extension to use the hosted app or a local LinkVault address.

The extension hands the page to LinkVault when you request a save. It does not store your LinkVault session or vault contents. See [`extension/README.md`](extension/README.md) for details about the extension.

## Privacy and security

- **Private by default:** each signed-in user can access only their own vault data.
- **Row-level security:** database policies scope user records to the authenticated account.
- **Secure sign-in:** LinkVault supports email and password, email confirmation, password recovery, and Google sign-in.
- **Optional public sharing:** only folders and profiles deliberately shared by their owner are available by link. Share links can be revoked.
- **No browser-extension credential storage:** Quick Save does not keep passwords, access tokens, or vault contents.
- **Account deletion:** users can permanently remove their LinkVault account and associated data from Settings.

## Interface map

| Area | What it is for |
| --- | --- |
| **Dashboard** | A personalized overview with movable widgets and recent vault activity. |
| **All Items** | Search, filter, sort, and browse the full library. |
| **Favorites** | Items marked as favorites. |
| **Pinned** | Items kept at the top of your attention. |
| **Recently Viewed** | Items opened recently. |
| **Folders** | Nested collections for organizing and optionally sharing items. |
| **Tags** | Browse and manage labels across the library. |
| **Insights** | Charts and summaries about saved content and organization. |
| **Trash** | Restore recently deleted items or remove them permanently. |
| **Profile** | Edit personal details and manage profile sharing and account controls. |
| **Settings** | Personalize the workspace, import or export data, and manage deletion. |

## Built with

LinkVault is a full-stack web application built with **React**, **TypeScript**, **Vite**, and **TanStack Start**. The workspace uses **Tailwind CSS**, Radix-based UI components, Motion, Lucide icons, Recharts, and TanStack Query. **Supabase** provides authentication, Postgres, object storage, and row-level security. The production website is hosted on **Vercel**.

---

<p align="center">
  <em>Save what matters. Find it when it matters.</em>
</p>
