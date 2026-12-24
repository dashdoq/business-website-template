import { execFileSync } from "node:child_process";
import pg from "pg";
import { DATABASE_URL, SERVER_ENV } from "../../playwright.config";

export const ADMIN = { email: "admin@e2e.test", password: "purl-the-first-row" };
export const run = (args: string[], env: Record<string, string> = {}) => execFileSync("npx", args, { env: { ...process.env, ...SERVER_ENV, NODE_ENV: "test", ...env }, stdio: "pipe" });

/** An empty, migrated database with the standard categories and one administrator. */
export default async function setup() {
  if (!new URL(DATABASE_URL).pathname.endsWith("_e2e")) throw new Error("The database is emptied before every run, so its name has to end in _e2e.");
  run(["prisma", "migrate", "deploy"]);
  const client = new pg.Client({ connectionString: DATABASE_URL });
  await client.connect();
  const { rows } = await client.query<{ tablename: string }>(`SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`);
  await client.query(`TRUNCATE ${rows.map((r) => `"${r.tablename}"`).join(", ")} CASCADE`);
  await client.end();
  run(["tsx", "prisma/seed.ts"]);
  run(["tsx", "scripts/create-admin.ts"], { ADMIN_EMAIL: ADMIN.email, ADMIN_PASSWORD: ADMIN.password });
}
