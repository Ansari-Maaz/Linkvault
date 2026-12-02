const titleEl = document.getElementById("title");
const urlEl = document.getElementById("url");
const faviconEl = document.getElementById("favicon");
const saveEl = document.getElementById("save");
const statusEl = document.getElementById("status");
const settingsEl = document.getElementById("settings");
const optionsEl = document.getElementById("options");
const importEl = document.getElementById("import");
const hintEl = document.querySelector(".hint");

let current = { url: "", title: "" };

function send(message) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(message, (response) => {
      if (chrome.runtime.lastError) {
        resolve({ ok: false, error: chrome.runtime.lastError.message });
      } else {
        resolve(response || { ok: false, error: "The extension did not respond." });
      }
    });
  });
}

function showStatus(message, error = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle("is-error", error);
}

function savable(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

async function init() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) {
    titleEl.textContent = "No page found";
    saveEl.disabled = true;
    return;
  }

  current = { url: tab.url || "", title: tab.title || "" };
  titleEl.textContent = current.title || "Untitled page";
  urlEl.textContent = current.url ? new URL(current.url).hostname : "";
  document.title = current.title ? `Save ${current.title} — LinkVault` : "Save to LinkVault";

  if (tab.favIconUrl) {
    faviconEl.src = tab.favIconUrl;
    faviconEl.addEventListener("error", () => faviconEl.classList.add("is-hidden"), { once: true });
  } else {
    faviconEl.classList.add("is-hidden");
  }

  if (!savable(current.url)) {
    saveEl.disabled = true;
    saveEl.querySelector("span").textContent = "Can’t save this page";
    hintEl.textContent = "Browser settings pages and local browser tabs can’t be saved.";
    showStatus("Open a normal website first.", true);
  }
}

saveEl.addEventListener("click", async () => {
  if (!savable(current.url)) return;
  saveEl.disabled = true;
  saveEl.querySelector("span").textContent = "Opening LinkVault…";
  showStatus("");
  const result = await send({ type: "save-page", url: current.url, title: current.title });
  if (!result.ok) {
    saveEl.disabled = false;
    saveEl.querySelector("span").textContent = "Save to LinkVault";
    showStatus(result.error || "Couldn’t open LinkVault.", true);
  }
});

settingsEl.addEventListener("click", () => chrome.runtime.openOptionsPage());
optionsEl.addEventListener("click", () => chrome.runtime.openOptionsPage());
importEl.addEventListener("click", async () => {
  const result = await send({ type: "open-settings" });
  if (!result.ok) showStatus(result.error || "Couldn’t open LinkVault.", true);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !saveEl.disabled) {
    event.preventDefault();
    saveEl.click();
  }
});

init().catch((error) => {
  titleEl.textContent = "Couldn’t read this tab";
  showStatus(error.message, true);
  saveEl.disabled = true;
});
