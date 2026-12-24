import { execFileSync } from "node:child_process";
import pg from "pg";
import "../env";

/** Brings the test database up to date and empties it. */
export default async function setup() {
  const url = process.env.DATABASE_URL!;
  if (!new URL(url).pathname.endsWith("_test")) throw new Error("The test database is emptied before every run, so its name has to end in _test.");
  execFileSync("npx", ["prisma", "migrate", "deploy"], { env: process.env, stdio: "pipe" });
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  const { rows } = await client.query<{ tablename: string }>(`SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`);
  await client.query(`TRUNCATE ${rows.map((r) => `"${r.tablename}"`).join(", ")} CASCADE`);
  await client.end();
}
