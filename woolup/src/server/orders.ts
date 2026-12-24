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

/** How long after delivery a buyer can still report a problem. */
export const DISPUTE_WINDOW_DAYS = 30;

/** What the maker is owed after refunds, with commission charged only on what was kept. */
export function payoutFor(so: { itemsCents: number; shippingCents: number; refundedCents: number; commissionBps: number }): number {
  const kept = grossOf(so) - so.refundedCents;
  return kept - commissionFor(kept, so.commissionBps);
}

/**
 * Refunds, payouts and problem reports of the same order must never overlap: they read an
 * amount, talk to Stripe and write the result. The lock spans those steps, and everything
 * written inside goes through `tx`, so a refusal by Stripe undoes all of it.
 */
export const withMoneyLock = <T>(id: string, work: (tx: Tx) => Promise<T>): Promise<T> =>
  db.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${id}))`;
      return work(tx);
    },
    { timeout: 45_000, maxWait: 10_000 },
  );

const OPEN_DISPUTE = { in: ["OPEN", "ESCALATED"] as ("OPEN" | "ESCALATED")[] };
const changed = () => new UserError("This order has changed in the meantime. Reload the page to see where it stands.");

const load = (id: string, tx: Tx = db) => tx.sellerOrder.findUniqueOrThrow({ where: { id }, include: sellerOrderInclude });

async function notifyBuyer(so: SellerOrderDetails, build: (t: ReturnType<typeof translatorFor>["t"], money: (c: number) => string) => { subject: string; heading: string; paragraphs: string[] }) {
  const locale = so.order.buyer?.locale ?? "en";
  const { t } = translatorFor(locale);
  await sendEmail(so.order.buyer?.email ?? so.order.email, {
    locale,
    ...build(t, (c) => formatMoney(c, locale)),
    button: { label: t("View my order"), url: `${env().APP_URL}/account/orders/${so.order.number}` },
  });
}

/** Moves an order on, only from the states it may come from. */
async function transition(id: string, from: Prisma.SellerOrderWhereInput["status"], data: Prisma.SellerOrderUpdateManyMutationInput, event: { type: string; note?: string }, tx: Tx = db) {
  const { count } = await tx.sellerOrder.updateMany({ where: { id, status: from }, data });
  if (!count) throw changed();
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
  await withMoneyLock(id, async (tx) => {
    const open = await tx.dispute.count({ where: { sellerOrderId: id, status: OPEN_DISPUTE } });
    if (open) throw new UserError("There is an open problem report on this order. It has to be resolved first.");
    await transition(id, "SHIPPED", { status: "COMPLETED", completedAt: new Date(), payoutStatus: "READY" }, { type: how }, tx);
  });
  const so = await load(id);
  await refreshSellerStanding(so.sellerId);
  await releasePayout(id);

  await notifyBuyer(so, (t) => ({
    subject: t("How is your new piece?"),
    heading: t("Enjoy it for many winters"),
    paragraphs: [
      ...(how === "AUTO_COMPLETED" ? [t("You didn't report a problem with your order, so we've marked it as received and paid the maker.")] : []),
      t("A few words from you help {shop} more than anything else. You can write a review on the page of your order.", { shop: so.seller.shopName }),
      t("If something turns out to be wrong after all, you can report it there for another {days} days.", { days: DISPUTE_WINDOW_DAYS }),
    ],
  }));
  const { user } = so.seller;
  const { t } = translatorFor(user.locale);
  const { payoutStatus } = await db.sellerOrder.findUniqueOrThrow({ where: { id }, select: { payoutStatus: true } });
  await sendEmail(user.email, {
    locale: user.locale,
    subject: t("Order {number} is complete", { number: so.order.number }),
    heading: t("{amount} is yours", { amount: formatMoney(payoutFor(so), user.locale) }),
    paragraphs: [payoutStatus === "PAID" ? t("The buyer has your parcel and we've transferred your share.") : t("The buyer has your parcel. We transfer your share as soon as your payout account is ready.")],
    button: { label: t("See my earnings"), url: `${env().APP_URL}/dashboard/earnings` },
  });
}

/** The maker can't deliver: full refund, and the pieces go back on sale. */
export async function cancelOrder(id: string, reason: string): Promise<void> {
  const refunded = await withMoneyLock(id, async (tx) => {
    const so = await tx.sellerOrder.findUniqueOrThrow({ where: { id } });
    if (so.status !== "NEW" && so.status !== "IN_PRODUCTION") throw changed();
    const left = grossOf(so) - so.refundedCents;
    await tx.orderEvent.create({ data: { sellerOrderId: id, type: "CANCELLED", note: reason } });
    await refundLocked(tx, id, left, "Cancelled by the maker");
    return left;
  });
  await notifyBuyer(await load(id), (t, money) => ({
    subject: t("Your order was cancelled and refunded"),
    heading: t("The maker had to cancel your order"),
    paragraphs: [t("Their reason: {reason}", { reason }), t("We've refunded {amount}. It can take a few working days to reach your account.", { amount: money(refunded) })],
  }));
}

/** Refunds part or all of one maker's order, never more than the buyer paid for it. */
export async function refund(id: string, amountCents: number, note: string): Promise<void> {
  if (amountCents <= 0) return;
  await withMoneyLock(id, (tx) => refundLocked(tx, id, amountCents, note));
  await releasePayout(id);
}

/** A refund an administrator decides on outside a problem report. Both sides are told. */
export async function refundByAdmin(id: string, amountCents: number, note: string): Promise<void> {
  await refund(id, amountCents, note);
  const so = await load(id);
  await notifyBuyer(so, (t, money) => ({
    subject: t("We refunded your order"),
    heading: t("We refunded {amount}", { amount: money(amountCents) }),
    paragraphs: [note, t("It can take a few working days to reach your account.")],
  }));
  const { t, locale } = { ...translatorFor(so.seller.user.locale), locale: so.seller.user.locale };
  await sendEmail(so.seller.user.email, {
    locale: so.seller.user.locale,
    subject: t("An order was refunded"),
    heading: t("{amount} was refunded to the buyer", { amount: formatMoney(amountCents, locale) }),
    paragraphs: [note, ...(so.status === "CANCELLED" ? [t("The order is cancelled. Please don't send it anymore.")] : [])],
    button: { label: t("Open the order"), url: `${env().APP_URL}/dashboard/orders/${id}` },
  });
}

/**
 * Must run inside `withMoneyLock`. If the provider refuses, the caller's transaction is undone.
 * If we crash after the money moved, the next attempt gets the same refund back, thanks to the
 * idempotency key. `returned` books money that a bank already took back, without sending more.
 * Follow up with `releasePayout`, which takes back what the maker received too much.
 */
export async function refundLocked(tx: Tx, id: string, amountCents: number, note: string, { returned = false } = {}): Promise<void> {
  const before = await tx.sellerOrder.findUniqueOrThrow({ where: { id }, include: { order: true } });
  const refundedCents = before.refundedCents + amountCents;
  if (before.order.status !== "PAID" || amountCents <= 0 || refundedCents > grossOf(before)) {
    throw new UserError("This amount can't be refunded. Reload the page and check what is left.");
  }
  const fully = refundedCents === grossOf(before);
  const closes = fully && before.payoutStatus !== "PAID";
  const commissionCents = commissionFor(grossOf(before) - refundedCents, before.commissionBps);

  // Written first: it keeps the maker from sending the parcel while the money goes back.
  const { count } = await tx.sellerOrder.updateMany({
    where: { id, status: before.status },
    data: { refundedCents, commissionCents, ...(closes ? { status: "CANCELLED", payoutStatus: "CANCELLED" } : {}) },
  });
  if (!count) throw changed();

  let externalId: string | undefined;
  if (before.order.provider === "STRIPE" && !returned) {
    try {
      externalId = await refundPayment({ paymentIntentId: before.order.stripePaymentIntentId!, amountCents, key: `${id}-${before.refundedCents}-${amountCents}` });
    } catch (error) {
      console.error("[refund]", id, error instanceof Error ? error.message : error);
      throw new UserError("The payment provider refused this refund. Nothing was changed. Check the payment in Stripe.");
    }
  }

  // Not sent yet, so the pieces are still there.
  if (closes && (before.status === "NEW" || before.status === "IN_PRODUCTION")) await restock({ sellerOrderId: id }, tx);
  if (fully) await tx.dispute.updateMany({ where: { sellerOrderId: id, status: OPEN_DISPUTE }, data: { status: "RESOLVED_REFUNDED", refundCents: amountCents, resolution: note, resolvedAt: new Date() } });
  await tx.orderEvent.create({ data: { sellerOrderId: id, type: "REFUNDED", note } });
  await tx.transaction.createMany({
    data: [
      { sellerId: before.sellerId, sellerOrderId: id, type: "REFUND", amountCents: -amountCents, externalId, note },
      { sellerId: before.sellerId, sellerOrderId: id, type: "COMMISSION_REFUND", amountCents: before.commissionCents - commissionCents },
    ],
  });
}

/**
 * Brings what the maker received in line with what they are owed: pays out once it is due, and
 * takes back their part after a later refund. Returns whether money moved. It only looks at the
 * stored amounts, so whatever fails is simply tried again by the maintenance job.
 */
export const releasePayout = (id: string): Promise<boolean> =>
  withMoneyLock(id, async (tx) => {
    const so = await tx.sellerOrder.findUniqueOrThrow({ where: { id }, include: { order: true, seller: true } });
    const owed = payoutFor(so);
    try {
      if (so.payoutStatus === "READY") return await payOut(tx, so, owed);
      if (so.payoutStatus === "PAID" && (so.payoutCents ?? 0) > owed) return await takeBack(tx, so, owed);
    } catch (error) {
      if (!(error instanceof ProviderError)) throw error;
      console.error("[payout]", id, error.message);
      await tx.sellerOrder.update({ where: { id }, data: { payoutError: error.message.slice(0, 300) } });
    }
    return false;
  });

type PayableOrder = Prisma.SellerOrderGetPayload<{ include: { order: true; seller: true } }>;

class ProviderError extends Error {}
/** Only a refusal by Stripe is noted on the order. A failing database has to fail loudly. */
const viaProvider = <T>(work: Promise<T>): Promise<T> =>
  work.catch((error: unknown) => {
    throw new ProviderError(error instanceof Error ? error.message : "Unknown error");
  });

async function payOut(tx: Tx, so: PayableOrder, owed: number): Promise<boolean> {
  let transfer: { id?: string; amountCents: number } = { amountCents: owed };
  if (so.order.provider === "STRIPE" && owed > 0) {
    const { stripeAccountId: accountId, stripePayoutsEnabled } = so.seller;
    if (!accountId || !stripePayoutsEnabled) return false;
    transfer = await viaProvider(transferToSeller({ accountId, amountCents: owed, orderId: so.orderId, chargeId: so.order.stripeChargeId, key: `${so.id}-${owed}` }));
  }
  await tx.sellerOrder.update({ where: { id: so.id }, data: { payoutStatus: "PAID", payoutCents: transfer.amountCents, stripeTransferId: transfer.id, payoutError: null } });
  await tx.transaction.create({ data: { sellerId: so.sellerId, sellerOrderId: so.id, type: "PAYOUT", amountCents: -transfer.amountCents, externalId: transfer.id } });
  return true;
}

async function takeBack(tx: Tx, so: PayableOrder, owed: number): Promise<boolean> {
  const amountCents = so.payoutCents! - owed;
  const reversalId = so.stripeTransferId ? await viaProvider(reverseTransfer({ transferId: so.stripeTransferId, amountCents, key: `${so.id}-${so.payoutCents}-${owed}` })) : undefined;
  await tx.sellerOrder.update({ where: { id: so.id }, data: { payoutCents: owed, payoutError: null } });
  await tx.transaction.create({ data: { sellerId: so.sellerId, sellerOrderId: so.id, type: "PAYOUT_REVERSAL", amountCents, externalId: reversalId } });
  return true;
}

/**
 * Everything where money still has to move. Makers who haven't finished their Stripe account are
 * left out, and orders that failed before go to the back, so neither can hold up the others.
 */
export async function releaseDuePayouts(sellerId?: string): Promise<number> {
  const due = await db.$queryRaw<{ id: string }[]>`
    SELECT so."id" FROM "SellerOrder" so
    JOIN "Order" o ON o."id" = so."orderId"
    JOIN "SellerProfile" s ON s."id" = so."sellerId"
    WHERE (${sellerId ?? null}::text IS NULL OR so."sellerId" = ${sellerId ?? null})
      AND ((so."payoutStatus" = 'READY' AND (o."provider" = 'SIMULATED' OR (s."stripeAccountId" IS NOT NULL AND s."stripePayoutsEnabled")))
        OR (so."payoutStatus" = 'PAID' AND so."payoutCents" > so."itemsCents" + so."shippingCents" - so."refundedCents" - so."commissionCents"))
    ORDER BY so."updatedAt" LIMIT 200`;
  let released = 0;
  for (const { id } of due) if (await releasePayout(id)) released += 1;
  return released;
}
