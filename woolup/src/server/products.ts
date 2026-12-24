import { randomBytes } from "node:crypto";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { CARE, COLORS, FIBRES, PRODUCTION_TIMES, readMaterials } from "@/lib/catalog";
import { UserError, msg } from "@/lib/errors";
import { checkbox, optionalText, requiredText } from "@/lib/fields";
import { parseEuros } from "@/lib/money";
import { slugify } from "@/lib/slug";
import { syncStock } from "./checkout";
import { db } from "./db";
import { assertOwnImage } from "./sellers";
import { deleteObject } from "./storage";

export const MAX_PHOTOS = 10;
const values = (options: { value: string }[]) => options.map((o) => o.value);
const json = <S extends z.ZodType>(schema: S) =>
  z.string().default("[]").transform((text, ctx): z.output<S> => {
    try {
      return schema.parse(JSON.parse(text));
    } catch {
      ctx.addIssue({ code: "custom", message: msg("Something in this part couldn't be read. Check it and try again.") });
      return z.NEVER;
    }
  });
const known = (allowed: string[]) => z.array(z.string()).default([]).transform((list) => list.filter((v) => allowed.includes(v)));

/** Lenient on purpose: a draft may be half finished. `publishProblems` holds the strict rules. */
export const productSchema = z.object({
  title: requiredText(msg("Give your piece a name. You can change it later."), 100),
  description: z.string().trim().max(5000, msg("This text is too long.")).default(""),
  story: optionalText(3000),
  categoryId: optionalText(40),
  woolType: optionalText(100),
  materials: json(z.array(z.object({ fibre: z.enum(values(FIBRES) as [string, ...string[]]), percent: z.number().int().min(1).max(100) })).max(8)),
  colors: known(values(COLORS)),
  care: known(values(CARE)),
  careNotes: optionalText(500),
  price: z.string().default("").transform((v, ctx) => {
    if (!v) return 0;
    const cents = parseEuros(v);
    if (cents === null || cents > 1_000_000) {
      ctx.addIssue({ code: "custom", message: msg("Enter an amount in euros, like 48.50.") });
      return z.NEVER;
    }
    return cents;
  }),
  isUnique: checkbox,
  madeToOrder: checkbox,
  acceptsCustom: checkbox,
  productionDays: z.string().default("0").transform((v) => (PRODUCTION_TIMES.some((p) => p.value === v) ? Number(v) : 0)),
  safetyInfo: optionalText(1000),
  shippingProfileId: optionalText(40),
  images: json(z.array(z.object({ key: z.string().max(200), alt: z.string().max(200).default(""), width: z.number().int(), height: z.number().int() })).max(MAX_PHOTOS)),
  variants: json(
    z.array(z.object({ id: z.string().max(40).optional(), size: z.string().trim().min(1).max(40), measurements: z.string().trim().max(300).default(""), quantity: z.number().int().min(0).max(999), was: z.number().int().optional() })).min(1).max(20),
  ),
});
export type ProductInput = z.output<typeof productSchema>;

export async function saveProduct(sellerId: string, id: string | null, input: ProductInput): Promise<string> {
  input.images.forEach((i) => assertOwnImage(i.key, sellerId));
  const { materials, images, price, ...fields } = input;
  // One of a kind means exactly that: a single size and never more than one in stock.
  const variants = input.isUnique ? input.variants.slice(0, 1).map((v) => ({ ...v, quantity: Math.min(v.quantity, 1) })) : input.variants;

  const [category, profile] = await Promise.all([
    input.categoryId ? db.category.findUnique({ where: { id: input.categoryId } }) : null,
    input.shippingProfileId ? db.shippingProfile.findFirst({ where: { id: input.shippingProfileId, sellerId } }) : null,
  ]);
  const { variants: _v, categoryId: _c, shippingProfileId: _s, ...plain } = fields;
  const data = {
    ...plain,
    priceCents: price,
    materials,
    materialKeys: [...new Set(materials.map((m) => m.fibre))],
    categoryId: category?.id ?? null,
    shippingProfileId: profile?.id ?? null,
  } satisfies Prisma.ProductUncheckedUpdateInput;

  let removedKeys: string[] = [];
  const productId = await db.$transaction(async (tx) => {
    let current = id ? await tx.product.findFirst({ where: { id, sellerId, status: { not: "ARCHIVED" } }, include: { images: true, variants: true } }) : null;
    if (id && !current) throw new UserError("We couldn't find this piece in your shop.");
    if (current) await tx.product.update({ where: { id: current.id }, data });
    else {
      const slug = `${slugify(input.title) || "piece"}-${randomBytes(3).toString("hex")}`;
      current = await tx.product.create({ data: { ...data, slug, sellerId }, include: { images: true, variants: true } });
    }

    removedKeys = current.images.filter((i) => !images.some((n) => n.key === i.key)).map((i) => i.key);
    await tx.productImage.deleteMany({ where: { productId: current.id } });
    await tx.productImage.createMany({ data: images.map((i, position) => ({ ...i, productId: current.id, position })) });

    // Sizes are updated in place, so carts and past orders keep pointing at the right one.
    const keep = variants.flatMap((v) => (v.id && current.variants.some((c) => c.id === v.id) ? [v.id] : []));
    await tx.productVariant.deleteMany({ where: { productId: current.id, id: { notIn: keep } } });
    for (const [position, v] of variants.entries()) {
      const row = { size: v.size, measurements: v.measurements || null, quantity: v.quantity, position };
      if (!v.id || !keep.includes(v.id)) {
        await tx.productVariant.create({ data: { ...row, productId: current.id } });
        continue;
      }
      const { quantity, ...rest } = row;
      await tx.productVariant.update({ where: { id: v.id }, data: rest });
      if (quantity === v.was) continue;
      // Someone may have bought this size while the maker had the form open. Writing the old
      // number back would sell the same piece twice, so stock only changes if it is still `was`.
      const { count } = await tx.productVariant.updateMany({ where: { id: v.id, quantity: v.was }, data: { quantity } });
      if (!count) throw new UserError("Stock for size {size} changed while you were editing, probably because of a sale. Reload the page and try again.", { size: v.size });
    }
    await syncStock([current.id], tx);
    if (current.status === "PUBLISHED") {
      // Buyers can order this right now, so it has to stay complete. Selling out is fine.
      const saved = await tx.product.findUniqueOrThrow({ where: { id: current.id }, include: forChecklist });
      const [problem] = publishProblems(saved).filter((p) => p !== NO_STOCK);
      if (problem) throw new UserError(problem);
    }
    return current.id;
  });
  await discardImages(removedKeys);
  return productId;
}

/** Deletes files nobody refers to anymore. Orders keep the photo of what was bought. */
async function discardImages(keys: string[]) {
  for (const key of keys) {
    const used = (await db.orderItem.count({ where: { imageKey: key } })) + (await db.productImage.count({ where: { key } }));
    if (!used) await deleteObject(key).catch((error) => console.error("[storage]", error));
  }
}

const forChecklist = {
  images: true, variants: true, category: true, shippingProfile: { include: { rates: true } }, seller: { include: { legal: true } },
} satisfies Prisma.ProductInclude;

const NO_STOCK = msg("Set how many are available.");

/** Everything that still has to be done before a piece can go live. Empty means ready. */
export function publishProblems(p: Prisma.ProductGetPayload<{ include: typeof forChecklist }>): string[] {
  const problems: string[] = [];
  if (!p.images.length) problems.push(msg("Add at least one photo."));
  if (p.description.length < 30) problems.push(msg("Describe the piece in a few sentences."));
  if (!p.categoryId) problems.push(msg("Choose a category."));
  if (p.priceCents < 100) problems.push(msg("Set a price of at least €1."));
  const materials = readMaterials(p.materials);
  if (!materials.length) problems.push(msg("Say what it's made of."));
  else if (materials.reduce((sum, m) => sum + m.percent, 0) !== 100) problems.push(msg("The material percentages must add up to 100."));
  if (!p.colors.length) problems.push(msg("Choose at least one colour."));
  if (!p.care.length) problems.push(msg("Choose at least one care instruction."));
  if (!p.variants.some((v) => v.quantity > 0)) problems.push(NO_STOCK);
  if (!p.shippingProfile?.rates.length) problems.push(msg("Choose where you send it and what that costs."));
  if (p.category?.slug === "baby" && !p.safetyInfo) problems.push(msg("Add safety information. It is required for baby clothing."));
  if (!p.seller.legal) problems.push(msg("Fill in your seller details under Account settings."));
  return problems;
}

export async function getChecklist(id: string, sellerId: string): Promise<string[]> {
  const product = await db.product.findFirst({ where: { id, sellerId }, include: forChecklist });
  return product ? publishProblems(product) : [];
}

export async function publishProduct(sellerId: string, id: string): Promise<void> {
  const product = await db.product.findFirst({ where: { id, sellerId }, include: forChecklist });
  if (!product || product.status === "ARCHIVED") throw new UserError("We couldn't find this piece in your shop.");
  if (product.status === "REMOVED") throw new UserError("Our team removed this piece, so it can't be published. The reason is shown on the page.");
  const problems = publishProblems(product);
  if (problems.length) throw new UserError("Your piece is saved as a draft. A few things are still missing before you can publish it.");
  await db.product.update({ where: { id }, data: { status: "PUBLISHED", publishedAt: product.publishedAt ?? new Date() } });
}

export async function pauseProduct(sellerId: string, id: string): Promise<void> {
  await db.product.updateMany({ where: { id, sellerId, status: "PUBLISHED" }, data: { status: "PAUSED" } });
}

/** Deletes a piece that was never ordered; otherwise hides it for good and keeps the history. */
export async function removeProduct(sellerId: string, id: string): Promise<void> {
  const product = await db.product.findFirst({ where: { id, sellerId }, include: { images: true, _count: { select: { orderItems: true } } } });
  if (!product) throw new UserError("We couldn't find this piece in your shop.");
  if (product._count.orderItems) {
    await db.product.update({ where: { id }, data: { status: "ARCHIVED" } });
    return;
  }
  await db.product.delete({ where: { id } });
  await discardImages(product.images.map((i) => i.key));
}
