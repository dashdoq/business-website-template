import "dotenv/config";
import { DEFAULT_CATEGORIES } from "../src/lib/catalog";
import { db } from "../src/server/db";

/** Data every installation needs. Safe to run again: it never overwrites changes made in the admin area. */
async function main() {
  await db.category.createMany({
    data: DEFAULT_CATEGORIES.map((c, i) => ({ slug: c.slug, name: c.name, position: (i + 1) * 10 })),
    skipDuplicates: true,
  });
  console.log(`Categories ready: ${await db.category.count()}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
