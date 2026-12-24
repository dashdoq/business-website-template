/**
 * What the public can reach before launch. Everything else is closed, so a page added
 * later stays private until someone deliberately lists it here.
 */
const ALWAYS_OPEN = [
  "/privacy", "/terms", "/cookies", "/legal-notice", "/contact",
  "/join", "/newsletter", "/login", "/forgot-password", "/reset-password", "/admin",
  "/api/auth", "/api/health", "/api/cron", "/api/stripe", "/media",
  "/robots.txt", "/sitemap.xml", "/manifest.webmanifest", "/opengraph-image",
];

/** Additionally open once invited makers may prepare their shops. */
const MAKER_ONLY = [
  "/activate", "/dashboard", "/account", "/verify-email", "/badges", "/seller-terms", "/api/uploads", "/api/account",
];

export type Phase = { mode: "prelaunch" | "live"; makerAccess: boolean };

const matches = (path: string, prefixes: string[]) => prefixes.some((p) => path === p || path.startsWith(`${p}/`));

export function isPathOpen(path: string, phase: Phase): boolean {
  if (phase.mode === "live" || path === "/") return true;
  if (matches(path, ALWAYS_OPEN)) return true;
  return phase.makerAccess && matches(path, MAKER_ONLY);
}
