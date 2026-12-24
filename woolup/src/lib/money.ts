export function formatMoney(cents: number, locale = "en"): string {
  // Plain "en" resolves to US conventions; the site uses European English.
  return new Intl.NumberFormat(locale === "en" ? "en-IE" : locale, { style: "currency", currency: "EUR" }).format(
    cents / 100,
  );
}

/** Accepts "48", "48.5", "48,50" and "1.250,00". Returns null when it is not an amount. */
export function parseEuros(input: string): number | null {
  let value = input.replace(/[€\s]/g, "");
  if (!value) return null;
  const decimal = value.match(/[.,](\d{1,2})$/);
  if (decimal) {
    value = `${value.slice(0, decimal.index).replace(/[.,]/g, "")}.${decimal[1]}`;
  } else {
    value = value.replace(/[.,]/g, "");
  }
  if (!/^\d+(\.\d{1,2})?$/.test(value)) return null;
  return Math.round(Number(value) * 100);
}

export const centsToInput = (cents: number) => (cents / 100).toFixed(2);

/** Commission is charged on items and shipping, rounded half up to a whole cent. */
export const commissionFor = (amountCents: number, bps: number) => Math.round((amountCents * bps) / 10_000);
