import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("serves the public landing page at / and the dashboard at /dashboard", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const landingMatches = router.matchRoutes("/");
    const dashboardMatches = router.matchRoutes("/dashboard");
    const privacyMatches = router.matchRoutes("/privacy");
    const termsMatches = router.matchRoutes("/terms");

    expect(landingMatches.at(-1)?.routeId).toBe("/");
    expect(dashboardMatches.at(-1)?.routeId).toBe("/_authenticated/dashboard");
    expect(dashboardMatches.some((match) => match.routeId === "/_authenticated")).toBe(true);
    expect(privacyMatches.at(-1)?.routeId).toBe("/privacy");
    expect(termsMatches.at(-1)?.routeId).toBe("/terms");
    expect(privacyMatches.some((match) => match.routeId === "/_authenticated")).toBe(false);
    expect(termsMatches.some((match) => match.routeId === "/_authenticated")).toBe(false);
  });

  it("keeps profile and folder share links on their own routes", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const token = "a".repeat(32);

    expect(router.matchRoutes("/u/maaz/" + token)?.at(-1)?.routeId).toBe("/u/$handle/$token");
    expect(router.matchRoutes("/u/maaz/f/design/" + token)?.at(-1)?.routeId).toBe(
      "/u/$handle/f/$slug/$token",
    );
  });
});
