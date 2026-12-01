const localFallbackUrl = "http://localhost:8080";
const productionUrl = "https://linkvaultstudio.vercel.app";
const configuredUrl = import.meta.env.VITE_SITE_URL?.trim().replace(/\/+$/, "");

// Production metadata always uses the canonical LinkVault deployment. Local
// development can still override it with VITE_SITE_URL.
export const SITE_URL = import.meta.env.PROD ? productionUrl : configuredUrl || localFallbackUrl;

export function absoluteUrl(path = "/") {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export const SITE = {
  name: "LinkVault",
  title: "LinkVault — Everything Worth Saving",
  description:
    "A private, ridiculously fast home for every link, note and rabbit hole worth keeping.",
  tagline: "Save the web. Keep the good part.",
  image: SITE_URL + "/og.png",
  imageAlt: "LinkVault — a private home for every link, note and rabbit hole worth keeping.",
} as const;
