"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { translatorFor } from "@/i18n/server";
import { enabledLocales, type Locale } from "@/i18n/config";
import { UserError, msg } from "@/lib/errors";
import { checkbox, countryField, emailField, intField, passwordField, requiredText } from "@/lib/fields";
import type { FormState } from "@/lib/form-state";
import { sendVerification } from "@/server/accounts";
import { checkCredentials, requireUser, signIn, signOut, type CurrentUser } from "@/server/auth";
import { hashPassword } from "@/server/crypto";
import { db, isUniqueViolation } from "@/server/db";
import { sendEmail } from "@/server/email";
import { stopLetters } from "@/server/newsletter";
import { completeOrder } from "@/server/orders";
import { deleteAccount } from "@/server/privacy";
import { limitBy } from "@/server/rate-limit";
import { parseForm, runAction } from "@/server/run-action";
import { createReview, openDispute, withdraw } from "@/server/trust";

const settingsSchema = z.object({
  name: requiredText(msg("Enter your name."), 80),
  country: countryField,
  locale: z.string().optional().transform((v) => (enabledLocales().includes(v as Locale) ? v : undefined)),
  marketing: checkbox,
});

export async function saveSettings(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    const user = await requireUser();
    const { marketing, ...input } = parseForm(settingsSchema, form);
    await db.user.update({ where: { id: user.id }, data: { ...input, ...(marketing && !user.marketingConsentAt ? { marketingConsentAt: new Date() } : {}) } });
    if (!marketing && user.marketingConsentAt) await stopLetters(user.email);
    revalidatePath("/", "layout");
    return { message: "Saved." };
  });
}

/** Changes that could lock someone out, or erase everything, need the password again. */
async function confirmPassword(user: CurrentUser, password: string) {
  await limitBy("confirm-password", user.id, { limit: 10, seconds: 15 * 60 });
  if (!(await checkCredentials(user.email, password))) throw new UserError("This password isn't correct.", undefined, "current");
}
const currentPassword = requiredText(msg("Enter your current password."));

export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    const user = await requireUser();
    const { current, password } = parseForm(z.object({ current: currentPassword, password: passwordField }), form);
    await confirmPassword(user, current);
    await db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(password), sessionVersion: { increment: 1 } } });
    // Every other device is logged out; this one continues.
    await signIn("credentials", { email: user.email, password, redirect: false });
    return { message: "Your password is changed. Other devices are logged out." };
  });
}

export async function changeEmail(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    const user = await requireUser();
    const { current, email } = parseForm(z.object({ current: currentPassword, email: emailField }), form);
    await confirmPassword(user, current);
    if (email === user.email) throw new UserError("This already is your email address.", undefined, "email");
    try {
      await db.user.update({ where: { id: user.id }, data: { email, emailVerifiedAt: null } });
    } catch (error) {
      if (isUniqueViolation(error)) throw new UserError("Another account already uses this address.", undefined, "email");
      throw error;
    }
    // A reset link that is still in the old mailbox must not open the account anymore.
    await db.userToken.deleteMany({ where: { userId: user.id } });
    await sendVerification({ ...user, email });
    const { t } = translatorFor(user.locale);
    await sendEmail(user.email, {
      locale: user.locale,
      subject: t("Your email address was changed"),
      heading: t("Your email address was changed"),
      paragraphs: [t("Your woolup account now uses a different email address. If that wasn't you, reply to this email right away.")],
    });
    revalidatePath("/", "layout");
    return { message: "Changed. Click the link we sent to your new address to confirm it." };
  });
}

export async function eraseAccount(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    const user = await requireUser();
    await confirmPassword(user, String(form.get("current") ?? ""));
    await deleteAccount(user.id);
    await signOut({ redirect: false });
    return { redirectTo: "/" };
  });
}

/** Finds one of the buyer's own orders, so nobody can act on someone else's. */
async function ownOrder(form: FormData) {
  const user = await requireUser();
  const order = await db.sellerOrder.findFirst({ where: { id: String(form.get("id")), order: { buyerId: user.id } }, select: { id: true } });
  if (!order) throw new UserError("We couldn't find this order.");
  return { user, id: order.id };
}

export async function confirmReceived(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    const { id } = await ownOrder(form);
    await completeOrder(id, "RECEIVED");
    revalidatePath("/account/orders", "layout");
    return { message: "Thank you. The payment is on its way to the maker." };
  });
}

const reviewSchema = z.object({
  itemId: z.string().max(40),
  rating: intField(1, 5, msg("Choose a number of stars.")),
  body: requiredText(msg("Write a few words about the piece."), 2000),
});

export async function writeReview(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    const user = await requireUser();
    const { itemId, rating, body } = parseForm(reviewSchema, form);
    await createReview(user, itemId, rating, body);
    revalidatePath("/account/orders", "layout");
    return { message: "Thank you. Your review is on the maker's page." };
  });
}

const problemSchema = z.object({
  reason: z.enum(["NOT_RECEIVED", "NOT_AS_DESCRIBED", "DAMAGED", "OTHER"], { error: msg("Choose a reason.") }),
  description: requiredText(msg("Describe what happened."), 3000),
});

export async function withdrawFromPurchase(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    const { user, id } = await ownOrder(form);
    const { note } = parseForm(z.object({ note: z.string().max(1000).optional() }), form);
    await withdraw(user, id, note || undefined);
    revalidatePath("/account/orders", "layout");
  });
}

export async function reportProblem(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    const { user, id } = await ownOrder(form);
    const { reason, description } = parseForm(problemSchema, form);
    await openDispute(user, id, reason, description);
    revalidatePath("/account/orders", "layout");
  });
}
