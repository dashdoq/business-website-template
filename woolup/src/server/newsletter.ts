import { translatorFor } from "@/i18n/server";
import { env } from "@/lib/env";
import { createToken, hashToken, sign, signatureMatches } from "./crypto";
import { db } from "./db";
import { sendEmail } from "./email";

export const unsubscribeUrl = (id: string) => `${env().APP_URL}/newsletter/unsubscribe?id=${id}&key=${sign("newsletter", id)}`;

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

/** Deletes the address: after unsubscribing there is no reason to keep it. */
export async function unsubscribe(id: string, key: string): Promise<boolean> {
  if (!signatureMatches("newsletter", id, key)) return false;
  await db.newsletterSubscriber.deleteMany({ where: { id } });
  return true;
}
