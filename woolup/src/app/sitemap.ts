import type { MetadataRoute } from "next";
import { env } from "@/lib/env";
import { VISIBLE, activeCategories } from "@/server/catalog";
import { db } from "@/server/db";
import { isLive } from "@/server/settings";

export const dynamic = "force-dynamic";

/** Before launch this lists the public pages only, so nothing about the marketplace leaks out. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const page = (path: string, lastModified?: Date) => ({ url: `${env().APP_URL}${path}`, lastModified });
  const always = ["/", "/contact", "/privacy", "/terms", "/cookies", "/legal-notice"].map((p) => page(p));
  if (!(await isLive())) return always;

  const [categories, products, makers, collections] = await Promise.all([
    activeCategories(),
    db.product.findMany({ where: VISIBLE, select: { slug: true, updatedAt: true }, orderBy: { publishedAt: "desc" }, take: 45_000 }),
    db.sellerProfile.findMany({ where: { status: "ACTIVE", products: { some: { status: "PUBLISHED" } } }, select: { slug: true, updatedAt: true }, take: 4_000 }),
    db.collection.findMany({ where: { active: true }, select: { slug: true } }),
  ]);
  return [
    ...always,
    ...["/shop", "/makers", "/sell", "/badges", "/withdrawal", "/seller-terms"].map((p) => page(p)),
    ...categories.map((c) => page(`/shop?category=${c.slug}`)),
    ...collections.map((c) => page(`/collection/${c.slug}`)),
    ...products.map((p) => page(`/product/${p.slug}`, p.updatedAt)),
    ...makers.map((m) => page(`/maker/${m.slug}`, m.updatedAt)),
  ];
}
