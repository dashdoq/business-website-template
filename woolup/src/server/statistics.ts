import { Prisma } from "@/generated/prisma/client";
import { DAY, startOfUtcDay } from "@/lib/dates";
import { db } from "./db";

export type Bucket = { day: Date; value: number };
export const PERIODS = [30, 90, 365] as const;
export const readPeriod = (value: unknown): number => PERIODS.find((p) => String(p) === value) ?? 30;

/** Days for a month, weeks for a quarter, 30-day blocks for a year: never more bars than fit. */
const widthOf = (period: number) => (period <= 30 ? 1 : period <= 90 ? 7 : 30);

/** Fills days without activity with zero and groups them into bars. The last bar ends today. */
export function bucketize(rows: Bucket[], period: number, today = startOfUtcDay()): Bucket[] {
  const width = widthOf(period);
  const count = Math.ceil(period / width);
  const start = today.getTime() - (count * width - 1) * DAY;
  const buckets = Array.from({ length: count }, (_, i) => ({ day: new Date(start + i * width * DAY), value: 0 }));
  for (const row of rows) {
    const bucket = buckets[Math.floor((row.day.getTime() - start) / (width * DAY))];
    if (bucket) bucket.value += row.value;
  }
  return buckets;
}

const since = (period: number) => new Date(startOfUtcDay().getTime() - (period - 1) * DAY);
const toBuckets = (rows: { day: Date; value: bigint | number }[], period: number) => bucketize(rows.map((r) => ({ day: r.day, value: Number(r.value) })), period);

export async function salesByDay(period: number, sellerId?: string) {
  const mine = sellerId ? Prisma.sql`AND so."sellerId" = ${sellerId}` : Prisma.empty;
  const rows = await db.$queryRaw<{ day: Date; value: bigint }[]>`
    SELECT date_trunc('day', o."paidAt") AS day, SUM(so."itemsCents" + so."shippingCents" - so."refundedCents") AS value
    FROM "SellerOrder" so JOIN "Order" o ON o."id" = so."orderId"
    WHERE o."status" = 'PAID' AND o."paidAt" >= ${since(period)} ${mine}
    GROUP BY 1`;
  return toBuckets(rows, period);
}

export async function viewsByDay(period: number, sellerId: string) {
  const rows = await db.$queryRaw<{ day: Date; value: bigint }[]>`
    SELECT v."day" AS day, SUM(v."count") AS value
    FROM "ProductViewDaily" v JOIN "Product" p ON p."id" = v."productId"
    WHERE p."sellerId" = ${sellerId} AND v."day" >= ${since(period)}
    GROUP BY 1`;
  return toBuckets(rows, period);
}

export async function registrationsByDay(period: number) {
  const rows = await db.$queryRaw<{ day: Date; value: bigint }[]>`
    SELECT date_trunc('day', "confirmedAt") AS day, COUNT(*) AS value
    FROM "PreRegistration" WHERE "confirmedAt" >= ${since(period)} GROUP BY 1`;
  return toBuckets(rows, period);
}

export const bucketLabel = (day: Date, locale: string) =>
  new Intl.DateTimeFormat(locale === "en" ? "en-GB" : locale, { day: "numeric", month: "short", timeZone: "UTC" }).format(day);
