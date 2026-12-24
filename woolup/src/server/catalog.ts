import { cache } from "react";
import type { Prisma } from "@/generated/prisma/client";
import { COLORS, FIBRES, PRODUCTION_TIMES, SORTS } from "@/lib/catalog";
import { isEuCountry } from "@/lib/countries";
import { startOfUtcDay } from "@/lib/dates";
import { parseEuros } from "@/lib/money";
import { db } from "./db";

export const activeCategories = cache(() => db.category.findMany({ where: { active: true }, orderBy: { position: "asc" } }));

/** The single definition of what the public may see. */
export const VISIBLE: Prisma.ProductWhereInput = {
  status: "PUBLISHED",
  seller: { status: "ACTIVE", user: { suspendedAt: null, deletedAt: null } },
};

export const cardSelect = {
  id: true,
  slug: true,
  title: true,
  priceCents: true,
  inStock: true,
  isUnique: true,
  madeToOrder: true,
  images: { orderBy: { position: "asc" }, take: 2, select: { key: true, alt: true } },
  seller: { select: { slug: true, shopName: true, country: true, badges: { where: { revokedAt: null }, select: { type: true } } } },
} satisfies Prisma.ProductSelect;

export type ProductCardData = Prisma.ProductGetPayload<{ select: typeof cardSelect }>;

type RawParams = Record<string, string | string[] | undefined>;
export type ProductFilters = {
  q?: string; category?: string; country?: string; material: string[]; color: string[]; size?: string;
  min?: number; max?: number; available: boolean; within?: number; shipsTo?: string; rating?: number; sort: string;
};

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
const all = (v: string | string[] | undefined) => (Array.isArray(v) ? v : v ? [v] : []);

/** Query strings come from anyone, so unknown values are dropped instead of trusted. */
export function readFilters(params: RawParams): ProductFilters {
  const country = first(params.country);
  const shipsTo = first(params.shipsTo);
  const rating = Number(first(params.rating));
  const within = first(params.within);
  return {
    q: first(params.q)?.slice(0, 100),
    category: first(params.category)?.slice(0, 60),
    country: isEuCountry(country) ? country : undefined,
    material: all(params.material).filter((m) => FIBRES.some((f) => f.value === m)),
    color: all(params.color).filter((c) => COLORS.some((o) => o.value === c)),
    size: first(params.size)?.slice(0, 40),
    min: parseEuros(first(params.min) ?? "") ?? undefined,
    max: parseEuros(first(params.max) ?? "") ?? undefined,
    available: first(params.available) === "on",
    within: PRODUCTION_TIMES.some((p) => p.value === within) ? Number(within) : undefined,
    shipsTo: isEuCountry(shipsTo) ? shipsTo : undefined,
    rating: rating >= 1 && rating <= 5 ? rating : undefined,
    sort: SORTS.find((s) => s.value === first(params.sort))?.value ?? "new",
  };
}

function where(f: ProductFilters): Prisma.ProductWhereInput {
  const words = (f.q ?? "").split(/\s+/).filter(Boolean).slice(0, 6);
  const contains = (value: string) => ({ contains: value, mode: "insensitive" as const });
  return {
    AND: [
      VISIBLE,
      ...words.map((w) => ({
        OR: [
          { title: contains(w) },
          { description: contains(w) },
          { woolType: contains(w) },
          { category: { name: contains(w) } },
          { seller: { shopName: contains(w) } },
          { materialKeys: { has: w.toLowerCase() } },
          { colors: { has: w.toLowerCase() } },
        ],
      })),
    ],
    category: f.category ? { slug: f.category } : undefined,
    materialKeys: f.material.length ? { hasSome: f.material } : undefined,
    colors: f.color.length ? { hasSome: f.color } : undefined,
    priceCents: f.min !== undefined || f.max !== undefined ? { gte: f.min, lte: f.max } : undefined,
    productionDays: f.within !== undefined ? { lte: f.within } : undefined,
    inStock: f.available || undefined,
    variants: f.size ? { some: { size: f.size, quantity: f.available ? { gt: 0 } : undefined } } : undefined,
    seller: f.country || f.rating ? { country: f.country, ratingAverage: f.rating ? { gte: f.rating } : undefined } : undefined,
    shippingProfile: f.shipsTo ? { rates: { some: { country: f.shipsTo } } } : undefined,
  };
}

const ORDER: Record<string, Prisma.ProductOrderByWithRelationInput[]> = {
  new: [{ inStock: "desc" }, { publishedAt: "desc" }, { id: "asc" }],
  popular: [{ inStock: "desc" }, { favoriteCount: "desc" }, { soldCount: "desc" }, { id: "asc" }],
  "price-asc": [{ priceCents: "asc" }, { id: "asc" }],
  "price-desc": [{ priceCents: "desc" }, { id: "asc" }],
};

export async function searchProducts(filters: ProductFilters, page: number, pageSize: number) {
  const condition = where(filters);
  const [items, total] = await Promise.all([
    db.product.findMany({ where: condition, select: cardSelect, orderBy: ORDER[filters.sort], skip: (page - 1) * pageSize, take: pageSize }),
    db.product.count({ where: condition }),
  ]);
  return { items, total };
}

export const listProducts = (condition: Prisma.ProductWhereInput, orderBy: Prisma.ProductOrderByWithRelationInput[], take: number) =>
  db.product.findMany({ where: { AND: [VISIBLE, condition] }, select: cardSelect, orderBy, take });

/** The same kind of thing first, then pieces in the same yarn or colour, always by someone else. */
export async function relatedProducts(p: { sellerId: string; categoryId: string | null; materialKeys: string[]; colors: string[] }, take = 4) {
  const others = { sellerId: { not: p.sellerId }, inStock: true };
  const order: Prisma.ProductOrderByWithRelationInput[] = [{ favoriteCount: "desc" }, { publishedAt: "desc" }];
  const same = await listProducts({ ...others, categoryId: p.categoryId }, order, take);
  if (same.length === take) return same;
  const alike = { OR: [{ materialKeys: { hasSome: p.materialKeys } }, { colors: { hasSome: p.colors } }] };
  return [...same, ...(await listProducts({ ...others, ...alike, id: { notIn: same.map((s) => s.id) } }, order, take - same.length))];
}

export const sellerCardSelect = {
  id: true, slug: true, shopName: true, country: true, city: true, tagline: true, story: true, avatarKey: true,
  ratingAverage: true, ratingCount: true,
  badges: { where: { revokedAt: null }, select: { type: true } },
  products: { where: { status: "PUBLISHED" }, orderBy: { publishedAt: "desc" }, take: 3, select: { slug: true, title: true, images: { orderBy: { position: "asc" }, take: 1, select: { key: true, alt: true } } } },
} satisfies Prisma.SellerProfileSelect;
export type SellerCardData = Prisma.SellerProfileGetPayload<{ select: typeof sellerCardSelect }>;

export const findProductBySlug = cache((slug: string) =>
  db.product.findUnique({
    where: { slug },
    include: {
      category: true,
      images: { orderBy: { position: "asc" } },
      variants: { orderBy: { position: "asc" } },
      shippingProfile: { include: { rates: true } },
      seller: { include: { badges: { where: { revokedAt: null } }, legal: true, user: { select: { suspendedAt: true, deletedAt: true } } } },
    },
  }),
);
export type ProductDetails = NonNullable<Awaited<ReturnType<typeof findProductBySlug>>>;

export async function countView(productId: string): Promise<void> {
  const day = startOfUtcDay();
  await db.$transaction([
    db.productViewDaily.upsert({ where: { productId_day: { productId, day } }, create: { productId, day, count: 1 }, update: { count: { increment: 1 } } }),
    // Raw, so that a visit doesn't bump `updatedAt`.
    db.$executeRaw`UPDATE "Product" SET "viewCount" = "viewCount" + 1 WHERE "id" = ${productId}`,
  ]);
}

/** Ids of the pieces this person saved, for drawing the hearts. */
export const favoriteIds = cache(async (userId: string | undefined): Promise<Set<string>> => {
  if (!userId) return new Set();
  const rows = await db.favorite.findMany({ where: { userId }, select: { productId: true } });
  return new Set(rows.map((r) => r.productId));
});

let demo: { at: number; value: Promise<boolean> } | undefined;

/** Example makers must never pass for real ones, so the site says so for as long as they exist. */
export function hasDemoData(): Promise<boolean> {
  if (!demo || Date.now() - demo.at > 60_000) {
    demo = { at: Date.now(), value: db.user.findFirst({ where: { isDemo: true }, select: { id: true } }).then(Boolean, () => false) };
  }
  return demo.value;
}
