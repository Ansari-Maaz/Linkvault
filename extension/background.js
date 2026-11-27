// Set this to your LinkVault origin (for example https://vault.example.com).
const APP_URL = "http://localhost:8080";

function saveUrl(url, title) {
  if (!url || !/^https?:\/\//i.test(url)) return;
  const target = new URL("/", APP_URL);
  target.searchParams.set("url", url);
  if (title) target.searchParams.set("title", title);
  chrome.tabs.create({ url: target.toString() });
}

chrome.action.onClicked.addListener((tab) => saveUrl(tab.url, tab.title));

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "save-link",
    title: "Save link to LinkVault",
    contexts: ["link"],
  });
  chrome.contextMenus.create({
    id: "save-page",
    title: "Save page to LinkVault",
    contexts: ["page"],
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "save-link") saveUrl(info.linkUrl, undefined);
  else saveUrl(tab?.url, tab?.title);
});
