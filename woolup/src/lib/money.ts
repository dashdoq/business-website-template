export function formatMoney(cents: number, locale = "en"): string {
  // Plain "en" resolves to US conventions; the site uses European English.
  return new Intl.NumberFormat(locale === "en" ? "en-IE" : locale, { style: "currency", currency: "EUR" }).format(
    cents / 100,
  );
}

/** Accepts "48", "48.5", "48,50" and "1.250,00". Returns null when it is not an amount. */
export function parseEuros(input: string): number | null {
  const parts = input.replace(/[€\s]/g, "").match(/^(\d+|\d{1,3}(?:[.,]\d{3})+)(?:[.,](\d{1,2}))?$/);
  if (!parts) return null;
  return Number(parts[1]!.replace(/[.,]/g, "")) * 100 + Number((parts[2] ?? "").padEnd(2, "0"));
}

export const centsToInput = (cents: number) => (cents / 100).toFixed(2);

/** Commission is charged on items and shipping, rounded half up to a whole cent. */
export const commissionFor = (amountCents: number, bps: number) => Math.round((amountCents * bps) / 10_000);
