import { test } from "@playwright/test";
import pg from "pg";
import { DATABASE_URL } from "../../playwright.config";
import { PASSWORD } from "../../prisma/demo-content";
import { checkPage, login, visitor } from "./helpers";
import { ADMIN } from "./setup";

/** Every kind of page: no accessibility violations, no browser errors, no sideways scrolling on a phone. */
const PUBLIC = [
  "/", "/shop", "/shop?q=nothing-like-this", "/shop?category=socks&color=green", "/product/demo-star-mittens", "/product/demo-rib-beanie", "/maker/demo-liis", "/maker/demo-marta", "/makers",
  "/collection/demo-first-frost", "/cart", "/badges", "/contact", "/login", "/register", "/forgot-password", "/privacy", "/terms", "/seller-terms", "/withdrawal", "/cookies", "/legal-notice", "/no-such-page",
];
const BUYER = ["/account", "/account/orders", "/account/orders/{number}", "/account/messages", "/account/messages/{conversation}", "/account/favorites", "/account/privacy", "/sell", "/maker/demo-liis/contact"];
const SELLER = [
  "/dashboard", "/dashboard/products", "/dashboard/products/new", "/dashboard/products/{product}", "/dashboard/products/{product}/preview", "/dashboard/orders", "/dashboard/orders/{order}", "/dashboard/messages", "/dashboard/messages/{conversation}",
  "/dashboard/earnings", "/dashboard/statistics", "/dashboard/reviews", "/dashboard/shop", "/dashboard/shipping", "/dashboard/shipping/new", "/dashboard/account", "/dashboard/badges",
];
const ADMINISTRATION = [
  "/admin", "/admin/registrations", "/admin/launch", "/admin/users", "/admin/makers", "/admin/verification", "/admin/badges", "/admin/products", "/admin/orders", "/admin/orders/{order}", "/admin/disputes", "/admin/reports",
  "/admin/commission", "/admin/newsletter", "/admin/homepage", "/admin/collections", "/admin/categories", "/admin/statistics", "/admin/tax-report", "/admin/audit",
];

const ids: Record<string, string> = {};

test.beforeAll(async () => {
  const client = new pg.Client({ connectionString: DATABASE_URL });
  await client.connect();
  const { rows } = await client.query(`
    SELECT o."number", so."id" AS "order", (SELECT "id" FROM "Conversation" WHERE "sellerId" = s."id" LIMIT 1) AS conversation, (SELECT "id" FROM "Product" WHERE "slug" = 'demo-star-mittens') AS product
    FROM "SellerOrder" so JOIN "Order" o ON o."id" = so."orderId" JOIN "SellerProfile" s ON s."id" = so."sellerId" WHERE s."slug" = 'demo-liis' AND so."status" = 'NEW' LIMIT 1`);
  Object.assign(ids, rows[0]);
  await client.end();
});

const groups: [name: string, paths: string[], who?: { email: string; password: string }][] = [
  ["public pages, part 1", PUBLIC.slice(0, 11)],
  ["public pages, part 2", PUBLIC.slice(11)],
  ["buyer pages", BUYER, { email: "buyer@demo.woolup.test", password: PASSWORD }],
  ["seller pages", SELLER, { email: "liis@demo.woolup.test", password: PASSWORD }],
  ["admin pages", ADMINISTRATION, ADMIN],
];
for (const [name, paths, who] of groups) {
  test(name, async ({ browser }) => {
    test.setTimeout(120_000);
    const page = await visitor(browser);
    if (who) await login(page, who);
    for (const path of paths) await checkPage(page, path.replace(/\{(\w+)\}/g, (_, name: string) => ids[name]!));
  });
}
