import "dotenv/config";
import { randomBytes } from "node:crypto";
import sharp from "sharp";
import { EU_COUNTRIES } from "../src/lib/countries";
import { DAY } from "../src/lib/dates";
import { commissionFor } from "../src/lib/money";
import { refreshSellerStanding } from "../src/server/badges";
import { createOrderNumber, hashPassword } from "../src/server/crypto";
import { db } from "../src/server/db";
import { COLLECTIONS, MAKERS, PASSWORD, REVIEW_TEXTS, type DemoMaker } from "./demo-content";

/**
 * Fills a development database with invented makers, products, orders and reviews.
 *   npm run db:demo          replaces earlier demo data
 *   npm run db:demo:clear    removes it again
 *
 * Every record hangs off an account with `isDemo`, so it can always be told apart and removed.
 */
function assertSafe() {
  const host = new URL(process.env.DATABASE_URL ?? "postgresql://unset").hostname;
  const local = ["localhost", "127.0.0.1", "::1", "db"].includes(host);
  if (process.env.NODE_ENV === "production" || !(local || process.env.ALLOW_DEMO_DATA === "true")) {
    throw new Error(`Refusing to add demo data to "${host}". It is meant for local databases. Set ALLOW_DEMO_DATA=true for a shared test environment, and never use it on the real site.`);
  }
}

async function clear() {
  const demo = { isDemo: true };
  const orders = { OR: [{ buyer: demo }, { sellerOrders: { some: { seller: { user: demo } } } }] };
  await db.$transaction([
    db.transaction.deleteMany({ where: { seller: { user: demo } } }),
    db.order.deleteMany({ where: orders }),
    db.collection.deleteMany({ where: { slug: { startsWith: "demo-" } } }),
    db.preRegistration.deleteMany({ where: demo }),
    db.user.deleteMany({ where: demo }),
  ]);
}

const ago = (days: number) => new Date(Date.now() - days * DAY);

async function createMaker(maker: DemoMaker, index: number, passwordHash: string, categories: Map<string, string>) {
  const user = await db.user.create({ data: { email: `${maker.key}@demo.woolup.test`, name: maker.name, passwordHash, role: "SELLER", country: maker.country, emailVerifiedAt: ago(100), isDemo: true, createdAt: ago(100 - index) } });
  const seller = await db.sellerProfile.create({
    data: {
      userId: user.id, slug: `demo-${maker.key}`, shopName: maker.shop, country: maker.country, city: maker.city, tagline: maker.tagline, story: maker.story, experienceYears: maker.years,
      avatarKey: maker.avatar, coverKey: maker.cover, isFounding: !!maker.founding, featuredAt: maker.featured ? ago(index + 1) : null, sellerType: maker.trader ? "TRADER" : "PRIVATE", sellerTypeDeclaredAt: ago(100),
      stripeDetailsSubmitted: true, stripePayoutsEnabled: true, createdAt: ago(100 - index),
      legal: {
        create: {
          legalName: `${maker.name} (example)`, addressLine1: "Example street 1", postalCode: "0000", city: maker.city, country: maker.country, contactEmail: user.email,
          ...(maker.trader ? { contactPhone: "+00 000 000 000", registrationNumber: "EXAMPLE-000", selfCertifiedAt: ago(100) } : {}),
        },
      },
      verifications: maker.verified ? { create: { statement: "Demonstration data.", evidenceKeys: [], status: "APPROVED", decidedAt: ago(90) } } : undefined,
      shippingProfiles: {
        create: { name: "Parcel", rates: { create: EU_COUNTRIES.map((country) => (country === maker.country ? { country, firstItemCents: maker.home, extraItemCents: 100, minDays: 1, maxDays: 3 } : { country, firstItemCents: maker.abroad, extraItemCents: 250, minDays: 3, maxDays: 8 })) } },
      },
    },
    include: { shippingProfiles: true },
  });
  const products = [];
  for (const [i, p] of maker.products.entries()) {
    const age = index * 3 + i * 9 + 2;
    const images = await Promise.all(
      [`/images/demo/${p.image}.webp`, `/images/demo/${p.image}-detail.webp`].map(async (key, position) => {
        const { width = 0, height = 0 } = await sharp(`public${key}`).metadata();
        return { key, position, width, height, alt: position ? `${p.title}, close-up of the stitches` : p.title };
      }),
    );
    const views = 20 + ((index * 37 + i * 53) % 90);
    products.push(
      await db.product.create({
        data: {
          sellerId: seller.id, slug: `demo-${p.image}`, title: p.title, description: p.description, story: p.story, status: "PUBLISHED", priceCents: p.price, categoryId: categories.get(p.category),
          woolType: p.yarn, materials: p.materials.map(([fibre, percent]) => ({ fibre, percent })), materialKeys: p.materials.map(([fibre]) => fibre), colors: p.colors, care: p.care, isUnique: !!p.unique,
          madeToOrder: !!p.toOrder, acceptsCustom: !!p.custom, productionDays: p.days ?? 0, safetyInfo: p.safety, inStock: p.sizes.some(([, , n]) => n > 0), shippingProfileId: seller.shippingProfiles[0]!.id,
          featuredAt: p.featured ? ago(age) : null, publishedAt: ago(age), createdAt: ago(age), viewCount: views,
          images: { create: images },
          variants: { create: p.sizes.map(([size, measurements, quantity], position) => ({ size, measurements, quantity, position })) },
          views: { create: Array.from({ length: 28 }, (_, d) => ({ day: ago(d + 1), count: Math.max(0, Math.round(views / 28 + Math.sin(d * 1.7 + i) * 2)) })) },
        },
        include: { variants: true, images: true },
      }),
    );
  }
  return { maker, user, seller, products };
}
type Made = Awaited<ReturnType<typeof createMaker>>;

/** A finished sale with the same rows the real checkout, payout and review code would write. */
async function createSale({ maker, seller, products }: Made, buyer: { id: string; email: string; name: string }, n: number, total: number) {
  const product = products[n % products.length]!;
  const daysAgo = 3 + Math.round((n * 80) / total);
  const state = n === 0 && maker.sales > 5 ? "NEW" : n === 1 && maker.sales > 5 ? "SHIPPED" : "COMPLETED";
  const country = EU_COUNTRIES[(n * 5 + maker.key.length) % EU_COUNTRIES.length]!;
  const shipping = country === maker.country ? maker.home : maker.abroad;
  const gross = product.priceCents + shipping;
  const commission = commissionFor(gross, 1000);
  const at = ago(daysAgo);
  const done = state === "COMPLETED";
  const order = await db.order.create({
    data: {
      number: createOrderNumber(), buyerId: buyer.id, email: buyer.email, status: "PAID", itemsCents: product.priceCents, shippingCents: shipping, totalCents: gross, provider: "SIMULATED",
      shipName: buyer.name, shipLine1: "Example street 1", shipPostalCode: "0000", shipCity: "Example town", shipCountry: country, reservedUntil: at, paidAt: at, createdAt: at,
      sellerOrders: {
        create: {
          sellerId: seller.id, status: state, itemsCents: product.priceCents, shippingCents: shipping, commissionBps: 1000, commissionCents: commission, sellerType: seller.sellerType, minDeliveryDays: 3 + product.productionDays, maxDeliveryDays: 8 + product.productionDays,
          payoutStatus: done ? "PAID" : "ON_HOLD", payoutCents: done ? gross - commission : null, shippedAt: state === "NEW" ? null : at, completedAt: done ? ago(daysAgo - 2) : null, createdAt: at,
          items: { create: { productId: product.id, variantId: product.variants[0]!.id, title: product.title, size: product.variants[0]!.size, imageKey: product.images[0]!.key, unitCents: product.priceCents, quantity: 1 } },
          events: { create: [{ type: "PAID", createdAt: at }, ...(state === "NEW" ? [] : [{ type: "SHIPPED", createdAt: ago(daysAgo - 1) }]), ...(done ? [{ type: "RECEIVED", createdAt: ago(daysAgo - 2) }] : [])] },
        },
      },
    },
    include: { sellerOrders: { include: { items: true } } },
  });
  const so = order.sellerOrders[0]!;
  const row = { sellerId: seller.id, sellerOrderId: so.id };
  await db.transaction.createMany({
    data: [
      { ...row, type: "SALE", amountCents: gross, createdAt: at },
      { ...row, type: "COMMISSION", amountCents: -commission, createdAt: at },
      ...(done ? [{ ...row, type: "PAYOUT" as const, amountCents: commission - gross, createdAt: ago(daysAgo - 2) }] : []),
    ],
  });
  await db.product.update({ where: { id: product.id }, data: { soldCount: { increment: 1 } } });
  if (done && n % 2 === 0) {
    await db.review.create({
      data: { orderItemId: so.items[0]!.id, productId: product.id, sellerId: seller.id, authorId: buyer.id, authorName: "Example buyer", rating: n % 14 === 4 ? 4 : 5, body: `Example review. ${REVIEW_TEXTS[(n / 2) % REVIEW_TEXTS.length]}`, createdAt: ago(daysAgo - 3) },
    });
  }
}

async function fill() {
  const categories = new Map((await db.category.findMany()).map((c) => [c.slug, c.id]));
  if (!categories.size) throw new Error("Run `npm run db:seed` first.");
  const passwordHash = await hashPassword(PASSWORD);
  const buyer = await db.user.create({ data: { email: "buyer@demo.woolup.test", name: "Example Buyer", passwordHash, country: "BE", emailVerifiedAt: ago(100), isDemo: true } });
  const made: Made[] = [];
  for (const [i, maker] of MAKERS.entries()) {
    const m = await createMaker(maker, i, passwordHash, categories);
    for (let n = 0; n < maker.sales; n++) await createSale(m, buyer, n, maker.sales);
    await refreshSellerStanding(m.seller.id);
    made.push(m);
  }
  const products = made.flatMap((m) => m.products);
  for (const [i, c] of COLLECTIONS.entries()) {
    const items = c.items.map((image) => products.find((p) => p.slug === `demo-${image}`)!);
    await db.collection.create({ data: { slug: c.slug, title: c.title, description: c.description, imageUrl: c.image, active: true, position: i, products: { create: items.map((p, position) => ({ productId: p.id, position })) } } });
  }
  for (const [i, p] of products.entries()) if (i % 3 === 0) {
    await db.favorite.create({ data: { userId: buyer.id, productId: p.id } });
    await db.product.update({ where: { id: p.id }, data: { favoriteCount: 1 } });
  }
  await db.follow.create({ data: { userId: buyer.id, sellerId: made[0]!.seller.id } });
  await db.conversation.create({
    data: {
      buyerId: buyer.id, sellerId: made[0]!.seller.id, productId: made[0]!.products[0]!.id, kind: "CUSTOM_REQUEST", lastMessageAt: ago(1), buyerReadAt: ago(1),
      messages: { create: { senderId: buyer.id, body: "Hello Liis, could you make these in dark green instead of charcoal? My hand circumference is 19 cm.", createdAt: ago(1) } },
    },
  });
  for (const [i, country] of ["DE", "FI", "ES", "HR"].entries()) {
    await db.preRegistration.create({
      data: { email: `maker${i + 1}@demo.woolup.test`, firstName: `Example ${i + 1}`, country, products: ["sweaters", "socks"].slice(0, 1 + (i % 2)), status: i === 3 ? "PENDING" : "CONFIRMED", confirmedAt: i === 3 ? null : ago(i * 4 + 1), privacyAcceptedAt: ago(i * 4 + 2), privacyVersion: "demo", isDemo: true, createdAt: ago(i * 4 + 2), confirmTokenHash: randomBytes(16).toString("hex") },
    });
  }
  console.log(`Demo data ready: ${made.length} makers, ${products.length} products.`);
  console.log(`Log in as buyer@demo.woolup.test or liis@demo.woolup.test with "${PASSWORD}".`);
}

async function main() {
  assertSafe();
  await clear();
  if (process.argv.includes("--clear")) console.log("Demo data removed.");
  else await fill();
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
