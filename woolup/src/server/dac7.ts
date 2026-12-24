import { countryName } from "@/lib/countries";
import { db } from "./db";
import { toCsv } from "./preregistration";
import { readSecret } from "./sellers";

/** Sellers of goods below both limits are "excluded" under Directive (EU) 2021/514. */
const EXCLUDED = { sales: 30, cents: 200_000 };

export type Dac7Row = Awaited<ReturnType<typeof dac7Report>>[number];

/** What the platform would report per maker for one calendar year, split by quarter of payment. */
export async function dac7Report(year: number) {
  const from = new Date(Date.UTC(year, 0, 1));
  const to = new Date(Date.UTC(year + 1, 0, 1));
  const orders = await db.sellerOrder.findMany({
    where: { order: { status: "PAID", paidAt: { gte: from, lt: to } }, seller: { user: { isDemo: false } } },
    include: { order: { select: { paidAt: true } }, seller: { include: { legal: true } } },
  });
  const rows = new Map<string, { seller: (typeof orders)[number]["seller"]; quarters: { sales: number; cents: number; fees: number }[] }>();
  for (const o of orders) {
    const gross = o.itemsCents + o.shippingCents - o.refundedCents;
    // Fully refunded orders brought the maker nothing.
    if (gross <= 0) continue;
    const row = rows.get(o.sellerId) ?? { seller: o.seller, quarters: [0, 1, 2, 3].map(() => ({ sales: 0, cents: 0, fees: 0 })) };
    const quarter = row.quarters[Math.floor(o.order.paidAt!.getUTCMonth() / 3)]!;
    quarter.sales += 1;
    quarter.cents += gross - o.commissionCents;
    quarter.fees += o.commissionCents;
    rows.set(o.sellerId, row);
  }
  return [...rows.values()].map(({ seller, quarters }) => {
    const sales = quarters.reduce((s, q) => s + q.sales, 0);
    const cents = quarters.reduce((s, q) => s + q.cents, 0);
    const { legal } = seller;
    const missing = [!legal && "legal details", legal && !legal.tinEnc && "tax number", legal && seller.sellerType === "PRIVATE" && !legal.birthDateEnc && "birth date"].filter((m): m is string => !!m);
    return { seller, quarters, sales, cents, reportable: sales >= EXCLUDED.sales || cents > EXCLUDED.cents, missing };
  }).sort((a, b) => b.cents - a.cents);
}

export async function dac7Csv(year: number): Promise<string> {
  const euros = (cents: number) => (cents / 100).toFixed(2);
  const rows = (await dac7Report(year)).filter((r) => r.reportable);
  return toCsv([
    ["Shop", "Type", "Legal name", "Address", "Postal code", "City", "Country", "Tax number", "Tax number country", "VAT number", "Registration number", "Birth date", "Stripe account", ...[1, 2, 3, 4].flatMap((q) => [`Q${q} sales`, `Q${q} paid to maker (EUR)`, `Q${q} fees (EUR)`])],
    ...rows.map(({ seller: s, quarters }) => [
      s.shopName, s.sellerType, s.legal?.legalName, [s.legal?.addressLine1, s.legal?.addressLine2].filter(Boolean).join(", "), s.legal?.postalCode, s.legal?.city, s.legal && countryName(s.legal.country),
      readSecret(s.legal?.tinEnc), s.legal?.tinCountry, s.legal?.vatId, s.legal?.registrationNumber, readSecret(s.legal?.birthDateEnc), s.stripeAccountId,
      ...quarters.flatMap((q) => [q.sales, euros(q.cents), euros(q.fees)]),
    ]),
  ]);
}
