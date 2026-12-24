export type Rate = { country: string; firstItemCents: number; extraItemCents: number; minDays: number; maxDays: number };
export type ShippingLine = { quantity: number; rate: Rate | undefined; productionDays: number };
export type ShippingQuote = { cents: number; minDays: number; maxDays: number };

/**
 * Postage for everything one maker sends to one address in one parcel: the most expensive
 * first-item price once, plus the extra-item price for every other piece.
 * Returns null when any piece can't be sent to the destination.
 */
export function quoteShipping(lines: ShippingLine[]): ShippingQuote | null {
  if (!lines.length || lines.some((l) => !l.rate)) return null;
  const rates = lines as (ShippingLine & { rate: Rate })[];
  const lead = rates.reduce((a, b) => (b.rate.firstItemCents > a.rate.firstItemCents ? b : a));
  const extras = rates.reduce((sum, l) => sum + l.rate.extraItemCents * (l === lead ? l.quantity - 1 : l.quantity), 0);
  const production = Math.max(...rates.map((l) => l.productionDays));
  return {
    cents: lead.rate.firstItemCents + extras,
    minDays: production + Math.max(...rates.map((l) => l.rate.minDays)),
    maxDays: production + Math.max(...rates.map((l) => l.rate.maxDays)),
  };
}
