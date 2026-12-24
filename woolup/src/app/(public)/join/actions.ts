"use server";

import { getLocale } from "@/i18n/server";
import type { FormState } from "@/lib/form-state";
import { preRegistrationSchema, register, setMarketingConsent, withdraw } from "@/server/preregistration";
import { limitBy, limitByClient } from "@/server/rate-limit";
import { parseForm, runAction } from "@/server/run-action";
import { assertHuman } from "@/server/spam";

export async function registerMaker(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    const input = parseForm(preRegistrationSchema, form);
    await assertHuman(form);
    await limitByClient("preregister", { limit: 5, seconds: 60 * 60 });
    await limitBy("preregister-email", input.email, { limit: 3, seconds: 60 * 60 });
    await register(input, await getLocale());
    return { data: { firstName: input.firstName, email: input.email } };
  });
}

const manageKeys = (form: FormData) => [String(form.get("id") ?? ""), String(form.get("key") ?? "")] as const;

export async function updateMarketing(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    const consent = form.get("marketing") === "on";
    await setMarketingConsent(...manageKeys(form), consent);
    return { message: consent ? "You'll receive our news." : "You won't receive news from us anymore." };
  });
}

export async function removeRegistration(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    await withdraw(...manageKeys(form));
    return { redirectTo: "/join/removed" };
  });
}
