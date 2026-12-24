import { DAY } from "@/lib/dates";
import { abandonOrder } from "./checkout";
import { db } from "./db";
import { completeOrder, releaseDuePayouts } from "./orders";
import { getSettings } from "./settings";

/** Housekeeping, meant to run every five to ten minutes. Every step can safely run twice. */
export async function runMaintenance() {
  const now = new Date();
  const ago = (days: number) => new Date(now.getTime() - days * DAY);
  const { commerce } = await getSettings();
  const result = { ordersExpired: 0, ordersCompleted: 0, payoutsReleased: 0, errors: 0 };
  const attempt = async (work: () => Promise<unknown>, onSuccess: () => void) => {
    try {
      if ((await work()) !== false) onSuccess();
    } catch (error) {
      result.errors += 1;
      console.error("[maintenance]", error instanceof Error ? error.message : error);
    }
  };

  const unpaid = await db.order.findMany({ where: { status: "PENDING_PAYMENT", reservedUntil: { lt: now } }, take: 200 });
  for (const order of unpaid) await attempt(() => abandonOrder(order), () => (result.ordersExpired += 1));

  const arrived = await db.sellerOrder.findMany({
    where: { status: "SHIPPED", shippedAt: { lt: ago(commerce.autoCompleteDays) }, disputes: { none: { status: { in: ["OPEN", "ESCALATED"] } } } },
    select: { id: true },
    take: 200,
  });
  for (const { id } of arrived) await attempt(() => completeOrder(id, "AUTO_COMPLETED"), () => (result.ordersCompleted += 1));

  await attempt(async () => (result.payoutsReleased = await releaseDuePayouts()), () => undefined);

  // Retention periods promised in the privacy policy.
  await db.$transaction([
    db.rateLimit.deleteMany({ where: { resetAt: { lt: now } } }),
    db.userToken.deleteMany({ where: { expiresAt: { lt: ago(1) } } }),
    db.cart.deleteMany({ where: { userId: null, updatedAt: { lt: ago(30) } } }),
    db.preRegistration.deleteMany({ where: { status: "PENDING", updatedAt: { lt: ago(7) } } }),
    db.preRegistration.deleteMany({ where: { status: { in: ["CONFIRMED", "INVITED"] }, createdAt: { lt: ago(730) } } }),
    db.newsletterSubscriber.deleteMany({ where: { confirmedAt: null, createdAt: { lt: ago(7) } } }),
    db.stripeEvent.deleteMany({ where: { createdAt: { lt: ago(60) } } }),
  ]);
  return result;
}
