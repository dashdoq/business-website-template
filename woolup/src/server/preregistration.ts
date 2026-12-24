import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { translatorFor } from "@/i18n/server";
import { DEFAULT_CATEGORIES } from "@/lib/catalog";
import { countryName } from "@/lib/countries";
import { DAY, daysFromNow } from "@/lib/dates";
import { env } from "@/lib/env";
import { UserError, msg } from "@/lib/errors";
import { checkbox, countryField, emailField, linkField, mustAccept, optionalText, requiredText } from "@/lib/fields";
import { audit } from "./audit";
import { createToken, hashToken, sign, signatureMatches } from "./crypto";
import { db, isUniqueViolation } from "./db";
import { sendEmail } from "./email";

/** Update together with the privacy page, so we can prove which text people agreed to. */
export const PRIVACY_VERSION = "2026-12";
export const INVITE_DAYS = 30;

const categorySlugs = DEFAULT_CATEGORIES.map((c) => c.slug) as [string, ...string[]];

export const preRegistrationSchema = z.object({
  firstName: requiredText(msg("Enter your first name."), 60),
  email: emailField,
  country: countryField,
  products: z.array(z.enum(categorySlugs)).default([]).refine((v) => v.length > 0, msg("Choose at least one thing you knit.")),
  link: linkField,
  introduction: optionalText(1000),
  privacy: mustAccept(msg("Confirm that you have read the privacy policy.")),
  marketing: checkbox,
});
export type PreRegistrationInput = z.output<typeof preRegistrationSchema>;

/**
 * Registers a maker. The outcome is identical for new and known addresses: the page must
 * not reveal who is on the list, so people who are already on it are told by email.
 */
export async function register(input: PreRegistrationInput, locale: string): Promise<void> {
  const existing = await db.preRegistration.findUnique({ where: { email: input.email } });
  if (existing && existing.status !== "PENDING") {
    await sendAlreadyRegistered(existing.email, existing.firstName, existing.id, locale);
    return;
  }

  const { token, hash } = createToken();
  const now = new Date();
  const fields = {
    firstName: input.firstName,
    country: input.country,
    products: input.products,
    link: input.link,
    introduction: input.introduction,
    locale,
    status: "PENDING" as const,
    privacyAcceptedAt: now,
    privacyVersion: PRIVACY_VERSION,
    marketingConsentAt: input.marketing ? now : null,
    marketingConsentWithdrawnAt: null,
    confirmTokenHash: hash,
  };
  try {
    await db.preRegistration.upsert({
      where: { email: input.email },
      create: { email: input.email, ...fields },
      update: fields,
    });
  } catch (error) {
    // Two submissions of the same address at the same moment: the first one won.
    if (isUniqueViolation(error)) return;
    throw error;
  }

  const { t } = translatorFor(locale);
  await sendEmail(input.email, {
    locale,
    subject: t("Confirm your place as a founding maker"),
    heading: t("Hello {name}, one last step", { name: input.firstName }),
    paragraphs: [
      t("Confirm your email address and your place among woolup's founding makers is saved."),
      t("The link works for 7 days. If you didn't register, you can ignore this email and we'll delete your details."),
    ],
    button: { label: t("Confirm my email address"), url: `${env().APP_URL}/join/confirm?token=${token}` },
    footer: t("You received this email because this address was used to register as a maker on woolup."),
  });
}

async function sendAlreadyRegistered(email: string, name: string, id: string, locale: string) {
  const { t } = translatorFor(locale);
  await sendEmail(email, {
    locale,
    subject: t("You're already on the list"),
    heading: t("Good news, {name}: you're already registered", { name }),
    paragraphs: [
      t("Someone, probably you, just registered this address again. Your original registration is still in place, so there is nothing you need to do."),
      t("We'll write to you when it's time to open your shop."),
    ],
    button: { label: t("Manage my registration"), url: manageUrl(id) },
  });
}

/** Signed rather than stored: the link keeps working for as long as the registration exists. */
export const manageUrl = (id: string) => `${env().APP_URL}/join/manage?id=${id}&key=${sign("manage", id)}`;

export async function confirm(token: string) {
  const registration = await db.preRegistration.findUnique({ where: { confirmTokenHash: hashToken(token) } });
  if (!registration) return null;
  if (registration.status !== "PENDING") return registration;
  if (Date.now() - registration.updatedAt.getTime() > 7 * DAY) return null;

  // Conditional update so a double click sends one welcome email, not two.
  const { count } = await db.preRegistration.updateMany({
    where: { id: registration.id, status: "PENDING" },
    data: { status: "CONFIRMED", confirmedAt: new Date() },
  });
  if (count) {
    const { t } = translatorFor(registration.locale);
    await sendEmail(registration.email, {
      locale: registration.locale,
      subject: t("Welcome, founding maker"),
      heading: t("Welcome to woolup, {name}", { name: registration.firstName }),
      paragraphs: [
        t("Your email address is confirmed and your registration is complete. You are one of our founding makers."),
        t("What happens next: before the marketplace opens we'll send you a personal invitation to set up your shop. Your Founding Maker badge will be waiting there."),
        t("Until then, keep knitting. Good photos of pieces you're proud of, taken in daylight, are the best preparation."),
      ],
      button: { label: t("Manage my registration"), url: manageUrl(registration.id) },
      footer: t("Changed your mind? You can remove your registration at any time with the button above."),
    });
  }
  return registration;
}

export async function findManaged(id: string, key: string) {
  if (!id || !key || !signatureMatches("manage", id, key)) return null;
  return db.preRegistration.findUnique({ where: { id } });
}

export async function setMarketingConsent(id: string, key: string, consent: boolean) {
  if (!(await findManaged(id, key))) throw new UserError("This link is no longer valid.");
  await db.preRegistration.update({
    where: { id },
    data: consent
      ? { marketingConsentAt: new Date(), marketingConsentWithdrawnAt: null }
      : { marketingConsentAt: null, marketingConsentWithdrawnAt: new Date() },
  });
}

/** Erases the registration. Nothing is kept, so the person can register again later. */
export async function withdraw(id: string, key: string) {
  if (!(await findManaged(id, key))) throw new UserError("This link is no longer valid.");
  await db.preRegistration.delete({ where: { id } });
  await audit({ action: "preregistration.withdrawn", target: ["preRegistration", id] });
}

// ───────────────────────── Administration ─────────────────────────

export type PreRegistrationFilter = { status?: string; country?: string; q?: string };

export function filterWhere({ status, country, q }: PreRegistrationFilter): Prisma.PreRegistrationWhereInput {
  const statuses = ["PENDING", "CONFIRMED", "INVITED", "ACTIVATED"] as const;
  return {
    status: statuses.find((s) => s === status),
    country: country || undefined,
    ...(q
      ? { OR: [{ email: { contains: q, mode: "insensitive" } }, { firstName: { contains: q, mode: "insensitive" } }] }
      : {}),
  };
}

/** Prevents spreadsheet programs from running a cell that starts like a formula. */
export function csvCell(value: unknown): string {
  let text = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export const toCsv = (rows: unknown[][]) => `\uFEFF${rows.map((r) => r.map(csvCell).join(",")).join("\r\n")}\r\n`;

export async function exportCsv(filter: PreRegistrationFilter): Promise<string> {
  const rows = await db.preRegistration.findMany({ where: filterWhere(filter), orderBy: { createdAt: "asc" } });
  return toCsv([
    ["First name", "Email", "Country code", "Country", "Knits", "Link", "Introduction", "Status", "Registered at", "Confirmed at", "Marketing consent at", "Privacy version"],
    ...rows.map((r) => [
      r.firstName, r.email, r.country, countryName(r.country), r.products.join("; "), r.link, r.introduction, r.status,
      r.createdAt.toISOString(), r.confirmedAt?.toISOString(), r.marketingConsentAt?.toISOString(), r.privacyVersion,
    ]),
  ]);
}

/** Sends (or re-sends) personal invitations to confirmed makers. Returns how many went out. */
export async function invite(ids: string[] | "all-confirmed", actorId: string): Promise<number> {
  const list = await db.preRegistration.findMany({
    where:
      ids === "all-confirmed"
        ? { status: "CONFIRMED" }
        : { id: { in: ids }, status: { in: ["CONFIRMED", "INVITED"] } },
  });
  let sent = 0;
  for (const registration of list) {
    const { token, hash } = createToken();
    await db.preRegistration.update({
      where: { id: registration.id },
      data: { status: "INVITED", inviteTokenHash: hash, invitedAt: new Date(), inviteExpiresAt: daysFromNow(INVITE_DAYS) },
    });
    const { t } = translatorFor(registration.locale);
    const delivered = await sendEmail(registration.email, {
      locale: registration.locale,
      subject: t("Your woolup shop is ready to open"),
      heading: t("{name}, it's time to open your shop", { name: registration.firstName }),
      paragraphs: [
        t("You were one of the first makers to join us. Now you can set up your shop and add your first pieces."),
        t("Your Founding Maker badge is added as soon as you activate your account. This personal link works for {days} days.", { days: INVITE_DAYS }),
      ],
      button: { label: t("Activate my shop"), url: `${env().APP_URL}/activate?token=${token}` },
      footer: t("The link is personal. Please don't forward this email."),
    });
    if (delivered) sent += 1;
  }
  await audit({ actorId, action: "preregistration.invited", details: { count: sent } });
  return sent;
}

export async function findInvitation(token: string) {
  if (!token) return null;
  const registration = await db.preRegistration.findUnique({ where: { inviteTokenHash: hashToken(token) } });
  if (!registration || registration.status !== "INVITED") return null;
  if (!registration.inviteExpiresAt || registration.inviteExpiresAt < new Date()) return null;
  return registration;
}
