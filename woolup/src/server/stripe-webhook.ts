import type Stripe from "stripe";
import StripeSdk from "stripe";
import { daysFromNow } from "@/lib/dates";
import { expireOrder, markOrderPaid } from "./checkout";
import { db } from "./db";
import { releaseDuePayouts } from "./orders";
import { accountStatus, stripe } from "./payments";

/** Stripe signs events of your own account and of the makers' accounts with different secrets. Returns null when none fits. */
export function verifyStripeEvent(body: string, signature: string, secrets: string): Stripe.Event | null {
  for (const secret of secrets.split(",").map((s) => s.trim()).filter(Boolean)) {
    try {
      return StripeSdk.webhooks.constructEvent(body, signature, secret);
    } catch {
      // Try the next one.
    }
  }
  return null;
}

const idOf = (value: string | { id: string } | null | undefined) => (typeof value === "string" ? value : value?.id);

/**
 * Handles one verified event. Every handler is idempotent, and the event is recorded only
 * after it succeeded, so Stripe's retries repair a failure halfway.
 */
export async function handleStripeEvent(event: Stripe.Event): Promise<void> {
  if (await db.stripeEvent.findUnique({ where: { id: event.id } })) return;

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const session = event.data.object;
      const orderId = session.metadata?.orderId;
      if (!orderId) break;
      if (session.payment_status !== "paid") {
        // A bank debit that settles in a few days: keep the pieces for this buyer.
        await db.order.updateMany({ where: { id: orderId, status: "PENDING_PAYMENT" }, data: { reservedUntil: daysFromNow(14) } });
        break;
      }
      const paymentIntentId = idOf(session.payment_intent);
      const intent = paymentIntentId ? await stripe().paymentIntents.retrieve(paymentIntentId) : null;
      await markOrderPaid(orderId, { paymentIntentId, chargeId: idOf(intent?.latest_charge) });
      break;
    }
    case "checkout.session.expired":
    case "checkout.session.async_payment_failed": {
      const orderId = event.data.object.metadata?.orderId;
      if (orderId) await expireOrder(orderId);
      break;
    }
    case "account.updated": {
      const account = event.data.object;
      const { detailsSubmitted, payoutsEnabled } = accountStatus(account);
      const seller = await db.sellerProfile.findUnique({ where: { stripeAccountId: account.id }, select: { id: true } });
      if (!seller) break;
      await db.sellerProfile.update({ where: { id: seller.id }, data: { stripeDetailsSubmitted: detailsSubmitted, stripePayoutsEnabled: payoutsEnabled } });
      if (payoutsEnabled) await releaseDuePayouts(seller.id);
      break;
    }
  }
  await db.stripeEvent.createMany({ data: [{ id: event.id, type: event.type }], skipDuplicates: true });
}
