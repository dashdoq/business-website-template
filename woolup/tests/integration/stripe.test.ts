import type Stripe from "stripe";
import StripeSdk from "stripe";
import { beforeAll, describe, expect, it, vi } from "vitest";
vi.mock("@/server/email", async () => (await import("./factory")).emailMock());
vi.mock("@/server/payments", async (original) => ({
  ...(await original<typeof import("@/server/payments")>()),
  stripe: () => ({ paymentIntents: { retrieve: async (id: string) => ({ id, latest_charge: "ch_1" }) } }),
  transferToSeller: vi.fn(async () => "tr_1"),
  refundPayment: vi.fn(async () => "re_1"),
}));

import { expireOrder, placeOrder } from "@/server/checkout";
import { db } from "@/server/db";
import { completeOrder, shipOrder } from "@/server/orders";
import { refundPayment, transferToSeller } from "@/server/payments";
import { handleStripeEvent, verifyStripeEvent } from "@/server/stripe-webhook";
import { ADDRESS, fillCart, makeBuyer, makeProduct, makeSeller, orderByNumber, stockOf } from "./factory";

let n = 0;
const event = (type: string, object: object) => ({ id: `evt_${Date.now()}_${n++}`, type, data: { object } }) as unknown as Stripe.Event;
const paid = (orderId: string) => event("checkout.session.completed", { payment_status: "paid", payment_intent: `pi_${orderId}`, metadata: { orderId } });

async function open(payouts = true) {
  const seller = await makeSeller();
  await db.sellerProfile.update({ where: { id: seller.id }, data: { stripeAccountId: `acct_${seller.id}`, stripePayoutsEnabled: payouts } });
  const product = await makeProduct(seller);
  const buyer = await makeBuyer();
  await fillCart(buyer, [product, 1]);
  const order = await orderByNumber((await placeOrder(buyer, ADDRESS, "en")).number);
  await db.order.update({ where: { id: order.id }, data: { provider: "STRIPE" } });
  return { seller, product, order, id: order.sellerOrders[0]!.id };
}
const finish = async (id: string) => {
  await shipOrder(id, { carrier: null, trackingNumber: null, trackingUrl: null });
  await completeOrder(id, "RECEIVED");
};

describe("Stripe events", () => {
  beforeAll(() => vi.mocked(transferToSeller).mockClear());

  it("accepts events signed with either webhook secret and nothing else", () => {
    const body = JSON.stringify({ id: "evt_1", object: "event", type: "account.updated", data: { object: {} } });
    const signed = (secret: string) => StripeSdk.webhooks.generateTestHeaderString({ payload: body, secret });
    for (const secret of ["whsec_own", "whsec_makers"]) expect(verifyStripeEvent(body, signed(secret), "whsec_own, whsec_makers")?.id).toBe("evt_1");
    expect(verifyStripeEvent(body, signed("whsec_stranger"), "whsec_own, whsec_makers")).toBeNull();
    expect(verifyStripeEvent(`${body} `, signed("whsec_own"), "whsec_own")).toBeNull();
    expect(verifyStripeEvent(body, "", "whsec_own")).toBeNull();
  });

  it("marks an order as paid and remembers the charge for the transfer", async () => {
    const { order, id } = await open();
    const e = paid(order.id);
    await handleStripeEvent(e);
    await handleStripeEvent(e);
    expect(await orderByNumber(order.number)).toMatchObject({ status: "PAID", stripeChargeId: "ch_1" });
    await finish(id);
    expect(transferToSeller).toHaveBeenCalledWith(expect.objectContaining({ amountCents: 9_810, chargeId: "ch_1", key: id }));
    expect(await db.sellerOrder.findUniqueOrThrow({ where: { id } })).toMatchObject({ payoutStatus: "PAID", stripeTransferId: "tr_1" });
  });

  it("returns the money when a payment arrives after the piece was released", async () => {
    const { order, product } = await open();
    await expireOrder(order.id);
    await handleStripeEvent(paid(order.id));
    expect(refundPayment).toHaveBeenCalledWith(expect.objectContaining({ paymentIntentId: `pi_${order.id}` }));
    expect(await stockOf(product)).toBe(1);
  });

  it("holds the payout until the maker has finished their Stripe account", async () => {
    const { order, id, seller } = await open(false);
    await handleStripeEvent(paid(order.id));
    await finish(id);
    expect((await db.sellerOrder.findUniqueOrThrow({ where: { id } })).payoutStatus).toBe("READY");
    await handleStripeEvent(event("account.updated", { id: `acct_${seller.id}`, details_submitted: true, payouts_enabled: true, capabilities: { transfers: "active" } }));
    expect((await db.sellerOrder.findUniqueOrThrow({ where: { id } })).payoutStatus).toBe("PAID");
  });

  it("releases the piece when the session expires", async () => {
    const { order, product } = await open();
    await handleStripeEvent(event("checkout.session.expired", { metadata: { orderId: order.id } }));
    expect(await stockOf(product)).toBe(1);
  });
});
