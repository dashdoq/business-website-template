import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  // `prisma generate` must work without a database (e.g. during a Docker build).
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
