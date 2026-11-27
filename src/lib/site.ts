const fallbackUrl = "http://localhost:8080";
const configuredUrl = import.meta.env.VITE_SITE_URL?.trim().replace(/\/+$/, "");

export const SITE_URL = configuredUrl || fallbackUrl;

export const SITE = {
  name: "LinkVault",
  title: "LinkVault — Your internet, beautifully filed",
  description:
    "A private, ridiculously fast home for every link, note and rabbit hole worth keeping.",
  tagline: "Save the web. Keep the good part.",
  image: SITE_URL + "/og.png",
  imageAlt: "LinkVault — a private home for every link, note and rabbit hole worth keeping.",
} as const;
