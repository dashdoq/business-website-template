import { z } from "zod";
import { translatorFor } from "@/i18n/server";
import { daysFromNow, minutesFromNow } from "@/lib/dates";
import { env } from "@/lib/env";
import { UserError, msg } from "@/lib/errors";
import { countryField, mustAccept, optionalText, requiredText } from "@/lib/fields";
import { commissionFor, formatMoney } from "@/lib/money";
import type { CurrentUser } from "./auth";
import { cartInclude, groupBySeller, lineProblem } from "./cart";
import { createOrderNumber } from "./crypto";
import { db, type Tx } from "./db";
import { sendEmail } from "./email";
import { closeCheckoutSession, createCheckoutSession, paymentProvider, refundPayment, type Payment } from "./payments";
import { getSettings } from "./settings";

/** Stripe's minimum session lifetime is 30 minutes; one more avoids rounding trouble. */
const HOLD_MINUTES = 31;

export const addressSchema = z.object({
  name: requiredText(msg("Enter the name for the parcel."), 100),
  line1: requiredText(msg("Enter a street and house number."), 120),
  line2: optionalText(120),
  postalCode: requiredText(msg("Enter a postal code."), 16),
  city: requiredText(msg("Enter a town or city."), 80),
  country: countryField,
  terms: mustAccept(msg("Accept the terms to place your order.")),
  /** What the button said, in cents. */
  total: z.coerce.number().int().optional(),
});
export type Address = z.output<typeof addressSchema>;

/** Recalculates the sold-out flag. Must run in the same transaction as any stock change. */
export async function syncStock(productIds: string[], tx: Tx): Promise<void> {
  for (const id of [...new Set(productIds)].sort()) {
    await tx.$executeRaw`
      UPDATE "Product" SET "inStock" = EXISTS (
        SELECT 1 FROM "ProductVariant" v WHERE v."productId" = "Product"."id" AND v."quantity" > 0
      ) WHERE "id" = ${id}`;
  }
}

/**
 * Turns the cart into an order and holds the stock while the buyer pays.
 *
 * The hold is one conditional UPDATE per size ("subtract if enough is left"). PostgreSQL
 * serialises those on the row, so of two people wanting the last piece exactly one succeeds.
 */
export async function placeOrder(user: CurrentUser, address: Address, locale: string): Promise<{ number: string; url: string }> {
  const provider = paymentProvider();
  await releaseOpenOrders(user.id);
  const { commerce } = await getSettings();

  const order = await db.$transaction(async (tx) => {
    const cart = await tx.cart.findFirst({ where: { userId: user.id }, include: cartInclude, orderBy: { updatedAt: "desc" } });
    if (!cart?.items.length) throw new UserError("Your cart is empty.");

    // The cart shows the reason next to each piece.
    if (cart.items.some(lineProblem)) throw new UserError("Something in your cart can't be ordered anymore. Open your cart to see what changed.");
    if (cart.items.some((l) => l.variant.product.seller.userId === user.id)) throw new UserError("You can't buy from your own shop.");

    const groups = groupBySeller(cart.items, address.country);
    const unreachable = groups.find((g) => !g.shipping);
    if (unreachable) {
      throw new UserError("{shop} doesn't send to this country. Remove their pieces or choose another address.", { shop: unreachable.seller.shopName }, "country");
    }

    // A fixed order prevents two checkouts from waiting on each other's rows.
    for (const line of [...cart.items].sort((a, b) => a.variantId.localeCompare(b.variantId))) {
      const { count } = await tx.productVariant.updateMany({
        where: { id: line.variantId, quantity: { gte: line.quantity }, product: { status: "PUBLISHED" } },
        data: { quantity: { decrement: line.quantity } },
      });
      if (count !== 1) throw new UserError("Someone else just bought “{title}”. Remove it from your cart to continue.", { title: line.variant.product.title });
    }
    await syncStock(cart.items.map((l) => l.variant.productId), tx);

    const itemsCents = groups.reduce((sum, g) => sum + g.itemsCents, 0);
    const shippingCents = groups.reduce((sum, g) => sum + g.shipping!.cents, 0);
    if (address.total !== undefined && address.total !== itemsCents + shippingCents) {
      throw new UserError("A price changed while you were ordering. Reload the page to see the new total before you pay.");
    }
    return tx.order.create({
      data: {
        number: createOrderNumber(),
        buyerId: user.id,
        email: user.email,
        provider,
        itemsCents,
        shippingCents,
        totalCents: itemsCents + shippingCents,
        shipName: address.name,
        shipLine1: address.line1,
        shipLine2: address.line2,
        shipPostalCode: address.postalCode,
        shipCity: address.city,
        shipCountry: address.country,
        reservedUntil: minutesFromNow(HOLD_MINUTES),
        sellerOrders: {
          create: groups.map((g) => ({
            sellerId: g.seller.id,
            sellerType: g.seller.sellerType,
            itemsCents: g.itemsCents,
            shippingCents: g.shipping!.cents,
            commissionBps: commerce.commissionBps,
            commissionCents: commissionFor(g.itemsCents + g.shipping!.cents, commerce.commissionBps),
            minDeliveryDays: g.shipping!.minDays,
            maxDeliveryDays: g.shipping!.maxDays,
            items: {
              create: g.lines.map((l) => ({
                productId: l.variant.productId,
                variantId: l.variantId,
                title: l.variant.product.title,
                size: l.variant.size,
                imageKey: l.variant.product.images[0]?.key,
                unitCents: l.variant.product.priceCents,
                quantity: l.quantity,
              })),
            },
          })),
        },
      },
      include: { sellerOrders: { include: { items: true, seller: { select: { shopName: true } } } } },
    });
  });

  if (provider === "SIMULATED") return { number: order.number, url: `/checkout/simulate?order=${order.number}` };

  try {
    const { t } = translatorFor(locale);
    const session = await createCheckoutSession({
      orderId: order.id,
      orderNumber: order.number,
      email: user.email,
      expiresAt: order.reservedUntil,
      locale,
      lines: order.sellerOrders.flatMap((so) => [
        ...so.items.map((i) => ({ name: `${i.title} (${i.size})`, unitCents: i.unitCents, quantity: i.quantity })),
        { name: t("Delivery from {shop}", { shop: so.seller.shopName }), unitCents: so.shippingCents, quantity: 1 },
      ]),
    });
    await db.order.update({ where: { id: order.id }, data: { stripeSessionId: session.id } });
    return { number: order.number, url: session.url };
  } catch (error) {
    console.error("[checkout] Could not create a payment session:", error instanceof Error ? error.message : error);
    await expireOrder(order.id);
    throw new UserError("We couldn't reach our payment provider. Nothing was charged and your cart is saved. Try again in a moment.");
  }
}

/** Gives held stock back. Safe to call repeatedly and at the same time as a payment. */
export async function expireOrder(orderId: string): Promise<boolean> {
  return db.$transaction(async (tx) => {
    const { count } = await tx.order.updateMany({ where: { id: orderId, status: "PENDING_PAYMENT" }, data: { status: "EXPIRED" } });
    if (!count) return false;
    await tx.sellerOrder.updateMany({ where: { orderId }, data: { status: "CANCELLED", payoutStatus: "CANCELLED" } });
    await restock({ sellerOrder: { orderId } }, tx);
    return true;
  });
}

export async function restock(where: { sellerOrder: { orderId: string } } | { sellerOrderId: string }, tx: Tx): Promise<void> {
  const items = await tx.orderItem.findMany({ where });
  for (const item of items) {
    if (item.variantId) await tx.productVariant.updateMany({ where: { id: item.variantId }, data: { quantity: { increment: item.quantity } } });
  }
  await syncStock(items.flatMap((i) => i.productId ?? []), tx);
}

/**
 * Releases one unpaid order, unless the buyer turns out to have paid in the meantime. A payment
 * whose notification never reached us is booked here after all.
 */
export async function abandonOrder(order: { id: string; stripeSessionId: string | null }): Promise<boolean> {
  if (order.stripeSessionId) {
    const session = await closeCheckoutSession(order.stripeSessionId);
    if (!session.closed) {
      if (session.payment) await markOrderPaid(order.id, session.payment);
      return false;
    }
  }
  return expireOrder(order.id);
}

/** A bank debit that takes days to settle: the pieces stay with this buyer and leave their cart. */
export async function awaitSlowPayment(orderId: string): Promise<void> {
  const { count } = await db.order.updateMany({ where: { id: orderId, status: "PENDING_PAYMENT" }, data: { reservedUntil: daysFromNow(14) } });
  if (count) await emptyCart(orderId, db);
}

async function emptyCart(orderId: string, tx: Tx): Promise<void> {
  const { buyerId, sellerOrders } = await tx.order.findUniqueOrThrow({ where: { id: orderId }, include: { sellerOrders: { include: { items: true } } } });
  if (!buyerId) return;
  const bought = sellerOrders.flatMap((so) => so.items.flatMap((i) => i.variantId ?? []));
  await tx.cartItem.deleteMany({ where: { cart: { userId: buyerId }, variantId: { in: bought } } });
}

async function releaseOpenOrders(buyerId: string) {
  // A longer hold means that a slow payment is on its way; that order stands on its own.
  const open = await db.order.findMany({ where: { buyerId, status: "PENDING_PAYMENT", reservedUntil: { lt: minutesFromNow(HOLD_MINUTES + 1) } }, select: { id: true, stripeSessionId: true } });
  for (const order of open) {
    if (!(await abandonOrder(order))) {
      throw new UserError("Your previous payment is still being processed. Check My orders in a minute before trying again.");
    }
  }
}

/** Called by the payment webhook, and by the simulator during development. */
export async function markOrderPaid(orderId: string, payment: Payment = {}): Promise<void> {
  const paid = await db.$transaction(async (tx) => {
    const { count } = await tx.order.updateMany({
      where: { id: orderId, status: "PENDING_PAYMENT" },
      data: { status: "PAID", paidAt: new Date(), stripePaymentIntentId: payment.paymentIntentId, stripeChargeId: payment.chargeId },
    });
    if (!count) return null;
    const order = await tx.order.findUniqueOrThrow({
      where: { id: orderId },
      include: { buyer: true, sellerOrders: { include: { items: true, seller: { include: { user: true } } } } },
    });
    await tx.sellerOrder.updateMany({ where: { orderId }, data: { status: "NEW", payoutStatus: "ON_HOLD" } });
    for (const so of order.sellerOrders) {
      const gross = so.itemsCents + so.shippingCents;
      await tx.orderEvent.create({ data: { sellerOrderId: so.id, type: "PAID" } });
      await tx.transaction.createMany({
        data: [
          { sellerId: so.sellerId, sellerOrderId: so.id, type: "SALE", amountCents: gross, externalId: payment.paymentIntentId },
          { sellerId: so.sellerId, sellerOrderId: so.id, type: "COMMISSION", amountCents: -so.commissionCents },
        ],
      });
      for (const item of so.items) {
        if (item.productId) await tx.product.updateMany({ where: { id: item.productId }, data: { soldCount: { increment: item.quantity } } });
      }
    }
    await emptyCart(orderId, tx);
    return order;
  });

  if (!paid) return refundLatePayment(orderId, payment.paymentIntentId);

  const { t } = translatorFor(paid.buyer?.locale ?? "en");
  await sendEmail(paid.email, {
    locale: paid.buyer?.locale ?? "en",
    subject: t("Your order {number} is confirmed", { number: paid.number }),
    heading: t("Thank you, {name}", { name: paid.buyer?.name ?? paid.shipName }),
    paragraphs: [
      t("Your payment of {total} arrived and the makers have been told.", { total: formatMoney(paid.totalCents, paid.buyer?.locale) }),
      ...paid.sellerOrders.map((so) => {
        const status = so.sellerType === "TRADER" ? t("professional trader") : t("private seller");
        return `${so.seller.shopName} (${status})\n${so.items.map((i) => `${i.quantity} × ${i.title}, ${i.size}: ${formatMoney(i.unitCents * i.quantity, paid.buyer?.locale)}`).join("\n")}\n${t("Delivery")}: ${formatMoney(so.shippingCents, paid.buyer?.locale)}`;
      }),
      `${t("Delivery address")}:\n${[paid.shipName, paid.shipLine1, paid.shipLine2, `${paid.shipPostalCode} ${paid.shipCity}`].filter(Boolean).join("\n")}`,
      t("If you bought from a professional trader you can change your mind within 14 days of receiving your order, except for pieces made to your specifications. How that works is explained at {url}.", { url: `${env().APP_URL}/withdrawal` }),
    ],
    button: { label: t("Follow my order"), url: `${env().APP_URL}/account/orders/${paid.number}` },
  });
  for (const so of paid.sellerOrders) {
    const s = translatorFor(so.seller.user.locale).t;
    await sendEmail(so.seller.user.email, {
      locale: so.seller.user.locale,
      subject: s("You sold something on woolup"),
      heading: s("You have a new order"),
      paragraphs: [so.items.map((i) => `${i.quantity} × ${i.title}, ${i.size}`).join("\n"), s("Everything you need to pack and send it is in your shop.")],
      button: { label: s("Open the order"), url: `${env().APP_URL}/dashboard/orders/${so.id}` },
    });
  }
}

/** The hold had already ended when the money came in. The stock may be gone, so pay it back. */
async function refundLatePayment(orderId: string, paymentIntentId: string | undefined) {
  if (!paymentIntentId) return;
  const order = await db.order.findUnique({ where: { id: orderId }, include: { buyer: { select: { locale: true } } } });
  if (order?.status !== "EXPIRED") return;
  await refundPayment({ paymentIntentId, key: `late-${orderId}` });
  await db.order.update({ where: { id: orderId }, data: { stripePaymentIntentId: paymentIntentId } });
  const { t } = translatorFor(order.buyer?.locale ?? "en");
  await sendEmail(order.email, {
    locale: order.buyer?.locale ?? "en",
    subject: t("We refunded your payment"),
    heading: t("Your payment arrived too late"),
    paragraphs: [t("The time to pay for order {number} had run out, so the pieces were released. We've refunded the full amount. We're sorry about that.", { number: order.number })],
  });
}
