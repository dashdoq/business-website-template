import { z } from "zod";
import type { Role } from "@/generated/prisma/client";
import { translatorFor } from "@/i18n/server";
import { DAY, minutesFromNow } from "@/lib/dates";
import { env } from "@/lib/env";
import { UserError, msg } from "@/lib/errors";
import { countryField, emailField, mustAccept, passwordField, requiredText } from "@/lib/fields";
import { createToken, hashPassword, hashToken } from "./crypto";
import { db, isUniqueViolation, type Tx } from "./db";
import { sendEmail } from "./email";

export const registerSchema = z.object({
  name: requiredText(msg("Enter your name."), 80),
  email: emailField,
  password: passwordField,
  country: countryField,
  terms: mustAccept(msg("Accept the terms to create an account.")),
});

type NewUser = { name: string; email: string; password: string; country: string; locale: string; role?: Role; verified?: boolean };

export async function createUser(input: NewUser, tx: Tx = db) {
  try {
    return await tx.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash: await hashPassword(input.password),
        country: input.country,
        locale: input.locale,
        role: input.role ?? "BUYER",
        emailVerifiedAt: input.verified ? new Date() : null,
      },
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new UserError("There is already an account with this email address. Log in, or reset your password if you forgot it.", undefined, "email");
    }
    throw error;
  }
}

async function issueToken(userId: string, type: "EMAIL_VERIFY" | "PASSWORD_RESET", expiresAt: Date) {
  const { token, hash } = createToken();
  await db.$transaction([
    db.userToken.deleteMany({ where: { userId, type } }),
    db.userToken.create({ data: { userId, type, tokenHash: hash, expiresAt } }),
  ]);
  return token;
}

/** Marks a token as used and returns its owner, exactly once. */
async function redeemToken(token: string, type: "EMAIL_VERIFY" | "PASSWORD_RESET", tx: Tx) {
  const tokenHash = hashToken(token);
  const { count } = await tx.userToken.updateMany({
    where: { tokenHash, type, usedAt: null, expiresAt: { gt: new Date() } },
    data: { usedAt: new Date() },
  });
  if (!count) throw new UserError("This link has expired or was already used. Ask for a new one.");
  const row = await tx.userToken.findUniqueOrThrow({ where: { tokenHash } });
  return row.userId;
}

export async function sendVerification(user: { id: string; email: string; name: string; locale: string }) {
  const token = await issueToken(user.id, "EMAIL_VERIFY", new Date(Date.now() + 3 * DAY));
  const { t } = translatorFor(user.locale);
  await sendEmail(user.email, {
    locale: user.locale,
    subject: t("Confirm your email address"),
    heading: t("Welcome, {name}", { name: user.name }),
    paragraphs: [t("Confirm your address so that we can send you order updates. The link works for 3 days.")],
    button: { label: t("Confirm my email address"), url: `${env().APP_URL}/verify-email?token=${token}` },
  });
}

export async function verifyEmail(token: string) {
  await db.$transaction(async (tx) => {
    const userId = await redeemToken(token, "EMAIL_VERIFY", tx);
    await tx.user.update({ where: { id: userId }, data: { emailVerifiedAt: new Date() } });
  });
}

/** Always succeeds from the visitor's point of view, so it can't be used to look up accounts. */
export async function requestPasswordReset(email: string) {
  const user = await db.user.findUnique({ where: { email } });
  if (!user || user.deletedAt) return;
  const token = await issueToken(user.id, "PASSWORD_RESET", minutesFromNow(60));
  const { t } = translatorFor(user.locale);
  await sendEmail(user.email, {
    locale: user.locale,
    subject: t("Choose a new password"),
    heading: t("Choose a new password"),
    paragraphs: [
      t("Use the button to choose a new password for your woolup account. The link works for one hour."),
      t("If you didn't ask for this, you can ignore this email. Your password stays the same."),
    ],
    button: { label: t("Choose a new password"), url: `${env().APP_URL}/reset-password?token=${token}` },
  });
}

export async function resetPassword(token: string, password: string) {
  const passwordHash = await hashPassword(password);
  await db.$transaction(async (tx) => {
    const userId = await redeemToken(token, "PASSWORD_RESET", tx);
    await tx.user.update({
      where: { id: userId },
      // Receiving the link proves the address; the version bump logs out every device.
      data: { passwordHash, emailVerifiedAt: new Date(), sessionVersion: { increment: 1 } },
    });
  });
}
