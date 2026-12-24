import type Stripe from "stripe";
import StripeSdk from "stripe";
import { beforeAll, describe, expect, it, vi } from "vitest";
vi.mock("@/server/email", async () => (await import("./factory")).emailMock());
vi.mock("@/server/payments", async (original) => ({
  ...(await original<typeof import("@/server/payments")>()),
  paymentOf: async (s: { payment_status: string; payment_intent: string }) => (s.payment_status === "paid" ? { paymentIntentId: s.payment_intent, chargeId: "ch_1" } : null),
  transferToSeller: vi.fn(async (input: { amountCents: number }) => ({ id: "tr_1", amountCents: input.amountCents })),
  refundPayment: vi.fn(async () => "re_1"),
  reverseTransfer: vi.fn(async () => "trr_1"),
  closeCheckoutSession: vi.fn(async () => ({ closed: true })),
}));

import { expireOrder, placeOrder } from "@/server/checkout";
import { db } from "@/server/db";
import { runMaintenance } from "@/server/maintenance";
import { cancelOrder, completeOrder, refund, shipOrder } from "@/server/orders";
import { closeCheckoutSession, refundPayment, reverseTransfer, transferToSeller } from "@/server/payments";
import { openDispute, resolveDispute } from "@/server/trust";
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
  return { seller, product, buyer, order, id: order.sellerOrders[0]!.id };
}
const read = (id: string) => db.sellerOrder.findUniqueOrThrow({ where: { id } });
const ledger = async (id: string) => (await db.transaction.findMany({ where: { sellerOrderId: id } })).reduce((sum, t) => sum + t.amountCents, 0);
const finish = async (id: string) => {
  await shipOrder(id, { carrier: null, trackingNumber: null, trackingUrl: null });
  await completeOrder(id, "RECEIVED");
};

describe("Stripe events", () => {
  beforeAll(() => void vi.mocked(transferToSeller).mockClear());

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
    expect(transferToSeller).toHaveBeenCalledWith(expect.objectContaining({ amountCents: 9_810, chargeId: "ch_1", key: `${id}-9810` }));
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

describe("when Stripe says no", () => {
  it("keeps the order open if the refund for a cancellation is refused, and allows another try", async () => {
    const { order, id, product } = await open();
    await handleStripeEvent(paid(order.id));
    vi.mocked(refundPayment).mockRejectedValueOnce(new Error("charge_disputed"));
    await expect(cancelOrder(id, "The yarn ran out")).rejects.toThrow("refused");
    expect(await read(id)).toMatchObject({ status: "NEW", refundedCents: 0, payoutStatus: "ON_HOLD" });
    expect(await stockOf(product)).toBe(0);
    await cancelOrder(id, "The yarn ran out");
    expect(await read(id)).toMatchObject({ status: "CANCELLED", refundedCents: 10_900 });
    expect(await stockOf(product)).toBe(1);
  });

  it("keeps the buyer's refund and takes the maker's part back later when that fails at first", async () => {
    const { order, id } = await open();
    await handleStripeEvent(paid(order.id));
    await finish(id);
    vi.mocked(reverseTransfer).mockRejectedValueOnce(new Error("insufficient balance"));
    await refund(id, 5_450, "Half back");
    expect(await read(id)).toMatchObject({ refundedCents: 5_450, payoutCents: 9_810, payoutError: "insufficient balance" });
    await runMaintenance();
    expect(await read(id)).toMatchObject({ payoutCents: 4_905, payoutError: null });
    expect(reverseTransfer).toHaveBeenLastCalledWith(expect.objectContaining({ transferId: "tr_1", amountCents: 4_905 }));
    expect(await ledger(id)).toBe(0);
  });

  it("notes a failed payout and pays on the next round", async () => {
    const { order, id } = await open();
    await handleStripeEvent(paid(order.id));
    vi.mocked(transferToSeller).mockRejectedValueOnce(new Error("account restricted"));
    await finish(id);
    expect(await read(id)).toMatchObject({ status: "COMPLETED", payoutStatus: "READY", payoutError: "account restricted" });
    await runMaintenance();
    expect(await read(id)).toMatchObject({ payoutStatus: "PAID", payoutError: null });
  });

  it("books a payment whose notification never arrived instead of releasing the piece", async () => {
    const { order, product } = await open();
    await db.order.update({ where: { id: order.id }, data: { stripeSessionId: `cs_${order.id}`, reservedUntil: new Date(Date.now() - 1000) } });
    vi.mocked(closeCheckoutSession).mockResolvedValueOnce({ closed: false, payment: { paymentIntentId: `pi_${order.id}`, chargeId: "ch_1" } });
    await runMaintenance();
    expect((await orderByNumber(order.number)).status).toBe("PAID");
    expect(await stockOf(product)).toBe(0);
  });
});

describe("chargebacks", () => {
  const chargeback = (kind: "created" | "closed", orderId: string, status = "needs_response") => event(`charge.dispute.${kind}`, { payment_intent: `pi_${orderId}`, amount: 10_900, status });

  it("holds the payout, then books the loss without refunding a second time", async () => {
    const { order, id } = await open();
    await handleStripeEvent(paid(order.id));
    await handleStripeEvent(chargeback("created", order.id));
    await handleStripeEvent(chargeback("created", order.id));
    const [dispute, ...more] = await db.dispute.findMany({ where: { sellerOrderId: id } });
    expect(more).toHaveLength(0);
    await shipOrder(id, { carrier: null, trackingNumber: null, trackingUrl: null });
    await expect(completeOrder(id, "RECEIVED")).rejects.toThrow();
    await expect(resolveDispute(dispute!.id, { refundCents: 0, note: "No", actorId: "x" })).rejects.toThrow("bank");
    vi.mocked(refundPayment).mockClear();
    await handleStripeEvent(chargeback("closed", order.id, "lost"));
    expect(refundPayment).not.toHaveBeenCalled();
    expect(await read(id)).toMatchObject({ refundedCents: 10_900, payoutStatus: "CANCELLED" });
    expect(await ledger(id)).toBe(0);
  });

  it("pays the maker when the bank decides for them, but not while the buyer's own report is open", async () => {
    const { order, id, buyer } = await open();
    await handleStripeEvent(paid(order.id));
    await shipOrder(id, { carrier: null, trackingNumber: null, trackingUrl: null });
    await openDispute(buyer, id, "NOT_RECEIVED", "Nothing arrived.");
    await handleStripeEvent(chargeback("created", order.id));
    await handleStripeEvent(chargeback("closed", order.id, "won"));
    expect(await read(id)).toMatchObject({ status: "SHIPPED", payoutStatus: "ON_HOLD" });
    const own = await db.dispute.findFirstOrThrow({ where: { sellerOrderId: id, status: "OPEN" } });
    await resolveDispute(own.id, { refundCents: 0, note: "It was delivered.", actorId: "x" });
    expect(await read(id)).toMatchObject({ status: "COMPLETED", payoutStatus: "PAID" });
  });

  it("asks Stripe to come back when the outcome arrives before the start", async () => {
    const { order } = await open();
    await handleStripeEvent(paid(order.id));
    await expect(handleStripeEvent(chargeback("closed", order.id, "lost"))).rejects.toThrow();
  });
});
