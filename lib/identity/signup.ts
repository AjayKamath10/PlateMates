import type { ServerConfig } from "@/config/env";

/**
 * App-level sign-up gate (plan 2.5.7). The database enforces the same rule via
 * signup_allowlist + RLS, so a raw API call cannot bypass this.
 * invite_code mode is not implemented until R8, so it only admits the owner for now.
 */
export function isSignupAllowed(
  config: Pick<ServerConfig, "SIGNUP_MODE" | "OWNER_EMAIL">,
  email: string | undefined | null,
): boolean {
  if (!email) return false;
  const isOwner = !!config.OWNER_EMAIL && config.OWNER_EMAIL.toLowerCase() === email.toLowerCase();
  if (isOwner) return true;
  return config.SIGNUP_MODE === "open";
}

/** Only allow same-site relative redirects (prevents open redirects). */
export function safeNext(next: string | null | undefined, fallback = "/map"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return fallback;
  return next;
}
