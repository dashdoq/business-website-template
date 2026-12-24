import { z } from "zod";
import { isEuCountry, type CountryCode } from "./countries";
import { msg } from "./errors";
import { parseEuros } from "./money";

/** Shared form field validators. Messages are translation sources. */

export const emailField = z
  .string({ error: msg("Enter your email address.") })
  .trim()
  .toLowerCase()
  .max(254, msg("This email address is too long."))
  .pipe(z.email(msg("Enter a complete email address, like name@example.com.")));

export const passwordField = z
  .string({ error: msg("Choose a password.") })
  .min(10, msg("Use at least 10 characters."))
  .max(200, msg("Use at most 200 characters."));

export const countryField = z.custom<CountryCode>(isEuCountry, msg("Choose your country."));

export const requiredText = (message: string, max = 200) =>
  z
    .string({ error: message })
    .trim()
    .min(1, message)
    .max(max, msg("This text is too long."));

export const optionalText = (max = 200) =>
  z
    .string()
    .trim()
    .max(max, msg("This text is too long."))
    .optional()
    .transform((v) => v || null);

export const checkbox = z
  .string()
  .optional()
  .transform((v) => v === "on" || v === "true");

export const mustAccept = (message: string) => z.string({ error: message }).refine((v) => v === "on", message);

export const eurosField = (options: { min?: number; max?: number } = {}) =>
  z.string({ error: msg("Enter an amount in euros, like 48.50.") }).transform((value, ctx) => {
    const cents = parseEuros(value);
    if (cents === null || cents < (options.min ?? 0) || cents > (options.max ?? 1_000_000)) {
      ctx.addIssue({ code: "custom", message: msg("Enter an amount in euros, like 48.50.") });
      return z.NEVER;
    }
    return cents;
  });

export const intField = (min: number, max: number, message: string) =>
  z.coerce.number({ error: message }).int(message).min(min, message).max(max, message);

/** Accepts "@name", "instagram.com/name" or a full address; returns a safe https URL. */
export const linkField = z
  .string()
  .trim()
  .max(300, msg("This link is too long."))
  .optional()
  .transform((value, ctx) => {
    if (!value) return null;
    if (/^@[\w.]{1,30}$/.test(value)) return `https://www.instagram.com/${value.slice(1)}`;
    try {
      const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
      if (/^https?:$/.test(url.protocol) && url.hostname.includes(".") && !url.username) return url.toString();
    } catch {
      // Falls through to the message below.
    }
    ctx.addIssue({ code: "custom", message: msg("Enter a web address or an Instagram name like @yourname.") });
    return z.NEVER;
  });
