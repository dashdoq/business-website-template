import { describe, expect, it, vi } from "vitest";
vi.mock("@/server/email", async () => (await import("./factory")).emailMock());

import { expireOrder, markOrderPaid, placeOrder } from "@/server/checkout";
import { db } from "@/server/db";
import { runMaintenance } from "@/server/maintenance";
import { cancelOrder, completeOrder, refund, refundByAdmin, releasePayout, shipOrder } from "@/server/orders";
import { createReview, openDispute, withdraw } from "@/server/trust";
import { ADDRESS, fillCart, mailTo, makeBuyer, makeProduct, makeSeller, orderByNumber, stockOf } from "./factory";

const noTracking = { carrier: null, trackingNumber: null, trackingUrl: null };

async function paidOrder(options: Parameters<typeof makeProduct>[1] = {}) {
  const seller = await makeSeller();
  const product = await makeProduct(seller, options);
  const buyer = await makeBuyer();
  await fillCart(buyer, [product, 1]);
  const { number } = await placeOrder(buyer, ADDRESS, "en");
  const order = await orderByNumber(number);
  await markOrderPaid(order.id);
  return { seller, product, buyer, order, id: order.sellerOrders[0]!.id };
}
const read = (id: string) => db.sellerOrder.findUniqueOrThrow({ where: { id } });
const ledger = async (id: string) => (await db.transaction.findMany({ where: { sellerOrderId: id } })).reduce((sum, t) => sum + t.amountCents, 0);

describe("checkout", () => {
  it("sells the last piece to exactly one of many simultaneous buyers", async () => {
    const product = await makeProduct(await makeSeller(), { quantity: 1 });
    const buyers = await Promise.all(Array.from({ length: 8 }, makeBuyer));
    await Promise.all(buyers.map((b) => fillCart(b, [product, 1])));
    const results = await Promise.allSettled(buyers.map((b) => placeOrder(b, ADDRESS, "en")));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await stockOf(product)).toBe(0);
    expect((await db.product.findUniqueOrThrow({ where: { id: product.id } })).inStock).toBe(false);
  });

  it("splits a cart per maker, with delivery and commission for each", async () => {
    const [a, b] = await Promise.all([makeSeller(), makeSeller({ country: "FR", trader: true })]);
    const [pa, pb] = await Promise.all([makeProduct(a, { quantity: 3 }), makeProduct(b, { priceCents: 5_000 })]);
    const buyer = await makeBuyer();
    await fillCart(buyer, [pa, 2], [pb, 1]);
    const order = await orderByNumber((await placeOrder(buyer, ADDRESS, "en")).number);
    expect(order.totalCents).toBe(20_000 + 900 + 200 + 5_000 + 900);
    const first = order.sellerOrders.find((s) => s.sellerId === a.id)!;
    expect(first).toMatchObject({ itemsCents: 20_000, shippingCents: 1_100, commissionCents: 2_110, sellerType: "PRIVATE" });
    expect(order.sellerOrders.find((s) => s.sellerId === b.id)).toMatchObject({ itemsCents: 5_000, commissionCents: 590, sellerType: "TRADER" });
  });

  it("refuses a country the maker doesn't send to, and leaves the stock alone", async () => {
    const product = await makeProduct(await makeSeller());
    const buyer = await makeBuyer();
    await fillCart(buyer, [product, 1]);
    await expect(placeOrder(buyer, { ...ADDRESS, country: "MT" }, "en")).rejects.toThrow();
    expect(await stockOf(product)).toBe(1);
  });

  it("gives stock back when a payment expires, only once", async () => {
    const product = await makeProduct(await makeSeller());
    const buyer = await makeBuyer();
    await fillCart(buyer, [product, 1]);
    const order = await orderByNumber((await placeOrder(buyer, ADDRESS, "en")).number);
    expect(await stockOf(product)).toBe(0);
    await db.order.update({ where: { id: order.id }, data: { reservedUntil: new Date(Date.now() - 1000) } });
    await runMaintenance();
    await expireOrder(order.id);
    expect(await stockOf(product)).toBe(1);
  });

  it("stops when the total is no longer what the buyer saw", async () => {
    const product = await makeProduct(await makeSeller());
    const buyer = await makeBuyer();
    await fillCart(buyer, [product, 1]);
    await db.product.update({ where: { id: product.id }, data: { priceCents: 12_000 } });
    await expect(placeOrder(buyer, { ...ADDRESS, total: 10_900 }, "en")).rejects.toThrow("price changed");
    expect(await stockOf(product)).toBe(1);
    await placeOrder(buyer, { ...ADDRESS, total: 12_900 }, "en");
  });

  it("handles the same payment notification twice without booking it twice", async () => {
    const { order, id, buyer, seller } = await paidOrder();
    await markOrderPaid(order.id);
    expect(await db.transaction.count({ where: { sellerOrderId: id, type: "SALE" } })).toBe(1);
    expect(mailTo(buyer.email)).toHaveLength(1);
    expect(mailTo(seller.user.email)).toHaveLength(1);
    expect(await db.cartItem.count({ where: { cart: { userId: buyer.id } } })).toBe(0);
  });
});

describe("after the sale", () => {
  it("pays the maker their share once the buyer has the parcel", async () => {
    const { id, buyer, seller } = await paidOrder();
    expect(await read(id)).toMatchObject({ payoutStatus: "ON_HOLD" });
    await expect(completeOrder(id, "RECEIVED")).rejects.toThrow();
    await shipOrder(id, noTracking);
    await completeOrder(id, "RECEIVED");
    expect(await read(id)).toMatchObject({ status: "COMPLETED", payoutStatus: "PAID", payoutCents: 10_900 - 1_090 });
    expect(await ledger(id)).toBe(0);
    expect(mailTo(buyer.email).at(-1)!.subject).toContain("How is your new piece");
    expect(mailTo(seller.user.email).at(-1)!.text).toContain("transferred your share");
  });

  it("never pays out twice", async () => {
    const { id } = await paidOrder();
    await shipOrder(id, noTracking);
    await db.sellerOrder.update({ where: { id }, data: { status: "COMPLETED", payoutStatus: "READY" } });
    const results = await Promise.all(Array.from({ length: 4 }, () => releasePayout(id)));
    expect(results.filter(Boolean)).toHaveLength(1);
    expect(await db.transaction.count({ where: { sellerOrderId: id, type: "PAYOUT" } })).toBe(1);
  });

  it("refunds everything and restocks when the maker cancels", async () => {
    const { id, product } = await paidOrder();
    await cancelOrder(id, "The yarn ran out");
    expect(await read(id)).toMatchObject({ status: "CANCELLED", refundedCents: 10_900, commissionCents: 0 });
    expect(await stockOf(product)).toBe(1);
    expect(await ledger(id)).toBe(0);
  });

  it("takes the maker's part back when an order is refunded after payout", async () => {
    const { id } = await paidOrder();
    await shipOrder(id, noTracking);
    await completeOrder(id, "RECEIVED");
    await refund(id, 5_450, "Half back");
    expect(await read(id)).toMatchObject({ refundedCents: 5_450, commissionCents: 545, payoutCents: 5_450 - 545 });
    expect(await ledger(id)).toBe(0);
  });

  it("never refunds more than was paid, not even with two requests at once", async () => {
    const { id } = await paidOrder();
    const results = await Promise.allSettled([refund(id, 10_900, "a"), refund(id, 10_900, "b")]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((await read(id)).refundedCents).toBe(10_900);
  });

  it("lets a buyer report a problem or confirm arrival, never both", async () => {
    const { id, buyer } = await paidOrder();
    await shipOrder(id, noTracking);
    await Promise.allSettled([completeOrder(id, "RECEIVED"), openDispute(buyer, id, "DAMAGED", "Torn"), openDispute(buyer, id, "DAMAGED", "Torn")]);
    const so = await read(id);
    const disputes = await db.dispute.count({ where: { sellerOrderId: id } });
    expect(disputes).toBeLessThanOrEqual(1);
    if (so.status === "SHIPPED") expect(so.payoutStatus).toBe("ON_HOLD");
  });

  it("cancels, restocks and tells both sides when an administrator refunds everything before it was sent", async () => {
    const { id, product, buyer, seller } = await paidOrder();
    await openDispute(buyer, id, "OTHER", "Ordered twice");
    await refundByAdmin(id, 10_900, "Ordered twice by accident.");
    expect(await read(id)).toMatchObject({ status: "CANCELLED", payoutStatus: "CANCELLED" });
    expect(await stockOf(product)).toBe(1);
    expect(await db.dispute.count({ where: { sellerOrderId: id, status: "OPEN" } })).toBe(0);
    for (const email of [buyer.email, seller.user.email]) expect(mailTo(email).at(-1)!.text).toContain("Ordered twice by accident.");
    await expect(shipOrder(id, noTracking)).rejects.toThrow();
  });

  it("survives many payouts at the same moment", async () => {
    const orders = await Promise.all(Array.from({ length: 14 }, () => paidOrder()));
    await Promise.all(orders.map((o) => shipOrder(o.id, noTracking)));
    await Promise.all(orders.map((o) => completeOrder(o.id, "RECEIVED")));
    for (const o of orders) expect((await read(o.id)).payoutStatus).toBe("PAID");
  });

  it("completes shipped orders by itself, except while there is a problem", async () => {
    const [quiet, disputed] = [await paidOrder(), await paidOrder()];
    for (const o of [quiet, disputed]) {
      await shipOrder(o.id, noTracking);
      await db.sellerOrder.update({ where: { id: o.id }, data: { shippedAt: new Date(Date.now() - 22 * 86_400_000) } });
    }
    await openDispute(disputed.buyer, disputed.id, "NOT_RECEIVED", "Nothing arrived.");
    await runMaintenance();
    expect((await read(quiet.id)).status).toBe("COMPLETED");
    expect(await read(disputed.id)).toMatchObject({ status: "SHIPPED", payoutStatus: "ON_HOLD" });
    await expect(completeOrder(disputed.id, "RECEIVED")).rejects.toThrow();
  });
});

describe("withdrawing", () => {
  const recipient = (buyer: Awaited<ReturnType<typeof makeBuyer>>) => ({ ...buyer, locale: "en" });

  it("lets a buyer withdraw from a trader's sale and confirms it by email", async () => {
    const { id, buyer, order } = await paidOrder();
    await db.sellerOrder.update({ where: { id }, data: { sellerType: "TRADER" } });
    await withdraw(recipient(buyer), id, undefined);
    expect(await db.dispute.findFirstOrThrow({ where: { sellerOrderId: id } })).toMatchObject({ reason: "WITHDRAWAL", status: "OPEN" });
    const proof = mailTo(buyer.email).at(-1)!;
    expect(proof.subject).toContain(order.number);
    expect(proof.text).toContain("Test sweater");
    expect(proof.text).toContain(String(new Date().getFullYear()));
    await expect(withdraw(recipient(buyer), id, undefined)).rejects.toThrow();
  });

  it("doesn't offer it for private sales or to strangers", async () => {
    const { id, buyer } = await paidOrder();
    await expect(withdraw(recipient(buyer), id, undefined)).rejects.toThrow();
    await db.sellerOrder.update({ where: { id }, data: { sellerType: "TRADER" } });
    await expect(withdraw(recipient(await makeBuyer()), id, undefined)).rejects.toThrow();
  });
});

describe("reviews", () => {
  it("accepts one review, only from the buyer and only after the order is complete", async () => {
    const { id, buyer, order, seller } = await paidOrder();
    const item = order.sellerOrders[0]!.items[0]!.id;
    await expect(createReview(buyer, item, 5, "Lovely sweater")).rejects.toThrow();
    await shipOrder(id, noTracking);
    await completeOrder(id, "RECEIVED");
    await expect(createReview(await makeBuyer(), item, 1, "Never bought it")).rejects.toThrow();
    await createReview(buyer, item, 4, "Lovely sweater");
    await expect(createReview(buyer, item, 5, "Again")).rejects.toThrow();
    expect(await db.sellerProfile.findUniqueOrThrow({ where: { id: seller.id } })).toMatchObject({ ratingAverage: 4, ratingCount: 1 });
  });
});
