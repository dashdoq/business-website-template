/** ISO 3166-1 alpha-2 codes of the 27 EU member states. */
export const EU_COUNTRIES = [
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI",
  "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU",
  "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE",
] as const;

export type CountryCode = (typeof EU_COUNTRIES)[number];

export const isEuCountry = (value: unknown): value is CountryCode =>
  typeof value === "string" && (EU_COUNTRIES as readonly string[]).includes(value);

export function countryName(code: string, locale = "en"): string {
  return new Intl.DisplayNames([locale], { type: "region" }).of(code) ?? code;
}

export function countryOptions(locale = "en"): { value: CountryCode; label: string }[] {
  return EU_COUNTRIES.map((value) => ({ value, label: countryName(value, locale) })).sort((a, b) =>
    a.label.localeCompare(b.label, locale),
  );
}
