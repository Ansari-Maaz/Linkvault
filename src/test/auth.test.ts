import { describe, expect, it } from "vitest";

import {
  authErrorMessage,
  authRedirectUrl,
  isValidEmail,
  normalizeEmail,
  passwordProblem,
  passwordStrength,
  safeNextPath,
} from "@/lib/auth";

describe("auth form helpers", () => {
  it("normalizes and validates email addresses", () => {
    expect(normalizeEmail("  Maaz@Example.COM ")).toBe("maaz@example.com");
    expect(isValidEmail("maaz@example.com")).toBe(true);
    expect(isValidEmail("not-an-email")).toBe(false);
    expect(isValidEmail("maaz@example")).toBe(false);
  });

  it("requires a reasonably strong password", () => {
    expect(passwordProblem("short")).toContain("12 characters");
    expect(passwordProblem("allletterslong")).toContain("number");
    expect(passwordProblem("123456789012")).toContain("letter");
    expect(passwordProblem("vaultvault123")).toBeNull();
  });

  it("labels passwords as very weak, weak, or strong", () => {
    expect(passwordStrength("short").label).toBe("Very weak");
    expect(passwordStrength("vaultvault12").label).toBe("Weak");
    expect(passwordStrength("vault1234567!").label).toBe("Strong");
  });

  it("maps common Supabase errors to readable messages", () => {
    expect(authErrorMessage(new Error("Invalid login credentials"))).toBe(
      "Email or password is incorrect.",
    );
    expect(authErrorMessage(new Error("Email not confirmed"))).toContain("Confirm your email");
    expect(authErrorMessage(new Error("User already registered"))).toContain("already exists");
    expect(authErrorMessage(new Error("Failed to fetch"))).toContain("Cannot reach");
    expect(authErrorMessage(new Error("Unsupported provider: missing OAuth secret"))).toContain(
      "not configured",
    );
  });
});

describe("safe post-auth redirects", () => {
  it("allows same-origin vault paths", () => {
    expect(safeNextPath("/favorites")).toBe("/favorites");
    expect(safeNextPath("/items/123?view=grid")).toBe("/items/123?view=grid");
  });

  it("blocks external and auth-loop redirects", () => {
    expect(safeNextPath("https://evil.example")).toBe("/");
    expect(safeNextPath("//evil.example")).toBe("/");
    expect(safeNextPath("\\evil.example")).toBe("/");
    expect(safeNextPath("/auth")).toBe("/");
    expect(safeNextPath("/auth?mode=signup")).toBe("/");
    expect(safeNextPath("/reset-password")).toBe("/");
    expect(safeNextPath("/reset-password/expired")).toBe("/");
  });

  it("keeps the return path and verification flag in auth URLs", () => {
    const url = new URL(authRedirectUrl("/auth", { next: "/favorites", verified: true }));
    expect(url.pathname).toBe("/auth");
    expect(url.searchParams.get("redirect")).toBe("/favorites");
    expect(url.searchParams.get("verified")).toBe("1");
  });

  it("drops unsafe next paths from auth callback URLs", () => {
    const url = new URL(authRedirectUrl("/auth", { next: "https://evil.example" }));
    expect(url.searchParams.has("redirect")).toBe(false);
  });
});
