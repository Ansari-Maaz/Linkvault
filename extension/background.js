const DEFAULT_APP_URL = "https://linkvaultstudio.vercel.app";

function normalizeBase(raw) {
  const value = String(raw || DEFAULT_APP_URL).trim() || DEFAULT_APP_URL;
  const withScheme = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  const url = new URL(withScheme);
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("The LinkVault address must start with http:// or https://.");
  }
  url.hash = "";
  url.search = "";
  return url.toString().replace(/\/+$/, "");
}

async function getBaseUrl() {
  const stored = await chrome.storage.sync.get("baseUrl");
  return normalizeBase(stored.baseUrl);
}

function isSavable(raw) {
  try {
    const url = new URL(raw);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function composerUrl(base, pageUrl, title) {
  const target = new URL(base);
  target.searchParams.set("add", "link");
  target.searchParams.set("url", pageUrl);
  if (title) target.searchParams.set("title", title);
  target.searchParams.set("from", "extension");
  return target.toString();
}

async function openComposer(pageUrl, title) {
  if (!isSavable(pageUrl)) {
    throw new Error("This browser page can’t be saved. Try a normal website.");
  }
  const base = await getBaseUrl();
  const tab = await chrome.tabs.create({ url: composerUrl(base, pageUrl, title) });
  return tab.id;
}

async function openSettings() {
  const base = await getBaseUrl();
  await chrome.tabs.create({ url: `${base}/settings` });
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: "linkvault-page",
      title: "Save page to LinkVault",
      contexts: ["page"],
    });
    chrome.contextMenus.create({
      id: "linkvault-link",
      title: "Save link to LinkVault",
      contexts: ["link"],
    });
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  const pageUrl = info.linkUrl || info.pageUrl || tab?.url;
  const title = info.linkUrl ? "" : tab?.title || "";
  if (!pageUrl) return;
  openComposer(pageUrl, title).catch((error) => {
    console.warn("LinkVault:", error.message);
  });
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== "save-page") return;
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (!tab?.url) return;
  try {
    await openComposer(tab.url, tab.title || "");
  } catch (error) {
    console.warn("LinkVault:", error.message);
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "save-page") {
    openComposer(message.url, message.title)
      .then(() => sendResponse({ ok: true }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }
  if (message?.type === "open-settings") {
    openSettings()
      .then(() => sendResponse({ ok: true }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }
  if (message?.type === "base-url") {
    getBaseUrl()
      .then((baseUrl) => sendResponse({ ok: true, baseUrl }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }
  return false;
});
