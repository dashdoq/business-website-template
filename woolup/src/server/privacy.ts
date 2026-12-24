import { UserError } from "@/lib/errors";
import { db } from "./db";
import { deleteObject } from "./storage";
import { readSecret } from "./sellers";

const OPEN_ORDER = { in: ["NEW", "IN_PRODUCTION", "SHIPPED"] as ("NEW" | "IN_PRODUCTION" | "SHIPPED")[] };

/** Everything we hold about one person, in a portable format (GDPR articles 15 and 20). */
export async function exportPersonalData(userId: string) {
  const user = await db.user.findUniqueOrThrow({
    where: { id: userId },
    omit: { passwordHash: true, sessionVersion: true },
    include: {
      preRegistration: { omit: { confirmTokenHash: true, inviteTokenHash: true, adminNote: true } },
      orders: { include: { sellerOrders: { include: { items: true, events: true, disputes: true } } } },
      favorites: true,
      wishlists: { include: { items: true } },
      follows: true,
      reviews: true,
      messages: true,
      reports: true,
      seller: { include: { legal: true, badges: true, products: { include: { images: true, variants: true } }, shippingProfiles: { include: { rates: true } }, transactions: true, verifications: true } },
    },
  });
  const newsletter = await db.newsletterSubscriber.findUnique({ where: { email: user.email }, omit: { confirmTokenHash: true } });
  const legal = user.seller?.legal;
  if (legal) {
    const { tinEnc, birthDateEnc, ...rest } = legal;
    Object.assign(user.seller!, { legal: { ...rest, taxNumber: readSecret(tinEnc), birthDate: readSecret(birthDateEnc) } });
  }
  return { exportedAt: new Date().toISOString(), user, newsletter };
}

/**
 * Erases an account. Orders have to stay for tax law, so they are kept without a link to
 * the person; everything else that identifies them is deleted or replaced.
 */
export async function deleteAccount(userId: string): Promise<void> {
  const user = await db.user.findUniqueOrThrow({ where: { id: userId }, include: { seller: { include: { products: { include: { images: true, _count: { select: { orderItems: true } } } }, verifications: true, _count: { select: { sellerOrders: true } } } } } });
  if (user.role === "ADMIN" && (await db.user.count({ where: { role: "ADMIN", deletedAt: null } })) === 1) {
    throw new UserError("You are the only administrator. Make someone else administrator first.");
  }
  const openAsBuyer = await db.sellerOrder.count({ where: { order: { buyerId: userId }, status: OPEN_ORDER } });
  const openAsSeller = user.seller ? await db.sellerOrder.count({ where: { sellerId: user.seller.id, OR: [{ status: OPEN_ORDER }, { payoutStatus: { in: ["READY", "ON_HOLD"] } }] } }) : 0;
  const disputed = await db.dispute.count({ where: { status: { in: ["OPEN", "ESCALATED"] }, sellerOrder: { OR: [{ order: { buyerId: userId } }, { seller: { userId } }] } } });
  if (openAsBuyer + openAsSeller + disputed) throw new UserError("You still have open orders or payments. Delete your account once they are finished.");

  const { seller } = user;
  const files = seller
    ? [seller.avatarKey, seller.coverKey, ...seller.verifications.flatMap((v) => v.evidenceKeys), ...seller.products.filter((p) => !p._count.orderItems).flatMap((p) => p.images.map((i) => i.key))]
    : [];

  await db.$transaction(async (tx) => {
    await tx.$executeRaw`UPDATE "Product" SET "favoriteCount" = GREATEST("favoriteCount" - 1, 0) WHERE "id" IN (SELECT "productId" FROM "Favorite" WHERE "userId" = ${userId})`;
    for (const where of [{ userId }]) {
      await tx.favorite.deleteMany({ where });
      await tx.wishlist.deleteMany({ where });
      await tx.follow.deleteMany({ where });
      await tx.cart.deleteMany({ where });
      await tx.userToken.deleteMany({ where });
    }
    await tx.review.updateMany({ where: { authorId: userId }, data: { authorId: null, authorName: "Former member" } });
    await tx.message.updateMany({ where: { senderId: userId }, data: { body: "[deleted]", senderId: null } });
    await tx.report.updateMany({ where: { reporterId: userId }, data: { reporterId: null, reporterEmail: null } });
    await tx.preRegistration.deleteMany({ where: { OR: [{ activatedUserId: userId }, { email: user.email }] } });
    await tx.newsletterSubscriber.deleteMany({ where: { email: user.email } });
    if (seller) {
      await tx.product.deleteMany({ where: { sellerId: seller.id, orderItems: { none: {} } } });
      await tx.product.updateMany({ where: { sellerId: seller.id }, data: { status: "ARCHIVED", story: null, featuredAt: null } });
      await tx.verificationRequest.deleteMany({ where: { sellerId: seller.id } });
      await tx.follow.deleteMany({ where: { sellerId: seller.id } });
      // Legal details are kept only when there were sales to account for.
      if (!seller._count.sellerOrders) await tx.sellerLegal.deleteMany({ where: { sellerId: seller.id } });
      await tx.sellerProfile.update({
        where: { id: seller.id },
        data: { status: "CLOSED", shopName: "Closed shop", slug: `closed-${seller.id}`, story: null, tagline: null, city: null, avatarKey: null, coverKey: null, featuredAt: null },
      });
    }
    await tx.user.update({
      where: { id: userId },
      data: { email: `deleted-${userId}@invalid`, name: "Former member", passwordHash: null, country: null, marketingConsentAt: null, emailVerifiedAt: null, role: "BUYER", deletedAt: new Date(), sessionVersion: { increment: 1 } },
    });
  });
  for (const key of files) if (key) await deleteObject(key).catch((error) => console.error("[storage]", error));
}
