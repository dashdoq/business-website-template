"use server";

import { revalidatePath } from "next/cache";
import { getLocale } from "@/i18n/server";
import { UserError } from "@/lib/errors";
import type { FormState } from "@/lib/form-state";
import { requireUser, requireVerifiedUser } from "@/server/auth";
import { abandonOrder, addressSchema, markOrderPaid, placeOrder } from "@/server/checkout";
import { db } from "@/server/db";
import { assertMarketplaceOpen } from "@/server/launch";
import { paymentProvider } from "@/server/payments";
import { limitBy } from "@/server/rate-limit";
import { parseForm, runAction } from "@/server/run-action";

export async function startCheckout(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    await assertMarketplaceOpen();
    const user = await requireVerifiedUser();
    const address = parseForm(addressSchema, form);
    // Each attempt holds stock, so repeated attempts are limited.
    await limitBy("checkout", user.id, { limit: 20, seconds: 3600 });
    const { url } = await placeOrder(user, address, await getLocale());
    return { redirectTo: url };
  });
}

/** Stands in for the payment provider during development. */
export async function simulatePayment(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    await assertMarketplaceOpen();
    const user = await requireUser();
    if (paymentProvider() !== "SIMULATED") throw new UserError("Simulated payments are switched off.");
    const order = await db.order.findFirst({ where: { number: String(form.get("number")), buyerId: user.id, provider: "SIMULATED", status: "PENDING_PAYMENT" } });
    if (!order) throw new UserError("This order can't be paid anymore.");
    if (form.get("result") === "cancel") {
      await abandonOrder(order);
      return { redirectTo: `/checkout/cancelled?order=${order.number}` };
    }
    await markOrderPaid(order.id);
    revalidatePath("/", "layout");
    return { redirectTo: `/checkout/success?order=${order.number}` };
  });
}
