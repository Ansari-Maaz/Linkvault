<p align="center">
  <img src="public/og.png" alt="LinkVault — a home for every link, file, and note" width="100%" />
</p>

<h1 align="center">LinkVault</h1>

<p align="center">
  A private, themeable vault for the links, files, and notes you want to keep.
</p>

<p align="center">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" />
  <img alt="Vite 8" src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" />
  <img alt="TanStack Start" src="https://img.shields.io/badge/TanStack-Start-FF4154" />
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-Postgres%20%2B%20Auth-3FCF8E?logo=supabase&logoColor=white" />
  <img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white" />
</p>

## Overview

LinkVault is a full-stack personal library for the internet. Save a link, article, video, repository, document, image, or file, then keep it organized with folders, tags, favorites, and pinned items. The interface is responsive, keyboard-friendly, and available in ten color palettes with light and dark modes.

It is built as a TanStack Start application with Supabase handling authentication, Postgres, storage, and row-level security. Public share pages are read-only and do not require an account.

## Features

- **One vault for everything** — links, articles, videos, repositories, PDFs, images, documents, notes, and uploaded files up to 20 MB.
- **Organize without friction** — nested folders, tags, favorites, pinned items, recently viewed, trash with restore, and drag-and-drop custom ordering.
- **Find anything fast** — search across titles, descriptions, URLs, and note content, with filters, multiple sort modes, and a command palette.
- **Share what matters** — create public, read-only folder links, including nested folders and their contents. Share a complete profile with every folder and link in one place.
- **Useful at a glance** — an insights dashboard shows how the vault is growing and what it contains.
- **Bring your library with you** — import browser bookmarks or a LinkVault JSON/CSV export, with folders, tags, and dates preserved.
- **Save from anywhere** — a Manifest V3 browser extension for one-click saving, right-click actions, and a keyboard shortcut.
- **Make it yours** — ten curated palettes, light and dark mode, and a responsive layout that works on desktop and mobile.
- **Private by default** — Supabase Auth and row-level security keep each vault isolated. Share links are tokenized and can be revoked.

## Tech stack

| Layer               | Tools                                                                         |
| ------------------- | ----------------------------------------------------------------------------- |
| Frontend            | React 19, TypeScript, Vite 8, TanStack Start, TanStack Router, TanStack Query |
| UI                  | Tailwind CSS 4, Radix UI, shadcn/ui, Motion, Lucide, Sonner                   |
| Charts              | Recharts                                                                      |
| Backend             | Supabase Auth, Postgres, Storage, Row Level Security, Postgres RPC functions  |
| Data and migrations | SQL migrations in `drizzle/migrations`                                        |
| Quality             | ESLint, Prettier, Vitest                                                      |

## Getting started

### Prerequisites

- Node.js 20.19 or newer (Node 22 LTS is recommended)
- npm
- A Supabase project

### 1. Clone and install

```bash
git clone https://github.com/Ansari-Maaz-aiapp/linkvault.git
cd linkvault
npm install
```

### 2. Configure the environment

Create a `.env` file in the project root:

```dotenv
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key

# Server-side fallbacks used by SSR and server functions
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_PUBLISHABLE_KEY=your-publishable-key

# Optional: canonical site URL used in share metadata and auth links
VITE_SITE_URL=http://localhost:8080
```

| Variable                        | Required   | Purpose                                                           |
| ------------------------------- | ---------- | ----------------------------------------------------------------- |
| `VITE_SUPABASE_URL`             | Yes        | Supabase project URL used by the browser client.                  |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Yes        | Supabase publishable/anon key. Safe to expose in the browser.     |
| `SUPABASE_URL`                  | Production | Server-side Supabase URL used during SSR and in server functions. |
| `SUPABASE_PUBLISHABLE_KEY`      | Production | Server-side publishable key.                                      |
| `VITE_SITE_URL`                 | No         | Canonical URL used when building public share links and metadata. |
| `DATABASE_URL`                  | No         | Postgres connection string used by `drizzle-kit` for migrations.  |

Use the same publishable key for `VITE_SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_PUBLISHABLE_KEY`. A stale server-side key rejects otherwise valid browser sessions.

Never put a service-role key in a `VITE_` variable. `VITE_` variables are included in the browser bundle.

For local UI work without a Supabase session, set `VITE_DISABLE_AUTH=true`. It is ignored in production builds. Leave it `false` (or unset) when testing the real auth flow.

### 3. Set up Supabase

1. Create a project in the [Supabase dashboard](https://supabase.com/dashboard).
2. Open the SQL Editor and run the files in `drizzle/migrations` in numeric order, starting with `0000_migration.sql` and finishing with `0008_security_hardening.sql`.
   For a brand-new empty project, you can instead paste `drizzle/apply-all.sql` once. It combines those migrations in order.
   The migrations create the tables, storage buckets, policies, and public sharing functions used by the app.
3. Enable the **Email** provider under **Authentication → Providers**. Email/password sign-up is enabled by default.
4. Copy the project URL and publishable key into `.env`.

### 4. Configure auth URLs

In **Authentication → URL Configuration**, set the Site URL and allow every origin that will receive an auth callback:

```text
Site URL: http://localhost:8080

Redirect URLs:
http://localhost:8080/auth
http://localhost:8080/reset-password
https://your-domain.com/auth
https://your-domain.com/reset-password
```

The app uses these flows:

- **Email + password sign-up** — sends a confirmation email. The confirmation link returns to `/auth?verified=1`, where the account finishes signing in.
- **Email + password sign-in** — shows a readable error and a resend-confirmation action when the email is not verified yet.
- **Password recovery** — “Forgot password?” sends a link to `/reset-password`, where the user chooses a new password. Existing sessions on other devices are signed out afterward.
- **Password strength** — the sign-up and reset screens show a live **Very weak / Weak / Strong** meter below the password field.
- **Google OAuth** — optional. Enable Google under **Authentication → Providers**, create a Google OAuth 2.0 Web client, and add the Supabase callback URL (`https://<project-ref>.supabase.co/auth/v1/callback`) as an authorized redirect URI. Add the app URLs above to Supabase’s redirect allow list.

Keep **Confirm email** enabled for production. For local testing, you can disable it under the Email provider settings, or use the development bypass described above.

### 5. Brand the auth emails

These settings live in the Supabase dashboard, not in this repository:

1. **Project Settings → General** — set the project name to **LinkVault**.
2. **Authentication → Emails / SMTP** — set the sender name to **LinkVault** and use a sender address on a domain you control. The default Supabase mailer has limited branding and rate limits; configure custom SMTP for production.
3. **Authentication → Email Templates** — update every template (confirmation, recovery, magic link, email change) so the heading, body, footer, and subject use **LinkVault**. Keep the real action URL variables, usually `{{ .ConfirmationURL }}` for confirmation and recovery links.
4. If a link opens a different site than this app, check **Site URL** and **Redirect URLs** again, then check the template for a hard-coded URL. A redirect URL that is not allow-listed falls back to the Site URL.

Use the same **LinkVault** name in the Google OAuth consent screen so users see one consistent brand.

### 6. Set up Google sign-in

The app uses Supabase’s Google provider directly. It does not use an external auth broker, so Supabase needs its own Google client credentials:

1. In [Google Cloud Console](https://console.cloud.google.com/apis/credentials), create an **OAuth client ID** of type **Web application**.
2. Add authorized JavaScript origins:

   ```text
   http://localhost:8080
   https://your-domain.com
   ```

3. Add this authorized redirect URI (replace the project ref only if yours differs):

   ```text
   https://kdwgigcwonjbobzjrxpj.supabase.co/auth/v1/callback
   ```

4. In **Supabase → Authentication → Providers → Google**, enable the provider and paste the **Client ID** and **Client Secret**. Save.
5. Retry Google sign-in from `/auth`.

If Supabase returns `Unsupported provider: missing OAuth secret`, step 4 is incomplete: the provider is enabled, but no Google client secret has been saved. Email and password sign-in continue to work independently.

### 7. Run the app

```bash
npm run dev
```

Open the Local URL printed by Vite (for this project, usually `http://localhost:8080`).

To test on a phone over your local network:

```bash
npm run dev -- --host 0.0.0.0 --port 8080
```

Then open `http://<your-lan-ip>:8080` on the phone.

## Scripts

| Command              | Description                                             |
| -------------------- | ------------------------------------------------------- |
| `npm run dev`        | Start the Vite development server.                      |
| `npm run build`      | Create a production build with the Nitro server output. |
| `npm run preview`    | Preview the production build locally.                   |
| `npm run lint`       | Run ESLint.                                             |
| `npm run format`     | Format the repository with Prettier.                    |
| `npm test`           | Run the Vitest suite once.                              |
| `npm run test:watch` | Run Vitest in watch mode.                               |

## Project structure

```text
src/
  components/            Reusable UI, vault, profile, and sharing components
  hooks/                 Theme, design, and shared UI hooks
  integrations/supabase/ Supabase browser client, server client, and types
  lib/                   Vault queries, sharing, files, PDF export, and server functions
  routes/
    index.tsx             Public landing page
    privacy.tsx           Public privacy policy
    terms.tsx              Public terms of service
    _authenticated/      Dashboard, items, folders, tags, insights, profile, settings, trash
      dashboard.tsx       Authenticated dashboard (/dashboard)
    auth.tsx             Sign-in, sign-up, and password recovery request
    reset-password.tsx   New-password screen for recovery links
    shared.$token.tsx    Public folder share page
    u.$handle.$token.tsx Public profile share page
    welcome.tsx          Landing page
  server.ts              TanStack Start server entry
drizzle/migrations/      SQL schema, policies, and sharing functions
public/ Icons, manifest, and social preview image
extension/ Manifest V3 browser extension (load unpacked)
```

## Sharing

- **Folder links** use `/shared/:token` and expose the selected folder plus any nested folders and their items.
- **Profile links** use `/u/:handle/:token` and show the owner's complete public vault: folders, grouped links, and unsorted items.
- Share pages are read-only, work without an account, and can be revoked from the share dialog.
- Public reads go through scoped Postgres functions or tokenized share records; visitors cannot browse the underlying vault.

## Importing

The importer accepts browser bookmark HTML exported by Chrome, Edge, Firefox, or Safari, plus
LinkVault JSON and CSV exports. It preserves bookmark folders, tags, dates, descriptions, and
favorite/pinned state where the source provides them. Before writing anything, the app previews
what will be added and skips links that already exist in your vault.

Open **Settings → Import** and choose a file, or drag it onto the drop zone. The limit is 10 MB or
5,000 items per import.

## Browser extension

`extension/` contains **LinkVault Quick Save**, a Manifest V3 extension for Chromium browsers. It
saves the current page, a right-clicked link, or the active tab via `Alt` + `Shift` + `L`. The page
opens in LinkVault with its title and URL already filled in; the extension never stores your
session or vault contents.

1. Open `chrome://extensions` and enable **Developer mode**.
2. Choose **Load unpacked** and select the `extension/` folder.
3. Pin the extension and optionally set a local or self-hosted app URL in its settings.

See [`extension/README.md`](extension/README.md) for permissions, development notes, and usage.

## Deployment

The build selects Nitro's Vercel preset automatically on Vercel and uses the Cloudflare Workers preset otherwise.

```bash
npm run build
```

### Cloudflare Workers

The default build creates a Cloudflare Worker in `.output/`. Set `VITE_SITE_URL` to the production URL when building, then deploy the generated Wrangler config.

### Vercel

Import the GitHub repository in Vercel and use `npm run build` as the build command. Vercel sets `VERCEL`, which makes Nitro generate its Vercel output automatically. Configure these environment variables for the Vercel deployment:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `VITE_SITE_URL` — set this to the Vercel production URL

Add the Vercel production URL with `/auth` and `/reset-password` to Supabase's Auth redirect allow list, and add the origin to the Google OAuth client's authorized JavaScript origins.

The development auth bypass is gated behind `import.meta.env.DEV`, so it cannot be enabled in a production bundle.

## Security notes

- `.env` is ignored by Git. Keep it that way.
- Use only the Supabase publishable/anon key in browser code. Service-role keys belong on the server and must never be committed.
- Public share tokens are unguessable; revoke a share if a link is exposed unintentionally.
- If a key was ever committed to this repository, rotate it in Supabase. Removing Git history does not invalidate a key that has already been exposed.

## License

No open-source license has been added yet. Add a license before distributing the project publicly.
