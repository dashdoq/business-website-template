import { cookies } from "next/headers";
import { cache } from "react";
import type { Prisma } from "@/generated/prisma/client";
import { env } from "@/lib/env";
import { UserError } from "@/lib/errors";
import { quoteShipping, type ShippingQuote } from "@/lib/shipping";
import { getCurrentUser } from "./auth";
import { db } from "./db";

const COOKIE = "woolup.cart";
export const MAX_PER_LINE = 20;

export const cartInclude = {
  items: {
    orderBy: { createdAt: "asc" },
    include: {
      variant: {
        include: {
          product: {
            include: {
              images: { orderBy: { position: "asc" }, take: 1 },
              seller: { include: { user: { select: { suspendedAt: true, deletedAt: true } } } },
              shippingProfile: { include: { rates: true } },
            },
          },
        },
      },
    },
  },
} satisfies Prisma.CartInclude;

export type CartWithItems = Prisma.CartGetPayload<{ include: typeof cartInclude }>;
export type CartLine = CartWithItems["items"][number];

export const getCart = cache(async (): Promise<CartWithItems | null> => {
  const user = await getCurrentUser();
  if (user) return db.cart.findFirst({ where: { userId: user.id }, include: cartInclude, orderBy: { updatedAt: "desc" } });
  const id = (await cookies()).get(COOKIE)?.value;
  // A guest cookie never opens a cart that belongs to an account.
  return id ? db.cart.findFirst({ where: { id, userId: null }, include: cartInclude }) : null;
});

export const cartCount = cache(async () => ((await getCart())?.items ?? []).reduce((sum, i) => sum + i.quantity, 0));

async function getOrCreateCartId(): Promise<string> {
  const existing = await getCart();
  if (existing) return existing.id;
  const user = await getCurrentUser();
  const cart = await db.cart.create({ data: { userId: user?.id } });
  if (!user) {
    (await cookies()).set(COOKIE, cart.id, {
      httpOnly: true, sameSite: "lax", path: "/", maxAge: 30 * 24 * 60 * 60, secure: env().APP_URL.startsWith("https"),
    });
  }
  return cart.id;
}

/** Why a line can't be bought right now, or null when it can. */
export function lineProblem(line: Pick<CartLine, "quantity" | "variant">): { text: string; vars?: Record<string, string | number> } | null {
  const { product } = line.variant;
  const gone = product.status !== "PUBLISHED" || product.seller.status !== "ACTIVE" || product.seller.user.suspendedAt || product.seller.user.deletedAt;
  if (gone) return { text: "This piece is no longer available." };
  if (product.seller.onVacation) return { text: "This maker is taking a break. Try again later." };
  if (line.variant.quantity === 0) return { text: "Someone else just bought this piece." };
  if (line.variant.quantity < line.quantity) return { text: "Only {count} left. Lower the quantity to continue.", vars: { count: line.variant.quantity } };
  return null;
}

export async function addToCart(variantId: string, quantity: number): Promise<void> {
  const variant = await db.productVariant.findUnique({ where: { id: variantId }, include: cartInclude.items.include.variant.include });
  if (!variant) throw new UserError("This piece is no longer available.");
  const user = await getCurrentUser();
  if (user && variant.product.seller.userId === user.id) throw new UserError("This is your own piece, so you can't buy it.");

  const cartId = await getOrCreateCartId();
  const current = await db.cartItem.findUnique({ where: { cartId_variantId: { cartId, variantId } } });
  const wanted = Math.min((current?.quantity ?? 0) + quantity, MAX_PER_LINE);
  // Asking again for the last piece shouldn't fail when it is already in the cart.
  const target = current ? Math.min(wanted, Math.max(variant.quantity, 1)) : wanted;
  const problem = lineProblem({ quantity: target, variant });
  if (problem) throw new UserError(problem.text, problem.vars);
  await db.$transaction([
    db.cartItem.upsert({ where: { cartId_variantId: { cartId, variantId } }, create: { cartId, variantId, quantity: target }, update: { quantity: target } }),
    db.cart.update({ where: { id: cartId }, data: { updatedAt: new Date() } }),
  ]);
}

/** Zero removes the line. Only ever touches the visitor's own cart. */
export async function setQuantity(itemId: string, quantity: number): Promise<void> {
  const cart = await getCart();
  if (!cart) return;
  const mine = { id: itemId, cartId: cart.id };
  if (quantity <= 0) await db.cartItem.deleteMany({ where: mine });
  else await db.cartItem.updateMany({ where: mine, data: { quantity: Math.min(quantity, MAX_PER_LINE) } });
}

/** Called after logging in: what a guest collected moves into their account. */
export async function mergeGuestCart(userId: string): Promise<void> {
  const jar = await cookies();
  const id = jar.get(COOKIE)?.value;
  if (!id) return;
  jar.delete(COOKIE);
  const guest = await db.cart.findFirst({ where: { id, userId: null }, include: { items: true } });
  if (!guest) return;
  const own = await db.cart.findFirst({ where: { userId }, include: { items: true }, orderBy: { updatedAt: "desc" } });
  if (!own) {
    await db.cart.update({ where: { id }, data: { userId } });
    return;
  }
  const known = new Set(own.items.map((i) => i.variantId));
  await db.$transaction([
    db.cartItem.createMany({ data: guest.items.filter((i) => !known.has(i.variantId)).map((i) => ({ cartId: own.id, variantId: i.variantId, quantity: i.quantity })) }),
    db.cart.delete({ where: { id } }),
  ]);
}

export type SellerGroup = {
  seller: CartLine["variant"]["product"]["seller"];
  lines: CartLine[];
  itemsCents: number;
  shipping: ShippingQuote | null;
};

/** One group per maker, because each maker sends their own parcel. */
export function groupBySeller(lines: CartLine[], country: string): SellerGroup[] {
  const groups = new Map<string, CartLine[]>();
  for (const line of lines) {
    const id = line.variant.product.sellerId;
    groups.set(id, [...(groups.get(id) ?? []), line]);
  }
  return [...groups.values()].map((group) => ({
    seller: group[0]!.variant.product.seller,
    lines: group,
    itemsCents: group.reduce((sum, l) => sum + l.quantity * l.variant.product.priceCents, 0),
    shipping: quoteShipping(
      group.map((l) => ({
        quantity: l.quantity,
        productionDays: l.variant.product.productionDays,
        rate: l.variant.product.shippingProfile?.rates.find((r) => r.country === country),
      })),
    ),
  }));
}
