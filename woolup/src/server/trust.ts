import type { DisputeReason, ReportTarget } from "@/generated/prisma/client";
import { translatorFor } from "@/i18n/server";
import { DAY, formatDate } from "@/lib/dates";
import { env } from "@/lib/env";
import { UserError, msg } from "@/lib/errors";
import { formatMoney } from "@/lib/money";
import { audit } from "./audit";
import { refreshSellerStanding } from "./badges";
import { db, type Tx } from "./db";
import { sendEmail } from "./email";
import { DISPUTE_WINDOW_DAYS, grossOf, refundLocked, releasePayout, withMoneyLock } from "./orders";

// ───────────────────────── Reviews ─────────────────────────

export async function createReview(user: { id: string; name: string }, orderItemId: string, rating: number, body: string): Promise<void> {
  const item = await db.orderItem.findFirst({
    where: { id: orderItemId, sellerOrder: { status: "COMPLETED", order: { buyerId: user.id } } },
    include: { review: true, sellerOrder: { include: { seller: { include: { user: true } } } } },
  });
  if (!item) throw new UserError("You can review a piece once you've received it.");
  if (item.review) throw new UserError("You already reviewed this piece.");
  const { seller } = item.sellerOrder;
  await db.review.create({ data: { orderItemId, productId: item.productId, sellerId: seller.id, authorId: user.id, authorName: user.name.split(" ")[0]!, rating, body } });
  await refreshSellerStanding(seller.id);
  const { t } = translatorFor(seller.user.locale);
  await sendEmail(seller.user.email, {
    locale: seller.user.locale,
    subject: t("You have a new review"),
    heading: t("{name} reviewed “{title}”", { name: user.name.split(" ")[0]!, title: item.title }),
    paragraphs: [t("{rating} out of 5", { rating }), body],
    button: { label: t("Read and reply"), url: `${env().APP_URL}/dashboard/reviews` },
  });
}

export async function replyToReview(sellerId: string, reviewId: string, body: string): Promise<void> {
  const { count } = await db.review.updateMany({ where: { id: reviewId, sellerId }, data: { sellerReply: body, repliedAt: new Date() } });
  if (!count) throw new UserError("We couldn't find this review.");
}

// ───────────────────────── Disputes ─────────────────────────

export const canDispute = (so: { status: string; completedAt: Date | null; refundedCents: number; itemsCents: number; shippingCents: number; disputes: { status: string }[] }) =>
  ["NEW", "IN_PRODUCTION", "SHIPPED", "COMPLETED"].includes(so.status) &&
  !(so.completedAt && Date.now() - so.completedAt.getTime() > DISPUTE_WINDOW_DAYS * DAY) &&
  so.refundedCents < grossOf(so) &&
  !so.disputes.some((d) => d.status === "OPEN" || d.status === "ESCALATED");

export async function openDispute(user: { id: string }, sellerOrderId: string, reason: DisputeReason, description: string): Promise<void> {
  const so = await withMoneyLock(sellerOrderId, async (tx) => {
    const found = await tx.sellerOrder.findFirst({ where: { id: sellerOrderId, order: { buyerId: user.id } }, include: { disputes: true, seller: { include: { user: true } } } });
    if (!found || !canDispute(found)) throw new UserError("You can't report a problem on this order anymore. Contact us if you still need help.");
    await holdForDispute(tx, sellerOrderId, { openedById: user.id, reason, description });
    return found;
  });
  const { t } = translatorFor(so.seller.user.locale);
  await sendEmail(so.seller.user.email, {
    locale: so.seller.user.locale,
    subject: t("A buyer reported a problem"),
    heading: t("There is a problem with an order"),
    paragraphs: [description, t("Reply to the buyer as soon as you can. Most problems are solved with one friendly message.")],
    button: { label: t("Open the order"), url: `${env().APP_URL}/dashboard/orders/${sellerOrderId}` },
  });
  await sendEmail(env().SUPPORT_EMAIL, { locale: "en", subject: "New dispute", heading: "A buyer opened a dispute", paragraphs: [reason, description], button: { label: "Open disputes", url: `${env().APP_URL}/admin/disputes` } });
}

/** The maker's money waits until the problem is settled, unless it was already paid out. */
async function holdForDispute(tx: Tx, sellerOrderId: string, data: { openedById: string | null; reason: DisputeReason; description: string; status?: "ESCALATED" }) {
  await tx.dispute.create({ data: { sellerOrderId, ...data } });
  await tx.sellerOrder.updateMany({ where: { id: sellerOrderId, payoutStatus: "READY" }, data: { payoutStatus: "ON_HOLD" } });
  await tx.orderEvent.create({ data: { sellerOrderId, type: "PROBLEM_REPORTED" } });
}

/** Withdrawal from a purchase from a trader. The email is the proof the law asks for, so it states what was received and when. */
export const canWithdraw = (so: Parameters<typeof canDispute>[0] & { sellerType: string }) => so.sellerType === "TRADER" && canDispute(so);

export async function withdraw(user: { id: string; name: string; email: string; locale: string }, sellerOrderId: string, note: string | undefined): Promise<void> {
  const so = await db.sellerOrder.findFirst({ where: { id: sellerOrderId, order: { buyerId: user.id } }, include: { disputes: true, items: true, order: true, seller: true } });
  if (!so || !canWithdraw(so)) throw new UserError("You can't withdraw from this purchase here. Contact us if you still need help.");
  const statement = `I withdraw from the purchase of: ${so.items.map((i) => i.title).join(", ")}. Order ${so.order.number}.`;
  await openDispute(user, sellerOrderId, "WITHDRAWAL", note ? `${statement}\n\n${note}` : statement);
  const { t } = translatorFor(user.locale);
  const time = formatDate(new Date(), user.locale, true);
  await sendEmail(user.email, {
    locale: user.locale,
    subject: t("We received your withdrawal for order {number}", { number: so.order.number }),
    heading: t("We received your withdrawal"),
    paragraphs: [
      t("On {time} we received this statement from {name}, and passed it on to {shop}:", { time, name: user.name, shop: so.seller.shopName }),
      note ? `${statement} ${note}` : statement,
      t("If the piece already arrived, send it back within 14 days. The maker will tell you where to."),
    ],
    button: { label: t("Open the order"), url: `${env().APP_URL}/account/orders/${so.order.number}` },
  });
}

/** Buyer, maker or an administrator adds to the discussion. */
export async function addDisputeMessage(user: { id: string; role: string }, disputeId: string, body: string): Promise<void> {
  const dispute = await db.dispute.findUnique({ where: { id: disputeId }, include: { sellerOrder: { include: { order: { include: { buyer: true } }, seller: { include: { user: true } } } } } });
  const { order, seller } = dispute?.sellerOrder ?? {};
  const allowed = dispute && (order?.buyerId === user.id || seller?.userId === user.id || user.role === "ADMIN");
  if (!allowed) throw new UserError("We couldn't find this problem report.");
  if (!["OPEN", "ESCALATED"].includes(dispute.status)) throw new UserError("This problem report is closed.");
  await db.disputeMessage.create({ data: { disputeId, authorId: user.id, body } });
  const targets = [
    order!.buyer && order!.buyerId !== user.id ? { user: order!.buyer, url: `/account/orders/${order!.number}` } : null,
    seller!.userId !== user.id ? { user: seller!.user, url: `/dashboard/orders/${dispute.sellerOrderId}` } : null,
  ];
  for (const target of targets) {
    if (!target) continue;
    const { t } = translatorFor(target.user.locale);
    await sendEmail(target.user.email, { locale: target.user.locale, subject: t("New reply about a reported problem"), heading: t("There is a new reply"), paragraphs: [body], button: { label: t("Read and reply"), url: `${env().APP_URL}${target.url}` } });
  }
}

/** Asks woolup to decide. Open to both sides. */
export async function escalateDispute(user: { id: string }, disputeId: string): Promise<void> {
  const { count } = await db.dispute.updateMany({
    where: { id: disputeId, status: "OPEN", sellerOrder: { OR: [{ order: { buyerId: user.id } }, { seller: { userId: user.id } }] } },
    data: { status: "ESCALATED" },
  });
  if (!count) throw new UserError("This problem report can't be passed on anymore.");
  await sendEmail(env().SUPPORT_EMAIL, { locale: "en", subject: "Dispute needs a decision", heading: "A dispute was passed on to woolup", paragraphs: ["The buyer and the maker couldn't agree."], button: { label: "Open disputes", url: `${env().APP_URL}/admin/disputes` } });
}

/**
 * Closes a dispute, with or without a refund, and lets the rest of the money move again.
 * A maker may refund their own order; only administrators can reject.
 */
export async function resolveDispute(disputeId: string, input: { refundCents: number; note: string; actorId: string }): Promise<void> {
  const dispute = await db.dispute.findUniqueOrThrow({ where: { id: disputeId } });
  if (dispute.reason === "CHARGEBACK") throw new UserError("The buyer's bank decides on this one. It closes by itself as soon as we hear the outcome.");
  await settleDispute(dispute, input);
  await audit({ actorId: input.actorId, action: "dispute.resolved", target: ["dispute", disputeId], details: { refundCents: input.refundCents } });
}

async function settleDispute(dispute: { id: string; sellerOrderId: string }, input: { refundCents: number; note: string; returned?: boolean }): Promise<void> {
  const { id, sellerOrderId } = dispute;
  await withMoneyLock(sellerOrderId, async (tx) => {
    const { count } = await tx.dispute.updateMany({
      where: { id, status: { in: ["OPEN", "ESCALATED"] } },
      data: { status: input.refundCents > 0 ? "RESOLVED_REFUNDED" : "RESOLVED_REJECTED", refundCents: input.refundCents, resolution: input.note, resolvedAt: new Date() },
    });
    if (!count) throw new UserError("This problem report is already closed.");
    if (input.refundCents > 0) await refundLocked(tx, sellerOrderId, input.refundCents, input.note, { returned: input.returned });
    await tx.orderEvent.create({ data: { sellerOrderId, type: "PROBLEM_RESOLVED", note: input.note } });

    // A dispute settles a delivered order: whatever is left goes to the maker, unless there is another one.
    if (await tx.dispute.count({ where: { sellerOrderId, status: { in: ["OPEN", "ESCALATED"] } } })) return;
    await tx.sellerOrder.updateMany({ where: { id: sellerOrderId, status: "SHIPPED" }, data: { status: "COMPLETED", completedAt: new Date() } });
    await tx.sellerOrder.updateMany({ where: { id: sellerOrderId, status: "COMPLETED", payoutStatus: "ON_HOLD" }, data: { payoutStatus: "READY" } });
  });
  await releasePayout(sellerOrderId);

  const so = await db.sellerOrder.findUniqueOrThrow({ where: { id: sellerOrderId }, include: { order: { include: { buyer: true } }, seller: { include: { user: true } } } });
  await refreshSellerStanding(so.sellerId);
  for (const person of [{ user: so.order.buyer, url: `/account/orders/${so.order.number}` }, { user: so.seller.user, url: `/dashboard/orders/${so.id}` }]) {
    if (!person.user) continue;
    const { t } = translatorFor(person.user.locale);
    await sendEmail(person.user.email, {
      locale: person.user.locale,
      subject: t("The reported problem is settled"),
      heading: input.refundCents ? t("{amount} was refunded to the buyer", { amount: formatMoney(input.refundCents, person.user.locale) }) : t("The order stands without a refund"),
      paragraphs: [input.note, t("If you disagree with this decision, reply to this email and a person will look at it again. Your legal rights are not affected.")],
      button: { label: t("View the order"), url: `${env().APP_URL}${person.url}` },
    });
  }
}

// ───────────────────────── Chargebacks ─────────────────────────
// The buyer asked their bank for the money back instead of us. Stripe takes it out of our
// balance at once and the bank decides, so all we can do is hold the payout and wait.

const sellerOrdersOf = (paymentIntentId: string) =>
  db.order.findUnique({ where: { stripePaymentIntentId: paymentIntentId }, include: { sellerOrders: { include: { disputes: true, seller: { include: { user: true } } } } } });

export async function openChargeback(paymentIntentId: string, evidenceDue: Date | null): Promise<void> {
  const order = await sellerOrdersOf(paymentIntentId);
  for (const so of order?.sellerOrders ?? []) {
    const opened = await withMoneyLock(so.id, async (tx) => {
      const known = await tx.dispute.count({ where: { sellerOrderId: so.id, reason: "CHARGEBACK" } });
      const { status } = await tx.sellerOrder.findUniqueOrThrow({ where: { id: so.id } });
      if (known || status === "CANCELLED") return false;
      await holdForDispute(tx, so.id, { openedById: null, reason: "CHARGEBACK", status: "ESCALATED", description: msg("The buyer asked their bank to take the payment back. The bank decides.") });
      return true;
    });
    if (!opened) continue;
    const { t } = translatorFor(so.seller.user.locale);
    await sendEmail(so.seller.user.email, {
      locale: so.seller.user.locale,
      subject: t("A buyer's bank is questioning a payment"),
      heading: t("Please send us your proof"),
      paragraphs: [
        t("The buyer of order {number} asked their bank to take the payment back. The bank decides, and your payout waits until then.", { number: order!.number }),
        t("Proof of postage, tracking and your messages with the buyer help. Add them to the order as soon as you can, and we'll pass them on."),
      ],
      button: { label: t("Open the order"), url: `${env().APP_URL}/dashboard/orders/${so.id}` },
    });
  }
  if (order) {
    await sendEmail(env().SUPPORT_EMAIL, {
      locale: "en",
      subject: `Chargeback on order ${order.number}`,
      heading: "A bank is taking a payment back",
      paragraphs: ["Answer it in the Stripe dashboard, with the maker's proof of postage and the messages.", ...(evidenceDue ? [`Stripe needs it before ${formatDate(evidenceDue, "en", true)}.`] : [])],
      button: { label: "Open disputes", url: `${env().APP_URL}/admin/disputes` },
    });
  }
}

export async function closeChargeback(paymentIntentId: string, amountCents: number, won: boolean): Promise<void> {
  const order = await sellerOrdersOf(paymentIntentId);
  if (!order) return;
  const chargebacks = order.sellerOrders.flatMap((so) => so.disputes.filter((d) => d.reason === "CHARGEBACK").map((d) => ({ so, d })));
  // Stripe doesn't promise an order. Failing here makes it deliver this event again later.
  if (!chargebacks.length && order.sellerOrders.some((so) => so.status !== "CANCELLED")) throw new Error("This chargeback wasn't opened yet");
  for (const { so, d } of chargebacks) {
    if (d.status !== "ESCALATED") continue;
    const share = Math.min(grossOf(so) - so.refundedCents, Math.round((amountCents * grossOf(so)) / order.totalCents));
    await settleDispute(d, won ? { refundCents: 0, note: msg("The bank decided that the payment stands.") } : { refundCents: share, note: msg("The buyer's bank took the payment back."), returned: true });
  }
}

// ───────────────────────── Reports and moderation ─────────────────────────

export async function createReport(input: { targetType: ReportTarget; targetId: string; reason: string; details: string; reporterId: string | null; reporterEmail: string }): Promise<void> {
  const report = await db.report.create({ data: input });
  await sendEmail(input.reporterEmail, {
    locale: "en",
    subject: "We received your report",
    heading: "Thank you for telling us",
    paragraphs: ["We'll look at it and let you know what we decide.", `Your reference is ${report.id}.`],
  });
}

export async function decideReport(id: string, action: "ACTIONED" | "DISMISSED", note: string, actorId: string): Promise<void> {
  const { count } = await db.report.updateMany({ where: { id, status: "OPEN" }, data: { status: action, decisionNote: note, decidedAt: new Date() } });
  if (!count) throw new UserError("Someone already handled this report.");
  const report = await db.report.findUniqueOrThrow({ where: { id } });
  if (action === "ACTIONED") {
    try {
      if (report.targetType === "PRODUCT") await moderateProduct(report.targetId, true, note, actorId);
      if (report.targetType === "SELLER") await suspendSeller(report.targetId, true, note, actorId);
      if (report.targetType === "REVIEW") await hideReview(report.targetId, true, actorId);
    } catch (error) {
      // Nothing was done, so the report stays open.
      await db.report.update({ where: { id }, data: { status: "OPEN", decisionNote: null, decidedAt: null } });
      throw error;
    }
  }
  await audit({ actorId, action: `report.${action.toLowerCase()}`, target: ["report", id], details: { note } });
  if (report.reporterEmail) {
    await sendEmail(report.reporterEmail, {
      locale: "en",
      subject: "Our decision about your report",
      heading: action === "ACTIONED" ? "We took action" : "We didn't find a problem",
      paragraphs: [note, "A person reviewed your report. If you disagree, reply to this email within six months and someone else will look at it again. You can also go to a certified dispute settlement body or a court."],
    });
  }
}

/** The maker always gets the reason and how to object (DSA article 17). */
const statementOfReasons = (what: string, reason: string) => ({
  locale: "en",
  subject: `Our decision about ${what}`,
  heading: `We restricted ${what}`,
  paragraphs: [
    `The reason: ${reason}`,
    "A person on our team made this decision on the basis of our maker terms or the law. It applies until further notice.",
    "If you disagree, reply to this email within six months and someone else will review it, free of charge. You can also go to a certified out-of-court dispute settlement body or a court.",
  ],
});

export async function moderateProduct(id: string, remove: boolean, reason: string, actorId: string): Promise<void> {
  const product = await db.product.findUnique({ where: { id }, include: { seller: { include: { user: true } } } });
  if (!product) throw new UserError("This piece no longer exists.");
  await db.product.update({ where: { id }, data: remove ? { status: "REMOVED", moderationReason: reason, featuredAt: null } : { status: "PAUSED", moderationReason: null } });
  await audit({ actorId, action: remove ? "product.removed" : "product.restored", target: ["product", id], details: { reason } });
  await sendEmail(product.seller.user.email, remove
    ? statementOfReasons(`your listing “${product.title}”`, reason)
    : { locale: "en", subject: "Your listing is restored", heading: `“${product.title}” is available again`, paragraphs: ["We reviewed our decision and lifted the restriction. The piece is paused; publish it again whenever you like."], button: { label: "Go to my products", url: `${env().APP_URL}/dashboard/products` } });
}

export async function suspendSeller(id: string, suspend: boolean, reason: string, actorId: string): Promise<void> {
  const seller = await db.sellerProfile.findUnique({ where: { id }, include: { user: true } });
  if (!seller) throw new UserError("This shop no longer exists.");
  await db.sellerProfile.update({ where: { id }, data: { status: suspend ? "SUSPENDED" : "ACTIVE", ...(suspend ? { featuredAt: null } : {}) } });
  await audit({ actorId, action: suspend ? "seller.suspended" : "seller.reinstated", target: ["seller", id], details: { reason } });
  await sendEmail(seller.user.email, suspend ? statementOfReasons("your shop", reason) : { locale: "en", subject: "Your shop is open again", heading: "Your shop is visible again", paragraphs: ["We lifted the suspension. Thank you for your patience."] });
}

/** Raising the session version logs the person out everywhere. A shop they have disappears along with them. */
export async function suspendUser(id: string, suspend: boolean, reason: string, actorId: string): Promise<void> {
  const user = await db.user.update({ where: { id }, data: { suspendedAt: suspend ? new Date() : null, suspendedReason: suspend ? reason : null, sessionVersion: { increment: 1 } } });
  await audit({ actorId, action: suspend ? "user.suspended" : "user.reinstated", target: ["user", id], details: { reason } });
  await sendEmail(user.email, suspend ? statementOfReasons("your account", reason) : { locale: "en", subject: "Your account is open again", heading: "You can log in again", paragraphs: ["We lifted the suspension. Thank you for your patience."] });
}

export async function hideReview(id: string, hide: boolean, actorId: string): Promise<void> {
  if (!(await db.review.count({ where: { id } }))) throw new UserError("This review no longer exists.");
  const review = await db.review.update({ where: { id }, data: { hiddenAt: hide ? new Date() : null } });
  await refreshSellerStanding(review.sellerId);
  await audit({ actorId, action: hide ? "review.hidden" : "review.shown", target: ["review", id] });
}
