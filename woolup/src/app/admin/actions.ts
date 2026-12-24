"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { BadgeType } from "@/generated/prisma/enums";
import { DEFAULT_CATEGORIES } from "@/lib/catalog";
import { env } from "@/lib/env";
import { UserError } from "@/lib/errors";
import { checkbox, eurosField, intField, optionalText, requiredText } from "@/lib/fields";
import type { FormState } from "@/lib/form-state";
import { slugify } from "@/lib/slug";
import { audit } from "@/server/audit";
import { requireAdmin, type CurrentUser } from "@/server/auth";
import { refreshSellerStanding } from "@/server/badges";
import { db, isUniqueViolation } from "@/server/db";
import { refund, releasePayout } from "@/server/orders";
import { invite } from "@/server/preregistration";
import { parseForm, runAction, type Success } from "@/server/run-action";
import { decideVerification } from "@/server/sellers";
import { updateSettings } from "@/server/settings";
import { isValidKey } from "@/server/storage";
import { addDisputeMessage, decideReport, hideReview, moderateProduct, resolveDispute, suspendSeller } from "@/server/trust";

/** Every administrator action goes through here, so none can forget to check who is asking. */
const asAdmin = (work: (admin: CurrentUser) => Promise<Success | void>) =>
  runAction(async () => {
    const result = await work(await requireAdmin());
    revalidatePath("/", "layout");
    return result;
  });

const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim();
const reasonField = requiredText("Write the reason. The person will read it.", 2000);

// ───────────────────────── Registrations and launch ─────────────────────────

export async function inviteMakers(_: FormState, form: FormData): Promise<FormState> {
  return asAdmin(async (admin) => {
    const ids = form.getAll("ids[]").map(String);
    const everyone = form.get("all") === "true";
    if (!everyone && !ids.length) throw new UserError("Tick at least one confirmed maker.");
    const sent = await invite(everyone ? "all-confirmed" : ids, admin.id);
    if (!sent) throw new UserError("No invitations went out. Only confirmed makers can be invited; check the email settings if that isn't the reason.");
    return { message: sent === 1 ? "1 invitation sent." : `${sent} invitations sent.` };
  });
}

export async function saveRegistrationNote(_: FormState, form: FormData): Promise<FormState> {
  return asAdmin(async () => {
    await db.preRegistration.update({ where: { id: text(form, "id") }, data: { adminNote: text(form, "note").slice(0, 2000) || null } });
    return { message: "Note saved." };
  });
}

export async function deleteRegistration(_: FormState, form: FormData): Promise<FormState> {
  return asAdmin(async (admin) => {
    const id = text(form, "id");
    await db.preRegistration.deleteMany({ where: { id } });
    await audit({ actorId: admin.id, action: "preregistration.deleted", target: ["preRegistration", id] });
    return { redirectTo: "/admin/registrations" };
  });
}

export async function setLaunch(_: FormState, form: FormData): Promise<FormState> {
  return asAdmin(async (admin) => {
    const { mode, makerAccess, confirm } = parseForm(z.object({ mode: z.enum(["prelaunch", "live"]).optional(), makerAccess: z.enum(["true", "false"]).optional(), confirm: z.string().optional() }), form);
    if (mode && env().LAUNCH_MODE) throw new UserError("The phase is fixed by the LAUNCH_MODE environment variable. Remove it to use this switch.");
    if (mode === "live" && confirm?.toLowerCase() !== "open woolup") throw new UserError("Type “open woolup” to confirm.", undefined, "confirm");
    const patch = { ...(mode ? { mode } : {}), ...(makerAccess ? { makerAccess: makerAccess === "true" } : {}) };
    await updateSettings("launch", patch);
    await audit({ actorId: admin.id, action: "launch.changed", details: patch });
    return { message: mode === "live" ? "The marketplace is open." : mode ? "The marketplace is closed. Visitors see the pre-launch page." : "Saved." };
  });
}

// ───────────────────────── People ─────────────────────────

export async function setUserSuspended(_: FormState, form: FormData): Promise<FormState> {
  return asAdmin(async (admin) => {
    const id = text(form, "id");
    if (id === admin.id) throw new UserError("You can't suspend your own account.");
    const suspend = form.get("suspend") === "true";
    const reason = suspend ? parseForm(z.object({ reason: reasonField }), form).reason : null;
    // Raising the session version logs the person out everywhere.
    await db.user.update({ where: { id }, data: { suspendedAt: suspend ? new Date() : null, suspendedReason: reason, sessionVersion: { increment: 1 } } });
    await audit({ actorId: admin.id, action: suspend ? "user.suspended" : "user.reinstated", target: ["user", id], details: { reason } });
    return { message: suspend ? "Account suspended." : "Account reinstated." };
  });
}

export async function setAdministrator(_: FormState, form: FormData): Promise<FormState> {
  return asAdmin(async (admin) => {
    const id = text(form, "id");
    if (id === admin.id) throw new UserError("Ask another administrator to change your own role.");
    const grant = form.get("grant") === "true";
    const user = await db.user.findUniqueOrThrow({ where: { id }, include: { seller: true } });
    await db.user.update({ where: { id }, data: { role: grant ? "ADMIN" : user.seller ? "SELLER" : "BUYER", sessionVersion: { increment: 1 } } });
    await audit({ actorId: admin.id, action: grant ? "user.admin_granted" : "user.admin_revoked", target: ["user", id] });
    return { message: "Role changed. They need to log in again." };
  });
}

export async function setSellerSuspended(_: FormState, form: FormData): Promise<FormState> {
  return asAdmin(async (admin) => {
    const suspend = form.get("suspend") === "true";
    const reason = suspend ? parseForm(z.object({ reason: reasonField }), form).reason : "";
    await suspendSeller(text(form, "id"), suspend, reason, admin.id);
    return { message: suspend ? "Shop suspended. The maker received the reason by email." : "Shop reinstated." };
  });
}

export async function setSellerFeatured(_: FormState, form: FormData): Promise<FormState> {
  return asAdmin(async () => {
    await db.sellerProfile.update({ where: { id: text(form, "id") }, data: { featuredAt: form.get("featured") === "true" ? new Date() : null } });
    return { message: "Saved." };
  });
}

export async function decideVerificationRequest(_: FormState, form: FormData): Promise<FormState> {
  return asAdmin(async (admin) => {
    const approve = form.get("approve") === "true";
    const note = approve ? text(form, "reason") || null : parseForm(z.object({ reason: reasonField }), form).reason;
    await decideVerification(text(form, "id"), approve, note, admin.id);
    return { message: approve ? "Approved. The badge is live." : "Declined. The maker received your note." };
  });
}

/** Verified Maker is left out on purpose: it can only come from an approved verification. */
const GRANTABLE: BadgeType[] = ["FOUNDING_MAKER", "TOP_RATED_MAKER", "EXPERIENCED_MAKER"];

export async function changeBadge(_: FormState, form: FormData): Promise<FormState> {
  return asAdmin(async (admin) => {
    const sellerId = text(form, "sellerId");
    const type = text(form, "type") as BadgeType;
    const change = text(form, "change");
    const key = { sellerId_type: { sellerId, type } };
    if (change === "grant") {
      if (!GRANTABLE.includes(type)) throw new UserError("This badge can't be given by hand.");
      await db.sellerBadge.upsert({ where: key, create: { sellerId, type, source: "ADMIN" }, update: { source: "ADMIN", revokedAt: null } });
    } else if (change === "revoke") {
      await db.sellerBadge.update({ where: key, data: { source: "ADMIN", revokedAt: new Date() } });
    } else {
      await db.sellerBadge.deleteMany({ where: { sellerId, type } });
      await refreshSellerStanding(sellerId);
    }
    await audit({ actorId: admin.id, action: `badge.${change}`, target: ["seller", sellerId], details: { type } });
    return { message: "Badge updated." };
  });
}

export async function saveBadgeRules(_: FormState, form: FormData): Promise<FormState> {
  return asAdmin(async (admin) => {
    const rules = parseForm(
      z.object({
        topRatedMinReviews: intField(1, 1000, "Enter a number between 1 and 1000."),
        topRatedMinAverage: z.coerce.number().min(1, "Enter a rating between 1 and 5.").max(5, "Enter a rating between 1 and 5."),
        experiencedMinSales: intField(1, 10_000, "Enter a number between 1 and 10,000."),
      }),
      form,
    );
    await updateSettings("badges", rules);
    await audit({ actorId: admin.id, action: "badges.rules_changed", details: rules });
    for (const { id } of await db.sellerProfile.findMany({ where: { status: { not: "CLOSED" } }, select: { id: true } })) await refreshSellerStanding(id);
    return { message: "Saved. All badges were recalculated with the new rules." };
  });
}

// ───────────────────────── Trade ─────────────────────────

export async function saveCommission(_: FormState, form: FormData): Promise<FormState> {
  return asAdmin(async (admin) => {
    const { percent, autoCompleteDays } = parseForm(
      z.object({
        percent: z.string().transform((v) => Number(v.replace(",", "."))).pipe(z.number({ error: "Enter a percentage, like 10 or 8.5." }).min(0, "Enter a percentage between 0 and 50.").max(50, "Enter a percentage between 0 and 50.")),
        autoCompleteDays: intField(1, 90, "Enter a number of days between 1 and 90."),
      }),
      form,
    );
    const patch = { commissionBps: Math.round(percent * 100), autoCompleteDays };
    await updateSettings("commerce", patch);
    await audit({ actorId: admin.id, action: "commission.changed", details: patch });
    return { message: "Saved. New orders use this rate; existing orders keep theirs." };
  });
}

export async function moderateListing(_: FormState, form: FormData): Promise<FormState> {
  return asAdmin(async (admin) => {
    const remove = form.get("remove") === "true";
    const reason = remove ? parseForm(z.object({ reason: reasonField }), form).reason : "";
    await moderateProduct(text(form, "id"), remove, reason, admin.id);
    return { message: remove ? "Listing removed. The maker received the reason by email." : "Listing restored as paused." };
  });
}

export async function setProductFeatured(_: FormState, form: FormData): Promise<FormState> {
  return asAdmin(async () => {
    await db.product.update({ where: { id: text(form, "id") }, data: { featuredAt: form.get("featured") === "true" ? new Date() : null } });
    return { message: "Saved." };
  });
}

export async function setReviewHidden(_: FormState, form: FormData): Promise<FormState> {
  return asAdmin(async (admin) => {
    await hideReview(text(form, "id"), form.get("hide") === "true", admin.id);
  });
}

export async function decideOnReport(_: FormState, form: FormData): Promise<FormState> {
  return asAdmin(async (admin) => {
    const { action, note } = parseForm(z.object({ action: z.enum(["ACTIONED", "DISMISSED"]), note: reasonField }), form);
    await decideReport(text(form, "id"), action, note, admin.id);
    return { message: "Decision saved and sent." };
  });
}

export async function writeInDispute(_: FormState, form: FormData): Promise<FormState> {
  return asAdmin(async (admin) => {
    await addDisputeMessage(admin, text(form, "id"), parseForm(z.object({ body: requiredText("Write a message.", 3000) }), form).body);
    return { message: "Message sent to both sides." };
  });
}

export async function decideDispute(_: FormState, form: FormData): Promise<FormState> {
  return asAdmin(async (admin) => {
    const { amount, note } = parseForm(z.object({ amount: eurosField(), note: reasonField }), form);
    await resolveDispute(text(form, "id"), { refundCents: amount, note, actorId: admin.id });
    return { message: "Decided. Both sides received your explanation." };
  });
}

export async function refundOrder(_: FormState, form: FormData): Promise<FormState> {
  return asAdmin(async (admin) => {
    const id = text(form, "id");
    const { amount, note } = parseForm(z.object({ amount: eurosField({ min: 1 }), note: reasonField }), form);
    await refund(id, amount, note);
    await audit({ actorId: admin.id, action: "order.refunded", target: ["sellerOrder", id], details: { amount, note } });
    return { message: "Refunded." };
  });
}

export async function retryPayout(_: FormState, form: FormData): Promise<FormState> {
  return asAdmin(async () => {
    if (!(await releasePayout(text(form, "id")))) throw new UserError("The payout can't go out yet. The maker may still have to finish the payment setup.");
    return { message: "Paid out." };
  });
}

// ───────────────────────── Shop window ─────────────────────────

const imageKey = optionalText(200).refine((k) => !k || isValidKey(k) || /^\/images\/[\w/-]+\.webp$/.test(k), "Upload the picture again.");

export async function saveHomepage(_: FormState, form: FormData): Promise<FormState> {
  return asAdmin(async (admin) => {
    const home = parseForm(
      z.object({
        heroTitle: requiredText("Write a title.", 90),
        heroText: requiredText("Write a short text.", 240),
        heroImage: imageKey,
        storyTitle: requiredText("Write a title.", 90),
        storyText: requiredText("Write a short text.", 400),
      }),
      form,
    );
    await updateSettings("home", { ...home, heroImage: home.heroImage ?? "/images/hero-market.webp" });
    await audit({ actorId: admin.id, action: "homepage.changed" });
    return { message: "Homepage saved." };
  });
}

export async function saveCategory(_: FormState, form: FormData): Promise<FormState> {
  return asAdmin(async () => {
    const input = parseForm(z.object({ name: requiredText("Enter a name.", 60), description: optionalText(300), position: intField(0, 999, "Enter a number."), active: checkbox, imageUrl: imageKey }), form);
    const id = text(form, "id");
    if (id) {
      await db.category.update({ where: { id }, data: input });
      return { message: "Saved." };
    }
    try {
      await db.category.create({ data: { ...input, slug: slugify(input.name) } });
    } catch (error) {
      if (isUniqueViolation(error)) throw new UserError("There is already a category with this name.", undefined, "name");
      throw error;
    }
    return { redirectTo: "/admin/categories" };
  });
}

export async function deleteCategory(_: FormState, form: FormData): Promise<FormState> {
  return asAdmin(async () => {
    const category = await db.category.findUniqueOrThrow({ where: { id: text(form, "id") }, include: { _count: { select: { products: true } } } });
    if (category._count.products) throw new UserError("There are still pieces in this category. Hide it instead.");
    if (DEFAULT_CATEGORIES.some((c) => c.slug === category.slug)) throw new UserError("This is one of the standard categories. Hide it instead.");
    await db.category.delete({ where: { id: category.id } });
    return { redirectTo: "/admin/categories" };
  });
}

export async function saveCollection(_: FormState, form: FormData): Promise<FormState> {
  return asAdmin(async () => {
    const input = parseForm(z.object({ title: requiredText("Enter a title.", 80), description: optionalText(400), position: intField(0, 999, "Enter a number."), active: checkbox }), form);
    const id = text(form, "id");
    if (id) {
      await db.collection.update({ where: { id }, data: input });
      return { message: "Saved." };
    }
    try {
      const created = await db.collection.create({ data: { ...input, slug: slugify(input.title) } });
      return { redirectTo: `/admin/collections/${created.id}` };
    } catch (error) {
      if (isUniqueViolation(error)) throw new UserError("There is already a collection with this title.", undefined, "title");
      throw error;
    }
  });
}

export async function deleteCollection(_: FormState, form: FormData): Promise<FormState> {
  return asAdmin(async () => {
    await db.collection.delete({ where: { id: text(form, "id") } });
    return { redirectTo: "/admin/collections" };
  });
}

export async function addToCollection(_: FormState, form: FormData): Promise<FormState> {
  return asAdmin(async () => {
    const slug = text(form, "product").split(/[?#]/)[0]!.split("/").filter(Boolean).at(-1) ?? "";
    const product = await db.product.findUnique({ where: { slug } });
    if (!product) throw new UserError("We couldn't find this piece. Paste the full address of its page.", undefined, "product");
    const collectionId = text(form, "id");
    const position = await db.collectionProduct.count({ where: { collectionId } });
    await db.collectionProduct.createMany({ data: [{ collectionId, productId: product.id, position }], skipDuplicates: true });
    return { message: "Added." };
  });
}

export async function removeFromCollection(_: FormState, form: FormData): Promise<FormState> {
  return asAdmin(async () => {
    await db.collectionProduct.deleteMany({ where: { collectionId: text(form, "collectionId"), productId: text(form, "productId") } });
  });
}
