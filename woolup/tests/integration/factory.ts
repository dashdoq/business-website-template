import { randomUUID } from "node:crypto";
import { vi } from "vitest";
import type { CurrentUser } from "@/server/auth";
import { db } from "@/server/db";

const id = () => randomUUID().slice(0, 8);

/** Every email the code under test sends, instead of a mail server. */
export const outbox: { to: string; subject: string; text: string; url?: string }[] = [];
export const emailMock = () => ({
  sendEmail: vi.fn(async (to: string, content: { subject: string; paragraphs: string[]; button?: { url: string } }) => {
    outbox.push({ to, subject: content.subject, text: content.paragraphs.join("\n"), url: content.button?.url });
    return true;
  }),
});
export const mailTo = (to: string) => outbox.filter((m) => m.to === to);

export async function makeBuyer(): Promise<CurrentUser> {
  return (await db.user.create({ data: { email: `buyer-${id()}@example.test`, name: "Bea Buyer", emailVerifiedAt: new Date() } })) as unknown as CurrentUser;
}

export async function makeSeller(options: { country?: string; trader?: boolean } = {}) {
  const country = options.country ?? "NL";
  const user = await db.user.create({ data: { email: `maker-${id()}@example.test`, name: "Mia Maker", role: "SELLER", country, emailVerifiedAt: new Date() } });
  const seller = await db.sellerProfile.create({
    data: {
      userId: user.id, slug: `shop-${id()}`, shopName: "Test shop", country, sellerType: options.trader ? "TRADER" : "PRIVATE", stripePayoutsEnabled: true,
      legal: { create: { legalName: "Mia Maker", addressLine1: "Street 1", postalCode: "1000", city: "Town", country, contactEmail: user.email } },
      shippingProfiles: { create: { name: "Parcel", rates: { create: [{ country, firstItemCents: 400, extraItemCents: 100, minDays: 1, maxDays: 3 }, { country: "DE", firstItemCents: 900, extraItemCents: 200, minDays: 3, maxDays: 7 }] } } },
    },
    include: { shippingProfiles: true, user: true },
  });
  return seller;
}
export type TestSeller = Awaited<ReturnType<typeof makeSeller>>;

export async function makeProduct(seller: TestSeller, options: { quantity?: number; priceCents?: number; status?: "PUBLISHED" | "DRAFT" } = {}) {
  const category = await db.category.upsert({ where: { slug: "sweaters" }, create: { slug: "sweaters", name: "Sweaters" }, update: {} });
  return db.product.create({
    data: {
      sellerId: seller.id, slug: `piece-${id()}`, title: "Test sweater", description: "A sweater that exists for the tests only.", status: options.status ?? "PUBLISHED", publishedAt: new Date(),
      priceCents: options.priceCents ?? 10_000, categoryId: category.id, materials: [{ fibre: "wool", percent: 100 }], materialKeys: ["wool"], colors: ["blue"], care: ["hand-wash"],
      shippingProfileId: seller.shippingProfiles[0]!.id, images: { create: { key: "/images/demo/cable-sweater.webp", position: 0, width: 10, height: 10, alt: "" } },
      variants: { create: { size: "M", measurements: "", quantity: options.quantity ?? 1, position: 0 } },
    },
    include: { variants: true },
  });
}
export type TestProduct = Awaited<ReturnType<typeof makeProduct>>;

export async function fillCart(user: CurrentUser, ...lines: [TestProduct, number][]) {
  await db.cart.deleteMany({ where: { userId: user.id } });
  await db.cart.create({ data: { userId: user.id, items: { create: lines.map(([p, quantity]) => ({ variantId: p.variants[0]!.id, quantity })) } } });
}

export const ADDRESS = { name: "Bea Buyer", line1: "Street 2", line2: null, postalCode: "10115", city: "Berlin", country: "DE" as const, terms: "on" as const };

export const stockOf = async (p: TestProduct) => (await db.productVariant.findUniqueOrThrow({ where: { id: p.variants[0]!.id } })).quantity;
export const orderByNumber = (number: string) => db.order.findUniqueOrThrow({ where: { number }, include: { sellerOrders: { include: { items: true } } } });
