import type { Prisma } from "@/generated/prisma/client";
import { translatorFor } from "@/i18n/server";
import { env } from "@/lib/env";
import { UserError } from "@/lib/errors";
import { commissionFor, formatMoney } from "@/lib/money";
import { refreshSellerStanding } from "./badges";
import { restock } from "./checkout";
import { db, type Tx } from "./db";
import { sendEmail } from "./email";
import { refundPayment, reverseTransfer, transferToSeller } from "./payments";

export const sellerOrderInclude = {
  order: { include: { buyer: { select: { id: true, name: true, email: true, locale: true } } } },
  seller: { include: { user: { select: { id: true, email: true, locale: true, name: true } } } },
  items: { include: { review: true, product: { select: { slug: true } } } },
  events: { orderBy: { createdAt: "asc" } },
  disputes: { orderBy: { createdAt: "desc" }, include: { messages: { orderBy: { createdAt: "asc" }, include: { author: { select: { id: true, name: true, role: true } } } } } },
} satisfies Prisma.SellerOrderInclude;
export type SellerOrderDetails = Prisma.SellerOrderGetPayload<{ include: typeof sellerOrderInclude }>;

export const grossOf = (so: { itemsCents: number; shippingCents: number }) => so.itemsCents + so.shippingCents;

/** What the maker is owed after refunds, with commission charged only on what was kept. */
export function payoutFor(so: { itemsCents: number; shippingCents: number; refundedCents: number; commissionBps: number }): number {
  const kept = grossOf(so) - so.refundedCents;
  return kept - commissionFor(kept, so.commissionBps);
}

/**
 * Refunds and payouts of the same order must never overlap: both read an amount, talk to
 * Stripe and write the result. The lock spans those steps and is released automatically.
 */
const withMoneyLock = <T>(id: string, work: () => Promise<T>): Promise<T> =>
  db.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${id}))`;
      return work();
    },
    { timeout: 30_000, maxWait: 10_000 },
  );

const load = (id: string, tx: Tx = db) => tx.sellerOrder.findUniqueOrThrow({ where: { id }, include: sellerOrderInclude });

async function notifyBuyer(so: SellerOrderDetails, build: (t: ReturnType<typeof translatorFor>["t"], money: (c: number) => string) => { subject: string; heading: string; paragraphs: string[] }) {
  const locale = so.order.buyer?.locale ?? "en";
  const { t } = translatorFor(locale);
  await sendEmail(so.order.buyer?.email ?? so.order.email, {
    ...build(t, (c) => formatMoney(c, locale)),
    button: { label: t("View my order"), url: `${env().APP_URL}/account/orders/${so.order.number}` },
  });
}

/** Moves an order on, only from the states it may come from. */
async function transition(id: string, from: Prisma.SellerOrderWhereInput["status"], data: Prisma.SellerOrderUpdateManyMutationInput, event: { type: string; note?: string }, tx: Tx = db) {
  const { count } = await tx.sellerOrder.updateMany({ where: { id, status: from }, data });
  if (!count) throw new UserError("This order has changed in the meantime. Reload the page to see where it stands.");
  await tx.orderEvent.create({ data: { sellerOrderId: id, ...event } });
}

export async function startProduction(id: string): Promise<void> {
  await transition(id, "NEW", { status: "IN_PRODUCTION" }, { type: "IN_PRODUCTION" });
  await notifyBuyer(await load(id), (t) => ({
    subject: t("Your piece is being made"),
    heading: t("The needles are clicking"),
    paragraphs: [t("The maker has started on your order. We'll write again when it's on its way.")],
  }));
}

export async function shipOrder(id: string, input: { carrier: string | null; trackingNumber: string | null; trackingUrl: string | null }): Promise<void> {
  await transition(id, { in: ["NEW", "IN_PRODUCTION"] }, { status: "SHIPPED", shippedAt: new Date(), ...input }, { type: "SHIPPED" });
  await notifyBuyer(await load(id), (t) => ({
    subject: t("Your order is on its way"),
    heading: t("It's in the post"),
    paragraphs: [
      ...(input.trackingNumber ? [`${input.carrier ?? t("Carrier")}: ${input.trackingNumber}${input.trackingUrl ? `\n${input.trackingUrl}` : ""}`] : []),
      t("When it arrives, let us know in your order. That releases the payment to the maker, and you can leave a review."),
    ],
  }));
}

/** The buyer confirmed, or the waiting time ran out. Makes the maker's money available. */
export async function completeOrder(id: string, how: "RECEIVED" | "AUTO_COMPLETED"): Promise<void> {
  const open = await db.dispute.count({ where: { sellerOrderId: id, status: { in: ["OPEN", "ESCALATED"] } } });
  if (open) throw new UserError("There is an open problem report on this order. It has to be resolved first.");
  await transition(id, "SHIPPED", { status: "COMPLETED", completedAt: new Date(), payoutStatus: "READY" }, { type: how });
  const so = await load(id);
  await refreshSellerStanding(so.sellerId);
  await releasePayout(id);
}

/** The maker can't deliver: full refund, and the pieces go back on sale. */
export async function cancelOrder(id: string, reason: string): Promise<void> {
  await db.$transaction(async (tx) => {
    await transition(id, { in: ["NEW", "IN_PRODUCTION"] }, { status: "CANCELLED", payoutStatus: "CANCELLED" }, { type: "CANCELLED", note: reason }, tx);
    await restock({ sellerOrderId: id }, tx);
  });
  const so = await load(id);
  await refund(id, grossOf(so) - so.refundedCents, "Cancelled by the maker");
  await notifyBuyer(so, (t, money) => ({
    subject: t("Your order was cancelled and refunded"),
    heading: t("The maker had to cancel your order"),
    paragraphs: [t("Their reason: {reason}", { reason }), t("We've refunded {amount}. It can take a few working days to reach your account.", { amount: money(grossOf(so)) })],
  }));
}

/** Refunds part or all of one maker's order, never more than the buyer paid for it. */
export async function refund(id: string, amountCents: number, note: string): Promise<void> {
  if (amountCents > 0) await withMoneyLock(id, () => refundLocked(id, amountCents, note));
}

async function refundLocked(id: string, amountCents: number, note: string): Promise<void> {
  const before = await db.sellerOrder.findUniqueOrThrow({ where: { id }, include: { order: true } });
  if (before.order.status !== "PAID" || before.refundedCents + amountCents > grossOf(before)) {
    throw new UserError("This amount can't be refunded. Reload the page and check what is left.");
  }

  const key = `${id}-${before.refundedCents}-${amountCents}`;
  const after = { ...before, refundedCents: before.refundedCents + amountCents };
  let externalId: string | undefined;
  try {
    if (before.order.provider === "STRIPE") {
      externalId = await refundPayment({ paymentIntentId: before.order.stripePaymentIntentId!, amountCents, key });
    }
  } catch (error) {
    console.error("[refund]", id, error instanceof Error ? error.message : error);
    throw new UserError("The payment provider refused this refund. Nothing was changed. Check the payment in Stripe.");
  }

  const commissionBefore = commissionFor(grossOf(before) - before.refundedCents, before.commissionBps);
  const commissionAfter = commissionFor(grossOf(after) - after.refundedCents, after.commissionBps);
  await db.$transaction([
    db.sellerOrder.update({ where: { id }, data: { refundedCents: after.refundedCents, commissionCents: commissionAfter } }),
    db.orderEvent.create({ data: { sellerOrderId: id, type: "REFUNDED", note } }),
    db.transaction.createMany({
      data: [
        { sellerId: before.sellerId, sellerOrderId: id, type: "REFUND", amountCents: -amountCents, externalId, note },
        { sellerId: before.sellerId, sellerOrderId: id, type: "COMMISSION_REFUND", amountCents: commissionBefore - commissionAfter },
      ],
    }),
  ]);

  // The maker was already paid: take back their part of the refund.
  if (before.payoutStatus === "PAID") {
    const back = payoutFor(before) - payoutFor(after);
    let reversalId: string | undefined;
    if (before.stripeTransferId) reversalId = await reverseTransfer({ transferId: before.stripeTransferId, amountCents: back, key });
    await db.$transaction([
      db.sellerOrder.update({ where: { id }, data: { payoutCents: { decrement: back } } }),
      db.transaction.create({ data: { sellerId: before.sellerId, sellerOrderId: id, type: "PAYOUT_REVERSAL", amountCents: back, externalId: reversalId } }),
    ]);
  }
}

/** Sends the maker their share. Does nothing until it is due and they can receive money. */
export const releasePayout = (id: string): Promise<boolean> => withMoneyLock(id, () => releaseLocked(id));

async function releaseLocked(id: string): Promise<boolean> {
  const so = await db.sellerOrder.findUniqueOrThrow({ where: { id }, include: { order: true, seller: true } });
  if (so.payoutStatus !== "READY") return false;
  const amount = payoutFor(so);
  const real = so.order.provider === "STRIPE";
  if (amount > 0 && real && (!so.seller.stripeAccountId || !so.seller.stripePayoutsEnabled)) return false;

  let transferId: string | undefined;
  if (amount > 0 && real) {
    try {
      // The idempotency key makes a retry after a crash return the same transfer.
      transferId = await transferToSeller({ accountId: so.seller.stripeAccountId!, amountCents: amount, orderId: so.orderId, chargeId: so.order.stripeChargeId, key: so.id });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      console.error("[payout]", id, message);
      await db.sellerOrder.update({ where: { id }, data: { payoutError: message.slice(0, 300) } });
      return false;
    }
  }
  await db.$transaction(async (tx) => {
    const { count } = await tx.sellerOrder.updateMany({
      where: { id, payoutStatus: "READY" },
      data: { payoutStatus: "PAID", payoutCents: amount, stripeTransferId: transferId, payoutError: null },
    });
    if (count) await tx.transaction.create({ data: { sellerId: so.sellerId, sellerOrderId: id, type: "PAYOUT", amountCents: -amount, externalId: transferId } });
  });
  return true;
}

export async function releaseDuePayouts(sellerId?: string): Promise<number> {
  const due = await db.sellerOrder.findMany({ where: { payoutStatus: "READY", sellerId }, select: { id: true }, take: 200 });
  let released = 0;
  for (const { id } of due) if (await releasePayout(id)) released += 1;
  return released;
}
