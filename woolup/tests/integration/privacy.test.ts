import { describe, expect, it, vi } from "vitest";
vi.mock("@/server/email", async () => (await import("./factory")).emailMock());

import { markOrderPaid, placeOrder } from "@/server/checkout";
import { db } from "@/server/db";
import { completeOrder, shipOrder } from "@/server/orders";
import { deleteAccount, exportPersonalData } from "@/server/privacy";
import { updateLegal } from "@/server/sellers";
import { ADDRESS, fillCart, makeBuyer, makeProduct, makeSeller, orderByNumber } from "./factory";

describe("personal data", () => {
  it("exports everything except secrets", async () => {
    const buyer = await makeBuyer();
    await db.user.update({ where: { id: buyer.id }, data: { passwordHash: "scrypt-secret" } });
    const text = JSON.stringify(await exportPersonalData(buyer.id));
    expect(text).toContain(buyer.email);
    expect(text).not.toContain("scrypt-secret");
    expect(text).not.toMatch(/tokenHash/i);
  });

  it("waits for open orders, then removes the person and keeps the bookkeeping", async () => {
    const product = await makeProduct(await makeSeller());
    const buyer = await makeBuyer();
    await fillCart(buyer, [product, 1]);
    const order = await orderByNumber((await placeOrder(buyer, ADDRESS, "en")).number);
    await markOrderPaid(order.id);
    await expect(deleteAccount(buyer.id)).rejects.toThrow("open orders");
    const id = order.sellerOrders[0]!.id;
    await shipOrder(id, { carrier: null, trackingNumber: null, trackingUrl: null });
    await completeOrder(id, "RECEIVED");
    await deleteAccount(buyer.id);
    expect(await db.user.count({ where: { email: buyer.email } })).toBe(0);
    expect(await orderByNumber(order.number)).toMatchObject({ totalCents: 10_900 });
    expect(await db.user.findUniqueOrThrow({ where: { id: buyer.id } })).toMatchObject({ name: "Former member", passwordHash: null });
  });

  it("stores tax numbers encrypted", async () => {
    const seller = await makeSeller();
    await updateLegal(seller.id, { sellerType: "PRIVATE", legalName: "Mia", addressLine1: "S 1", postalCode: "1", city: "T", country: "NL", contactEmail: "mia@example.test", tin: "123456782" } as unknown as Parameters<typeof updateLegal>[1]);
    const row = await db.sellerLegal.findUniqueOrThrow({ where: { sellerId: seller.id } });
    expect(row.tinEnc).toBeTruthy();
    expect(row.tinEnc).not.toContain("123456782");
    expect((await exportPersonalData(seller.userId)).user.seller?.legal).toMatchObject({ taxNumber: "123456782" });
  });
});
