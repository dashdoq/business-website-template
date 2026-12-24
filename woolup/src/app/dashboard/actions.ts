"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { UserError, msg } from "@/lib/errors";
import { optionalText, requiredText } from "@/lib/fields";
import type { FormState } from "@/lib/form-state";
import { parseEuros } from "@/lib/money";
import { audit } from "@/server/audit";
import { requireActiveSeller, requireSeller } from "@/server/auth";
import { db } from "@/server/db";
import { cancelOrder, grossOf, releaseDuePayouts, shipOrder, startProduction } from "@/server/orders";
import { createConnectedAccount, createDashboardLink, createOnboardingLink, paymentProvider } from "@/server/payments";
import { pauseProduct, productSchema, publishProduct, removeProduct, saveProduct } from "@/server/products";
import { limitBy } from "@/server/rate-limit";
import { parseForm, runAction, type Success } from "@/server/run-action";
import { legalSchema, profileSchema, requestVerification, updateLegal, updateProfile } from "@/server/sellers";
import { saveShippingProfile, shippingSchema } from "@/server/shipping";
import { replyToReview, resolveDispute } from "@/server/trust";
import { getLocale } from "@/i18n/server";

type ActiveSeller = Awaited<ReturnType<typeof requireActiveSeller>>;

/** Every change to a shop: signed in, active, and the pages it affects are refreshed. */
const asSeller = (work: (context: ActiveSeller) => Promise<Success | void>) =>
  runAction(async () => {
    const result = await work(await requireActiveSeller());
    revalidatePath("/", "layout");
    return result;
  });

const idOf = (form: FormData) => String(form.get("id") ?? "");

// ───────────────────────── Products ─────────────────────────

export async function submitProduct(_: FormState, form: FormData): Promise<FormState> {
  return asSeller(async ({ seller }) => {
    const intent = form.get("intent");
    const id = await saveProduct(seller.id, idOf(form) || null, parseForm(productSchema, form));
    if (intent === "preview") return { redirectTo: `/dashboard/products/${id}/preview` };
    if (intent === "publish") {
      try {
        await publishProduct(seller.id, id);
      } catch (error) {
        // The work is saved either way; the page it leads to lists what is missing.
        if (error instanceof UserError) return { redirectTo: `/dashboard/products/${id}?saved=incomplete` };
        throw error;
      }
      return { redirectTo: `/dashboard/products/${id}?saved=published` };
    }
    return { redirectTo: `/dashboard/products/${id}?saved=1` };
  });
}

export async function publish(_: FormState, form: FormData): Promise<FormState> {
  return asSeller(({ seller }) => publishProduct(seller.id, idOf(form)));
}

export async function pause(_: FormState, form: FormData): Promise<FormState> {
  return asSeller(({ seller }) => pauseProduct(seller.id, idOf(form)));
}

export async function remove(_: FormState, form: FormData): Promise<FormState> {
  return asSeller(async ({ seller }) => {
    await removeProduct(seller.id, idOf(form));
    return { redirectTo: "/dashboard/products" };
  });
}

// ───────────────────────── Orders ─────────────────────────
// Suspended makers still have to finish what was already paid for, so these allow them.

const withOrder = (form: FormData, work: (context: { id: string; userId: string; status: string }) => Promise<Success | void>) =>
  runAction(async () => {
    const { user, seller } = await requireSeller();
    const order = await db.sellerOrder.findFirst({ where: { id: idOf(form), sellerId: seller.id }, select: { id: true, status: true } });
    if (!order) throw new UserError("We couldn't find this order.");
    const result = await work({ ...order, userId: user.id });
    revalidatePath("/dashboard", "layout");
    return result;
  });

export async function beginOrder(_: FormState, form: FormData): Promise<FormState> {
  return withOrder(form, ({ id }) => startProduction(id));
}

const shipSchema = z
  .object({
    carrier: optionalText(60),
    trackingNumber: optionalText(60),
    trackingUrl: optionalText(300).refine((v) => !v || /^https:\/\/[^\s]+\.[^\s]+$/.test(v), msg("Start the link with https://")),
  })
  .refine((v) => !v.trackingNumber || v.carrier, { path: ["carrier"], message: msg("Which carrier is this number from?") });

export async function sendOrder(_: FormState, form: FormData): Promise<FormState> {
  return withOrder(form, async ({ id }) => {
    await shipOrder(id, parseForm(shipSchema, form));
  });
}

export async function cancel(_: FormState, form: FormData): Promise<FormState> {
  return withOrder(form, async ({ id }) => {
    const { reason } = parseForm(z.object({ reason: requiredText(msg("Tell the buyer why."), 500) }), form);
    await cancelOrder(id, reason);
  });
}

/** A maker can settle a reported problem themselves by refunding part or all of the order. */
export async function refundDispute(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    const { user, seller } = await requireSeller();
    const dispute = await db.dispute.findFirst({ where: { id: idOf(form), sellerOrder: { sellerId: seller.id } }, include: { sellerOrder: true } });
    if (!dispute) throw new UserError("We couldn't find this problem report.");
    const { amount, note } = parseForm(z.object({ amount: z.string(), note: requiredText(msg("Write a short message to the buyer."), 500) }), form);
    const cents = parseEuros(amount);
    const left = grossOf(dispute.sellerOrder) - dispute.sellerOrder.refundedCents;
    if (!cents || cents > left) throw new UserError("Enter an amount between €0.01 and what the buyer paid.", undefined, "amount");
    await resolveDispute(dispute.id, { refundCents: cents, note, actorId: user.id });
    revalidatePath("/dashboard", "layout");
  });
}

// ───────────────────────── Shop ─────────────────────────

export async function saveShop(_: FormState, form: FormData): Promise<FormState> {
  return asSeller(async ({ seller }) => {
    await updateProfile(seller.id, parseForm(profileSchema, form));
    return { message: "Saved." };
  });
}

export async function saveLegal(_: FormState, form: FormData): Promise<FormState> {
  return asSeller(async ({ user, seller }) => {
    await updateLegal(seller.id, parseForm(legalSchema, form));
    await audit({ actorId: user.id, action: "seller.legal-updated", target: ["seller", seller.id] });
    return { message: "Saved." };
  });
}

export async function saveShipping(_: FormState, form: FormData): Promise<FormState> {
  return asSeller(async ({ seller }) => {
    await saveShippingProfile(seller.id, idOf(form) || null, parseForm(shippingSchema, form));
    return { redirectTo: "/dashboard/shipping" };
  });
}

export async function deleteShipping(_: FormState, form: FormData): Promise<FormState> {
  return asSeller(async ({ seller }) => {
    const used = await db.product.count({ where: { shippingProfileId: idOf(form), sellerId: seller.id, status: "PUBLISHED" } });
    if (used) throw new UserError("Pieces that are for sale still use this profile. Choose another one for them first.");
    await db.shippingProfile.deleteMany({ where: { id: idOf(form), sellerId: seller.id } });
  });
}

export async function answerReview(_: FormState, form: FormData): Promise<FormState> {
  return asSeller(async ({ seller }) => {
    const { body } = parseForm(z.object({ body: requiredText(msg("Write a reply."), 1000) }), form);
    await replyToReview(seller.id, idOf(form), body);
  });
}

export async function askVerification(_: FormState, form: FormData): Promise<FormState> {
  return asSeller(async ({ seller }) => {
    const input = parseForm(
      z.object({
        statement: requiredText(msg("Tell us how you work."), 1500),
        evidence: z.string().default("[]").transform((v) => z.array(z.object({ key: z.string().max(200) })).max(6).catch([]).parse(JSON.parse(v))),
      }),
      form,
    );
    await requestVerification(seller.id, input.statement, input.evidence.map((e) => e.key));
    return { message: "Sent. We'll email you when someone has looked at it." };
  });
}

// ───────────────────────── Money ─────────────────────────

/** Opens Stripe's own pages, where the maker gives their identity and bank details. */
export async function connectStripe(): Promise<FormState> {
  return asSeller(async ({ user, seller }) => {
    if (paymentProvider() !== "STRIPE") throw new UserError("Stripe isn't connected in this environment.");
    await limitBy("onboarding", user.id, { limit: 10, seconds: 3600 });
    const profile = await db.sellerProfile.findUniqueOrThrow({ where: { id: seller.id } });
    let accountId = profile.stripeAccountId;
    if (!accountId) {
      accountId = await createConnectedAccount({ email: user.email, country: profile.country, trader: profile.sellerType === "TRADER", sellerId: seller.id });
      await db.sellerProfile.update({ where: { id: seller.id }, data: { stripeAccountId: accountId } });
    }
    return { redirectTo: await createOnboardingLink(accountId, await getLocale()) };
  });
}

export async function openStripe(): Promise<FormState> {
  return asSeller(async ({ seller }) => {
    const { stripeAccountId } = await db.sellerProfile.findUniqueOrThrow({ where: { id: seller.id } });
    if (!stripeAccountId) redirect("/dashboard/earnings");
    return { redirectTo: await createDashboardLink(stripeAccountId) };
  });
}

/** Stands in for Stripe's onboarding while no Stripe key is set, so the rest can be tried out. */
export async function simulateOnboarding(): Promise<FormState> {
  return asSeller(async ({ seller }) => {
    if (paymentProvider() !== "SIMULATED") throw new UserError("Simulated payments are switched off.");
    await db.sellerProfile.update({ where: { id: seller.id }, data: { stripeDetailsSubmitted: true, stripePayoutsEnabled: true } });
    await releaseDuePayouts(seller.id);
    return { message: "Marked as complete. In production, Stripe checks the identity and bank details." };
  });
}
