import { describe, expect, it, vi } from "vitest";
vi.mock("@/server/email", async () => (await import("./factory")).emailMock());

import { readFilters, searchProducts } from "@/server/catalog";
import { markOrderPaid, placeOrder } from "@/server/checkout";
import { db } from "@/server/db";
import { productSchema, publishProduct, removeProduct, saveProduct } from "@/server/products";
import { moderateProduct, suspendSeller } from "@/server/trust";
import { ADDRESS, fillCart, makeBuyer, makeProduct, makeSeller, orderByNumber, stockOf, type TestProduct, type TestSeller } from "./factory";

const form = (seller: TestSeller, extra: Record<string, unknown> = {}) =>
  productSchema.parse({
    title: "Blue sweater", description: "Knitted in the round from soft lambswool.", price: "85,50", materials: JSON.stringify([{ fibre: "wool", percent: 100 }]), colors: ["blue"], care: ["hand-wash"],
    shippingProfileId: seller.shippingProfiles[0]!.id, images: "[]", variants: JSON.stringify([{ size: "M", measurements: "", quantity: 2 }]), ...extra,
  });
const PHOTO = JSON.stringify([{ key: "/images/demo/cable-sweater.webp", alt: "", width: 10, height: 10 }]);
const find = async (q: string) => (await searchProducts(readFilters({ q }), 1, 50)).items.map((p) => p.id);

describe("listing a piece", () => {
  it("saves unfinished work as a draft and refuses to publish it", async () => {
    const seller = await makeSeller();
    const id = await saveProduct(seller.id, null, form(seller, { description: "" }));
    expect(await db.product.findUniqueOrThrow({ where: { id } })).toMatchObject({ status: "DRAFT", priceCents: 8_550 });
    await expect(publishProduct(seller.id, id)).rejects.toThrow("draft");
  });

  it("keeps makers out of each other's shops", async () => {
    const [owner, other] = [await makeSeller(), await makeSeller()];
    const product = await makeProduct(owner);
    await expect(saveProduct(other.id, product.id, form(other))).rejects.toThrow();
    await expect(removeProduct(other.id, product.id)).rejects.toThrow();
    const photo = JSON.stringify([{ key: `public/${owner.id}/${"a".repeat(32)}.webp`, alt: "", width: 1, height: 1 }]);
    await expect(saveProduct(other.id, null, form(other, { images: photo }))).rejects.toThrow();
  });

  it("doesn't put a sold piece back on sale when the maker saves an older page", async () => {
    const seller = await makeSeller();
    const product = await makeProduct(seller, { quantity: 1 });
    const buyer = await makeBuyer();
    await fillCart(buyer, [product, 1]);
    await placeOrder(buyer, ADDRESS, "en");
    const variant = product.variants[0]!;
    await saveProduct(seller.id, product.id, form(seller, { categoryId: product.categoryId, images: PHOTO, variants: JSON.stringify([{ id: variant.id, size: "M", measurements: "", quantity: 1, was: 1 }]) }));
    expect(await stockOf(product)).toBe(0);
  });

  it("doesn't let a piece that is for sale become incomplete, but lets it sell out", async () => {
    const seller = await makeSeller();
    const product = await makeProduct(seller);
    const row = { id: product.variants[0]!.id, size: "M", measurements: "", quantity: 0, was: 1 };
    const complete = { categoryId: product.categoryId, images: PHOTO, variants: JSON.stringify([row]) };
    await expect(saveProduct(seller.id, product.id, form(seller, { ...complete, price: "" }))).rejects.toThrow("price");
    await expect(saveProduct(seller.id, product.id, form(seller, { ...complete, images: "[]" }))).rejects.toThrow("photo");
    expect((await db.product.findUniqueOrThrow({ where: { id: product.id } })).priceCents).toBe(10_000);
    await saveProduct(seller.id, product.id, form(seller, complete));
    expect(await db.product.findUniqueOrThrow({ where: { id: product.id } })).toMatchObject({ status: "PUBLISHED", inStock: false });
  });

  it("keeps the order history when a sold piece is removed", async () => {
    const seller = await makeSeller();
    const product = await makeProduct(seller);
    const buyer = await makeBuyer();
    await fillCart(buyer, [product, 1]);
    const order = await orderByNumber((await placeOrder(buyer, ADDRESS, "en")).number);
    await markOrderPaid(order.id);
    await removeProduct(seller.id, product.id);
    expect((await db.product.findUniqueOrThrow({ where: { id: product.id } })).status).toBe("ARCHIVED");
  });
});

describe("what buyers can find", () => {
  const titled = async (seller: TestSeller, title: string, options = {}): Promise<TestProduct> => {
    const p = await makeProduct(seller, options);
    await db.product.update({ where: { id: p.id }, data: { title } });
    return p;
  };

  it("hides drafts, removed pieces and suspended shops", async () => {
    const seller = await makeSeller();
    const admin = await makeBuyer();
    const [shown, , removed] = [await titled(seller, "Quokka hat"), await titled(seller, "Quokka hat", { status: "DRAFT" }), await titled(seller, "Quokka hat")];
    await moderateProduct(removed.id, true, "Not handmade", admin.id);
    expect(await find("quokka")).toEqual([shown.id]);
    await expect(publishProduct(seller.id, removed.id)).rejects.toThrow("removed");
    await suspendSeller(seller.id, true, "Fraud", admin.id);
    expect(await find("quokka")).toEqual([]);
  });

  it("combines filters and searches words in any order", async () => {
    const dutch = await makeSeller();
    const french = await makeSeller({ country: "FR" });
    const [cheap, dear] = [await titled(dutch, "Zebu blue cardigan", { priceCents: 4_000 }), await titled(french, "Cardigan zebu", { priceCents: 20_000 })];
    const run = async (params: Record<string, string>) => (await searchProducts(readFilters({ q: "cardigan zebu", ...params }), 1, 50)).items.map((p) => p.id).sort();
    expect(await run({})).toEqual([cheap.id, dear.id].sort());
    expect(await run({ max: "50" })).toEqual([cheap.id]);
    expect(await run({ country: "FR", shipsTo: "DE", material: "wool", color: "blue", size: "M" })).toEqual([dear.id]);
    expect(await run({ shipsTo: "MT" })).toEqual([]);
    expect(await run({ category: "socks" })).toEqual([]);
  });
});
