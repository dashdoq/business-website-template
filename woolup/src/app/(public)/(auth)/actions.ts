"use server";

import { CredentialsSignin } from "next-auth";
import { z } from "zod";
import { getLocale } from "@/i18n/server";
import { UserError, msg } from "@/lib/errors";
import { emailField, passwordField, requiredText } from "@/lib/fields";
import type { FormState } from "@/lib/form-state";
import { createUser, registerSchema, requestPasswordReset, resetPassword, sendVerification, verifyEmail } from "@/server/accounts";
import { requireUser, safeNext, signIn, signOut } from "@/server/auth";
import { mergeGuestCart } from "@/server/cart";
import { db } from "@/server/db";
import { assertMarketplaceOpen } from "@/server/launch";
import { limitBy, limitByClient } from "@/server/rate-limit";
import { parseForm, runAction } from "@/server/run-action";
import { assertHuman } from "@/server/spam";

const HOME = { ADMIN: "/admin", SELLER: "/dashboard", BUYER: "/" } as const;

const loginSchema = z.object({ email: emailField, password: requiredText(msg("Enter your password.")) });

export async function login(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    const { email, password } = parseForm(loginSchema, form);
    await limitByClient("login", { limit: 30, seconds: 15 * 60 });
    try {
      await signIn("credentials", { email, password, redirect: false });
    } catch (error) {
      if (!(error instanceof CredentialsSignin)) throw error;
      if (error.code === "limited") throw new UserError("Too many attempts. Wait a few minutes and try again.");
      if (error.code === "suspended") throw new UserError("This account is suspended. Contact us if you think this is a mistake.");
      throw new UserError("That email address and password don't match. Check both and try again.");
    }
    const user = await db.user.findUniqueOrThrow({ where: { email } });
    await mergeGuestCart(user.id);
    return { redirectTo: safeNext(form.get("next"), HOME[user.role]) };
  });
}

export async function logout(_state: FormState, _form: FormData): Promise<FormState> {
  return runAction(async () => {
    await signOut({ redirect: false });
    return { redirectTo: "/" };
  });
}

export async function createAccount(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    await assertMarketplaceOpen();
    const input = parseForm(registerSchema, form);
    await assertHuman(form);
    await limitByClient("register", { limit: 5, seconds: 3600 });
    const user = await createUser({ ...input, locale: await getLocale() });
    await sendVerification(user);
    await signIn("credentials", { email: input.email, password: input.password, redirect: false });
    await mergeGuestCart(user.id);
    return { redirectTo: safeNext(form.get("next"), "/account?welcome=1") };
  });
}

export async function resendVerification(_state: FormState, _form: FormData): Promise<FormState> {
  return runAction(async () => {
    const user = await requireUser();
    if (user.emailVerifiedAt) return { message: "Your email address is already confirmed." };
    await limitBy("verify-email", user.id, { limit: 3, seconds: 3600 });
    await sendVerification(user);
    return { message: "We sent you a new link." };
  });
}

export async function confirmEmail(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    await verifyEmail(String(form.get("token") ?? ""));
    return { message: "Your email address is confirmed. Thank you." };
  });
}

export async function forgotPassword(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    const { email } = parseForm(z.object({ email: emailField }), form);
    await limitByClient("forgot", { limit: 10, seconds: 3600 });
    await limitBy("forgot-email", email, { limit: 3, seconds: 3600 });
    await requestPasswordReset(email);
    return { message: "If there is an account with this address, a link is on its way. It works for one hour." };
  });
}

export async function chooseNewPassword(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    const { token, password } = parseForm(z.object({ token: z.string(), password: passwordField }), form);
    await limitByClient("reset", { limit: 10, seconds: 3600 });
    await resetPassword(token, password);
    return { redirectTo: "/login?reset=1" };
  });
}
