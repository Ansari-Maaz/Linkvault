import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig, type PluginOption } from "vite";
import tsConfigPaths from "vite-tsconfig-paths";

export default defineConfig(({ command, mode }) => {
  // Only these VITE_ prefixes reach client bundles (import.meta.env). Vite
  // inlines every matching variable whenever import.meta.env is referenced as a
  // whole, so a broad "VITE_" prefix would publish everything in .env. The
  // dev-login credentials are only exposed under `vite dev`, never in a build.
  const clientEnvPrefix = [
    "VITE_SUPABASE_",
    "VITE_SITE_URL",
    "VITE_DISABLE_AUTH",
    ...(command === "serve" ? ["VITE_DEV_EMAIL", "VITE_DEV_PASSWORD"] : []),
  ];

  const plugins: PluginOption[] = [
    tailwindcss(),
    tsConfigPaths({ projects: ["./tsconfig.json"] }),
    tanstackStart({
      server: { entry: "server" },
      importProtection: {
        behavior: "error",
        client: { files: ["**/server/**"], specifiers: ["server-only"] },
      },
    }),
  ];

  if (command === "build") {
    plugins.push(
      nitro({
        defaultPreset: process.env.VERCEL ? "vercel" : "cloudflare-module",
        compatibilityDate: "2026-11-27",
        cloudflare: {
          wrangler: {
            name: "linkvault",
          },
        },
      }),
    );
  }

  plugins.push(viteReact());

  return {
    envPrefix: clientEnvPrefix,
    css: { transformer: "lightningcss" },
    resolve: {
      alias: { "@": `${process.cwd()}/src` },
      dedupe: [
        "react",
        "react-dom",
        "react/jsx-runtime",
        "react/jsx-dev-runtime",
        "@tanstack/react-query",
        "@tanstack/query-core",
      ],
    },
    optimizeDeps: {
      include: [
        "react",
        "react-dom",
        "react-dom/client",
        "react/jsx-runtime",
        "react/jsx-dev-runtime",
      ],
      ignoreOutdatedRequests: true,
    },
    plugins,
    server: { host: true, port: 8080, allowedHosts: true },
  };
});
