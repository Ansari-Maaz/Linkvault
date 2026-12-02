# LinkVault Quick Save

A small Manifest V3 extension for Chrome, Edge, Brave, Arc, and other Chromium browsers. It hands
the page you are reading to LinkVault's existing save composer, with the title and URL already
filled in.

## Install

1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode**.
3. Choose **Load unpacked** and select this `extension/` folder.
4. Pin **LinkVault Quick Save** to the toolbar.

The extension is not published to the Chrome Web Store yet, so loading it unpacked is expected.

## Use it

- **Toolbar button** — preview the current page, then choose **Save to LinkVault**.
- **Right-click a page** — **Save page to LinkVault**.
- **Right-click a link** — **Save link to LinkVault**.
- **Keyboard** — `Alt` + `Shift` + `L` on Windows/Linux, or `Alt` + `Shift` + `L` on macOS.

Each action opens LinkVault in a new tab with the save form ready. Sign in to LinkVault first; the
extension does not store passwords, tokens, or vault contents.

## Point it at your app

By default the extension uses `https://linkvaultstudio.vercel.app`. Open the extension's
**Settings** to use a local or self-hosted deployment, for example `http://localhost:8080`.

For local development:

1. Run `npm run dev` in the repository root.
2. Open the extension settings and set the app URL to your dev server, usually
   `http://localhost:8080`.
3. Keep the extension loaded while you work.

## Permissions

| Permission     | Why it is needed                                                               |
| -------------- | ------------------------------------------------------------------------------ |
| `activeTab`    | Reads the current tab's title, URL, and favicon after you click the extension. |
| `contextMenus` | Adds the right-click save actions.                                             |
| `storage`      | Remembers a custom LinkVault address.                                          |

There are no content scripts and no background network requests. The only network navigation is
the LinkVault tab you explicitly ask for.

## Files

```text
extension/
  manifest.json    Manifest V3 configuration
  background.js    Context menu, shortcut, and tab handoff
  popup.html/css/js Toolbar preview and save action
  options.html/css/js App URL setting
  icons/           16, 32, 48, and 128 px icons
```
