/** Fixed time zone so server and browser render the same text. */
const TIME_ZONE = "Europe/Brussels";

export function formatDate(value: Date, locale = "en", withTime = false): string {
  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: TIME_ZONE,
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(value);
}

export const DAY = 24 * 60 * 60 * 1000;
export const MINUTE = 60 * 1000;
export const daysFromNow = (days: number) => new Date(Date.now() + days * DAY);
export const minutesFromNow = (minutes: number) => new Date(Date.now() + minutes * MINUTE);
export const startOfUtcDay = (value = new Date()) =>
  new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));
