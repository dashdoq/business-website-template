import { translatorFor } from "@/i18n/server";
import { env } from "@/lib/env";
import { createToken, hashToken, sign, signatureMatches } from "./crypto";
import { db } from "./db";
import { sendEmail } from "./email";
import { toCsv } from "./preregistration";
import { siteUrl } from "./site-url";

export const unsubscribeUrl = (id: string, locale: string) => siteUrl(`/newsletter/unsubscribe?id=${id}&key=${sign("newsletter", id)}`, locale);

export async function requestSubscription(email: string, locale: string): Promise<void> {
  const existing = await db.newsletterSubscriber.findUnique({ where: { email } });
  if (existing?.confirmedAt && !existing.unsubscribedAt) return;
  const { token, hash } = createToken();
  await db.newsletterSubscriber.upsert({
    where: { email },
    create: { email, locale, confirmTokenHash: hash },
    update: { confirmTokenHash: hash, confirmedAt: null, unsubscribedAt: null, locale },
  });
  const { t } = translatorFor(locale);
  await sendEmail(email, {
    locale,
    subject: t("Confirm your subscription"),
    heading: t("Would you like our letters?"),
    paragraphs: [t("Confirm that you want new pieces and maker stories from woolup, about once a month. If this wasn't you, ignore this email and nothing happens.")],
    button: { label: t("Yes, subscribe me"), url: `${env().APP_URL}/newsletter/confirm?token=${token}` },
  });
}

export const findPending = (token: string) =>
  db.newsletterSubscriber.findUnique({ where: { confirmTokenHash: hashToken(token) } });

export async function confirmSubscription(token: string): Promise<boolean> {
  const { count } = await db.newsletterSubscriber.updateMany({
    where: { confirmTokenHash: hashToken(token) },
    data: { confirmedAt: new Date(), confirmTokenHash: null },
  });
  return count > 0;
}

/**
 * Everyone who agreed to hear from us: newsletter subscribers with a confirmed address, members
 * who ticked the box in their account, and registered makers who gave the separate consent.
 */
export async function newsletterAudience() {
  const [subscribers, users, makers] = await Promise.all([
    db.newsletterSubscriber.findMany({ where: { confirmedAt: { not: null }, unsubscribedAt: null } }),
    db.user.findMany({ where: { marketingConsentAt: { not: null }, emailVerifiedAt: { not: null }, suspendedAt: null, deletedAt: null, isDemo: false }, select: { id: true, email: true, name: true, locale: true, marketingConsentAt: true } }),
    db.preRegistration.findMany({ where: { marketingConsentAt: { not: null }, confirmedAt: { not: null }, isDemo: false }, select: { id: true, email: true, firstName: true, locale: true, marketingConsentAt: true } }),
  ]);
  const people = [
    ...users.map((u) => ({ id: u.id, email: u.email, name: u.name, locale: u.locale, source: "Member", since: u.marketingConsentAt! })),
    ...makers.map((m) => ({ id: m.id, email: m.email, name: m.firstName, locale: m.locale, source: "Registered maker", since: m.marketingConsentAt! })),
    ...subscribers.map((s) => ({ id: s.id, email: s.email, name: "", locale: s.locale, source: "Newsletter form", since: s.confirmedAt! })),
  ];
  // Someone can be in all three; one letter each is enough.
  const unique = new Map<string, (typeof people)[number]>();
  for (const person of people) if (!unique.has(person.email)) unique.set(person.email, person);
  return [...unique.values()].sort((a, b) => b.since.getTime() - a.since.getTime());
}

export async function newsletterCsv(): Promise<string> {
  return toCsv([
    ["Email", "Name", "Language", "Agreed through", "Agreed at", "Unsubscribe link"],
    ...(await newsletterAudience()).map((p) => [p.email, p.name, p.locale, p.source, p.since.toISOString(), unsubscribeUrl(p.id, p.locale)]),
  ]);
}

/** Withdraws every consent given for this address and deletes it from the newsletter list. */
export async function stopLetters(email: string): Promise<void> {
  await db.$transaction([
    db.newsletterSubscriber.deleteMany({ where: { email } }),
    db.user.updateMany({ where: { email }, data: { marketingConsentAt: null } }),
    db.preRegistration.updateMany({ where: { email, marketingConsentAt: { not: null } }, data: { marketingConsentAt: null, marketingConsentWithdrawnAt: new Date() } }),
  ]);
}

/** `id` belongs to any of the three lists, so one kind of link works for everybody. */
export async function unsubscribe(id: string, key: string): Promise<boolean> {
  if (!signatureMatches("newsletter", id, key)) return false;
  const select = { where: { id }, select: { email: true } };
  const person = (await db.newsletterSubscriber.findUnique(select)) ?? (await db.user.findUnique(select)) ?? (await db.preRegistration.findUnique(select));
  if (person) await stopLetters(person.email);
  return true;
}
