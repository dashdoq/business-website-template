import { headers } from "next/headers";
import { env } from "@/lib/env";
import { UserError } from "@/lib/errors";
import { sign } from "./crypto";
import { db } from "./db";

/**
 * Fixed-window limiter stored in PostgreSQL, so it holds across server instances
 * without extra infrastructure. The upsert is a single atomic statement.
 */
export async function consume(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  const resetAt = new Date(Date.now() + windowSeconds * 1000);
  const now = new Date();
  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" ("key", "count", "resetAt") VALUES (${key}, 1, ${resetAt})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."resetAt" < ${now} THEN 1 ELSE "RateLimit"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimit"."resetAt" < ${now} THEN ${resetAt} ELSE "RateLimit"."resetAt" END
    RETURNING "count"`;
  return (rows[0]?.count ?? 1) <= limit;
}

/** Keyed hash of the visitor's address: enough to rate limit, never stored in the clear. */
export async function clientKey(): Promise<string> {
  const h = await headers();
  // X-Forwarded-For is attacker-controlled unless a trusted proxy overwrites it.
  const ip = env().TRUST_PROXY ? (h.get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "unknown") : "shared";
  return sign("ip", ip).slice(0, 22);
}

type Rule = { limit: number; seconds: number };

/** Without a trusted proxy every visitor shares one bucket, so it has to be larger. */
export async function limitByClient(action: string, rule: Rule): Promise<void> {
  const limit = env().TRUST_PROXY ? rule.limit : rule.limit * 50;
  if (!(await consume(`${action}:${await clientKey()}`, limit, rule.seconds))) throw tooMany();
}

export async function limitBy(action: string, subject: string, rule: Rule): Promise<void> {
  if (!(await consume(`${action}:${sign("rl", subject).slice(0, 22)}`, rule.limit, rule.seconds))) throw tooMany();
}

const tooMany = () => new UserError("Too many attempts. Wait a few minutes and try again.");
