import type { BadgeType } from "@/generated/prisma/client";
import type { BadgeRules } from "@/lib/badges";
import { db } from "./db";
import { getSettings } from "./settings";

export type Standing = { isFounding: boolean; verified: boolean; ratingAverage: number; ratingCount: number; salesCount: number };

/** The whole rule book, in one pure function. */
export function earnedBadges(s: Standing, rules: BadgeRules): Set<BadgeType> {
  const earned = new Set<BadgeType>(["WOOLUP_MAKER"]);
  if (s.isFounding) earned.add("FOUNDING_MAKER");
  if (s.verified) earned.add("VERIFIED_MAKER");
  if (s.ratingCount >= rules.topRatedMinReviews && s.ratingAverage >= rules.topRatedMinAverage) earned.add("TOP_RATED_MAKER");
  if (s.salesCount >= rules.experiencedMinSales) earned.add("EXPERIENCED_MAKER");
  return earned;
}

/** Recounts ratings and sales from the source tables, then awards or removes badges. */
export async function refreshSellerStanding(sellerId: string): Promise<void> {
  const [ratings, sales, approved, seller, { badges: rules }] = await Promise.all([
    db.review.aggregate({ where: { sellerId, hiddenAt: null }, _avg: { rating: true }, _count: true }),
    db.sellerOrder.count({ where: { sellerId, status: "COMPLETED" } }),
    db.verificationRequest.count({ where: { sellerId, status: "APPROVED" } }),
    db.sellerProfile.findUniqueOrThrow({ where: { id: sellerId }, include: { badges: true } }),
    getSettings(),
  ]);
  const standing: Standing = {
    isFounding: seller.isFounding,
    verified: approved > 0,
    ratingAverage: ratings._avg.rating ?? 0,
    ratingCount: ratings._count,
    salesCount: sales,
  };
  const earned = earnedBadges(standing, rules);

  await db.$transaction(async (tx) => {
    await tx.sellerProfile.update({ where: { id: sellerId }, data: { ratingAverage: standing.ratingAverage, ratingCount: standing.ratingCount, salesCount: sales } });
    // Decisions by an administrator stand: `skipDuplicates` leaves a revoked row alone and
    // only automatic badges are ever taken away again.
    await tx.sellerBadge.createMany({ data: [...earned].map((type) => ({ sellerId, type })), skipDuplicates: true });
    await tx.sellerBadge.deleteMany({ where: { sellerId, source: "AUTOMATIC", revokedAt: null, type: { notIn: [...earned] } } });
  });
}
