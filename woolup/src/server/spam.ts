import { headers } from "next/headers";
import { env } from "@/lib/env";
import { UserError } from "@/lib/errors";
import { sign, signatureMatches } from "./crypto";

const MIN_MS = 2_500;
const MAX_MS = 6 * 60 * 60 * 1000;

/** Issued when a form is rendered. Bots post within milliseconds or replay old pages. */
export function createFormToken(): string {
  const issued = String(Date.now());
  return `${issued}.${sign("form", issued)}`;
}

export type SpamVerdict = "human" | "bot";

/** Pure part of the check: honeypot and timing. */
export function judge(form: FormData, now = Date.now()): SpamVerdict {
  if (form.get("website")) return "bot";
  const [issued = "", signature = ""] = String(form.get("formToken") ?? "").split(".");
  if (!signatureMatches("form", issued, signature)) return "bot";
  const age = now - Number(issued);
  return age >= MIN_MS && age <= MAX_MS ? "human" : "bot";
}

export async function assertHuman(form: FormData): Promise<void> {
  if (judge(form) === "bot") throw new UserError("We couldn't send the form. Reload the page and try again.");
  const { TURNSTILE_SECRET_KEY } = env();
  if (!TURNSTILE_SECRET_KEY) return;

  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: new URLSearchParams({ secret: TURNSTILE_SECRET_KEY, response: String(form.get("cf-turnstile-response") ?? "") }),
    signal: AbortSignal.timeout(5_000),
  }).catch(() => null);
  // If Turnstile itself is down, the honeypot, timing check and rate limit still apply.
  if (!response?.ok) return;
  const result = (await response.json()) as { success: boolean };
  if (!result.success) throw new UserError("We couldn't confirm you're human. Complete the check and try again.");
}

export const requestNonce = async () => (await headers()).get("x-nonce") ?? undefined;
