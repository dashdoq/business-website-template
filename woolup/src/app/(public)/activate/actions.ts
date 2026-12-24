"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/lib/form-state";
import { countryField } from "@/lib/fields";
import { requireVerifiedUser, signIn } from "@/server/auth";
import { db } from "@/server/db";
import { assertMarketplaceOpen } from "@/server/launch";
import { limitByClient } from "@/server/rate-limit";
import { parseForm, runAction } from "@/server/run-action";
import { activateInvitation, activateSchema, openShop, openShopSchema } from "@/server/sellers";
import { UserError } from "@/lib/errors";
import { getSettings } from "@/server/settings";

export async function activateShop(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    const { launch } = await getSettings();
    if (launch.mode !== "live" && !launch.makerAccess) throw new UserError("Shops can't be opened yet. We'll email you when it's time.");
    await limitByClient("activate", { limit: 10, seconds: 3600 });
    const input = parseForm(activateSchema, form);
    const user = await activateInvitation(String(form.get("token") ?? ""), input);
    await signIn("credentials", { email: user.email, password: input.password, redirect: false });
    return { redirectTo: "/dashboard?welcome=1" };
  });
}

/** For people who already have an account. */
export async function openMyShop(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    await assertMarketplaceOpen();
    const user = await requireVerifiedUser();
    const input = parseForm(openShopSchema.extend({ country: countryField }), form);
    await openShop(user, input, input.country);
    await db.user.update({ where: { id: user.id }, data: { country: input.country } });
    revalidatePath("/", "layout");
    return { redirectTo: "/dashboard?welcome=1" };
  });
}
