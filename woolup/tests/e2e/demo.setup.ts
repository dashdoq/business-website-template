import { test } from "@playwright/test";
import pg from "pg";
import { DATABASE_URL } from "../../playwright.config";
import { run } from "./setup";

test("load the demonstration shop", async () => {
  const client = new pg.Client({ connectionString: DATABASE_URL });
  await client.connect();
  const live = JSON.stringify({ mode: "live", makerAccess: true });
  await client.query(`INSERT INTO "SiteSetting" ("key", "value", "updatedAt") VALUES ('launch', $1, now()) ON CONFLICT ("key") DO UPDATE SET "value" = $1`, [live]);
  await client.end();
  run(["tsx", "prisma/demo.ts"]);
});
