"use server";

import { z } from "zod";
import { getLocale } from "@/i18n/server";
import { UserError } from "@/lib/errors";
import { emailField } from "@/lib/fields";
import type { FormState } from "@/lib/form-state";
import { confirmSubscription, requestSubscription, unsubscribe } from "@/server/newsletter";
import { limitBy, limitByClient } from "@/server/rate-limit";
import { parseForm, runAction } from "@/server/run-action";
import { assertHuman } from "@/server/spam";

export async function subscribe(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    const { email } = parseForm(z.object({ email: emailField }), form);
    await assertHuman(form);
    await limitByClient("newsletter", { limit: 5, seconds: 3600 });
    await limitBy("newsletter-email", email, { limit: 3, seconds: 3600 });
    await requestSubscription(email, await getLocale());
    return { message: "Check your inbox and confirm your address." };
  });
}

export async function confirmNewsletter(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    if (!(await confirmSubscription(String(form.get("token") ?? "")))) throw new UserError("This link is no longer valid.");
    return { redirectTo: "/newsletter/done" };
  });
}

export async function unsubscribeNewsletter(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    if (!(await unsubscribe(String(form.get("id") ?? ""), String(form.get("key") ?? "")))) throw new UserError("This link is no longer valid.");
    return { message: "You're unsubscribed. We won't send you any more letters." };
  });
}
