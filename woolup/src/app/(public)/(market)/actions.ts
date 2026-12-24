"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { UserError, msg } from "@/lib/errors";
import { emailField, intField, requiredText } from "@/lib/fields";
import type { FormState } from "@/lib/form-state";
import { getCurrentUser, requireUser, requireVerifiedUser } from "@/server/auth";
import { MAX_PER_LINE, addToCart, setQuantity } from "@/server/cart";
import { db, isUniqueViolation } from "@/server/db";
import { assertMarketplaceOpen, canSeeMarketplace } from "@/server/launch";
import { startConversation } from "@/server/messaging";
import { limitBy, limitByClient } from "@/server/rate-limit";
import { parseForm, runAction } from "@/server/run-action";
import { createReport } from "@/server/trust";

export async function toggleFavorite(productId: string, save: boolean): Promise<"ok" | "login"> {
  if (!(await canSeeMarketplace())) return "ok";
  const user = await getCurrentUser();
  if (!user) return "login";
  // The counter only moves when a row really changed, so double clicks don't skew it.
  await db.$transaction(async (tx) => {
    if (save) {
      const exists = await tx.product.count({ where: { id: productId } });
      const { count } = exists ? await tx.favorite.createMany({ data: [{ userId: user.id, productId }], skipDuplicates: true }) : { count: 0 };
      if (count) await tx.$executeRaw`UPDATE "Product" SET "favoriteCount" = "favoriteCount" + 1 WHERE "id" = ${productId}`;
    } else {
      const { count } = await tx.favorite.deleteMany({ where: { userId: user.id, productId } });
      if (count) await tx.$executeRaw`UPDATE "Product" SET "favoriteCount" = GREATEST("favoriteCount" - 1, 0) WHERE "id" = ${productId}`;
    }
  });
  revalidatePath("/", "layout");
  return "ok";
}

const cartSchema = z.object({
  variantId: requiredText(msg("Choose a size first."), 40),
  quantity: intField(1, MAX_PER_LINE, msg("Choose how many you'd like.")).default(1),
  intent: z.enum(["add", "buy"]).default("add"),
});

export async function addToCartAction(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    await assertMarketplaceOpen();
    const { variantId, quantity, intent } = parseForm(cartSchema, form);
    await addToCart(variantId, quantity);
    revalidatePath("/", "layout");
    return intent === "buy" ? { redirectTo: "/checkout" } : { message: "It's in your cart." };
  });
}

export async function updateCartLine(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    await assertMarketplaceOpen();
    await setQuantity(String(form.get("itemId")), Number.parseInt(String(form.get("quantity")), 10) || 0);
    revalidatePath("/", "layout");
  });
}

export async function toggleFollow(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    await assertMarketplaceOpen();
    const user = await requireUser();
    const sellerId = String(form.get("sellerId"));
    const { count } = await db.follow.deleteMany({ where: { userId: user.id, sellerId } });
    if (!count) await db.follow.create({ data: { userId: user.id, sellerId } });
    revalidatePath("/maker/[slug]", "page");
  });
}

const contactSchema = z.object({
  sellerId: z.string().max(40),
  productId: z.string().max(40).optional().transform((v) => v || null),
  kind: z.enum(["QUESTION", "CUSTOM_REQUEST"]).default("QUESTION"),
  body: requiredText(msg("Write a message."), 3000),
});

export async function contactMaker(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    await assertMarketplaceOpen();
    const user = await requireVerifiedUser();
    const input = parseForm(contactSchema, form);
    await limitBy("message", user.id, { limit: 30, seconds: 3600 });
    if (input.kind === "CUSTOM_REQUEST") {
      const product = input.productId && (await db.product.findFirst({ where: { id: input.productId, sellerId: input.sellerId, acceptsCustom: true } }));
      if (!product) throw new UserError("This maker doesn't take custom requests for this piece.");
    }
    const id = await startConversation({ buyerId: user.id, ...input });
    return { redirectTo: `/account/messages/${id}` };
  });
}

export async function saveToList(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    await assertMarketplaceOpen();
    const user = await requireUser();
    const { productId, wishlistId, name } = parseForm(
      z.object({ productId: z.string().max(40), wishlistId: z.string().max(40).default(""), name: z.string().trim().max(60, msg("This text is too long.")).default("") }),
      form,
    );
    if (!wishlistId && !name) throw new UserError("Give the new list a name.", undefined, "name");
    const list = wishlistId
      ? await db.wishlist.findFirst({ where: { id: wishlistId, userId: user.id } })
      : await db.wishlist.create({ data: { userId: user.id, name } });
    if (!list) throw new UserError("We couldn't find this list.");
    await db.wishlistItem.createMany({ data: [{ wishlistId: list.id, productId }], skipDuplicates: true });
    revalidatePath("/account/favorites");
    return { message: "Added to your list." };
  });
}

export async function removeFromList(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    const user = await requireUser();
    await db.wishlistItem.deleteMany({ where: { productId: String(form.get("productId")), wishlistId: String(form.get("wishlistId")), wishlist: { userId: user.id } } });
    revalidatePath("/account/favorites");
  });
}

export async function shareList(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    const user = await requireUser();
    const share = form.get("share") === "true";
    await db.wishlist.updateMany({ where: { id: String(form.get("wishlistId")), userId: user.id }, data: { shareToken: share ? randomBytes(18).toString("base64url") : null } });
    revalidatePath("/account/favorites");
  });
}

export async function deleteList(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    const user = await requireUser();
    await db.wishlist.deleteMany({ where: { id: String(form.get("wishlistId")), userId: user.id } });
    revalidatePath("/account/favorites");
  });
}

const reportSchema = z.object({
  targetType: z.enum(["PRODUCT", "SELLER", "REVIEW"]),
  targetId: z.string().max(40),
  reason: z.enum(["NOT_HANDMADE", "COUNTERFEIT", "UNSAFE", "OFFENSIVE", "ILLEGAL", "OTHER"], { error: msg("Choose a reason.") }),
  details: requiredText(msg("Describe what is wrong, so we can check it."), 3000),
  email: emailField,
});

export async function reportContent(_: FormState, form: FormData): Promise<FormState> {
  return runAction(async () => {
    await assertMarketplaceOpen();
    const { email, ...input } = parseForm(reportSchema, form);
    await limitByClient("report", { limit: 10, seconds: 3600 });
    const user = await getCurrentUser();
    try {
      await createReport({ ...input, reporterId: user?.id ?? null, reporterEmail: email });
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
    }
    return { message: "Thank you. We'll look at it and email you our decision." };
  });
}
