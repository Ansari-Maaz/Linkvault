const DEFAULT_APP_URL = "https://linkvaultstudio.vercel.app";
const input = document.getElementById("base-url");
const saveEl = document.getElementById("save");
const resetEl = document.getElementById("reset");
const openEl = document.getElementById("open");
const importEl = document.getElementById("import");
const statusEl = document.getElementById("status");

function normalizeBase(raw) {
  const value = String(raw || DEFAULT_APP_URL).trim();
  const withScheme = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  const url = new URL(withScheme);
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("Use an http:// or https:// address.");
  }
  url.hash = "";
  url.search = "";
  return url.toString().replace(/\/+$/, "");
}

function showStatus(message, error = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle("is-error", error);
}

async function load() {
  const { baseUrl } = await chrome.storage.sync.get("baseUrl");
  input.value = baseUrl || DEFAULT_APP_URL;
}

saveEl.addEventListener("click", async () => {
  saveEl.disabled = true;
  try {
    const base = normalizeBase(input.value);
    await chrome.storage.sync.set({ baseUrl: base });
    input.value = base;
    showStatus("Saved. New saves will use this address.");
  } catch (error) {
    showStatus(error.message, true);
  } finally {
    saveEl.disabled = false;
  }
});

resetEl.addEventListener("click", async () => {
  await chrome.storage.sync.remove("baseUrl");
  input.value = DEFAULT_APP_URL;
  showStatus("Restored the default LinkVault address.");
});

openEl.addEventListener("click", async () => {
  try {
    const base = normalizeBase(input.value);
    await chrome.tabs.create({ url: base });
  } catch (error) {
    showStatus(error.message, true);
  }
});

importEl.addEventListener("click", async () => {
  try {
    const base = normalizeBase(input.value);
    await chrome.tabs.create({ url: `${base}/settings` });
  } catch (error) {
    showStatus(error.message, true);
  }
});

input.addEventListener("keydown", (event) => {
  if (event.key === "Enter") saveEl.click();
});

load().catch((error) => showStatus(error.message, true));
