import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ProductGrid } from "@/components/shop/product-card";
import { Container, EmptyState } from "@/components/ui/layout";
import { alternates, getT } from "@/i18n/server";
import { VISIBLE, cardSelect } from "@/server/catalog";
import { db } from "@/server/db";

type Props = { params: Promise<{ slug: string }> };

const load = cache(async (slug: string) => {
  const collection = await db.collection.findFirst({ where: { slug, active: true }, include: { products: { where: { product: VISIBLE }, orderBy: { position: "asc" }, include: { product: { select: cardSelect } } } } });
  if (!collection) notFound();
  return collection;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await load((await params).slug);
  return { title: c.title, description: c.description ?? undefined, alternates: await alternates(`/collection/${c.slug}`) };
}

export default async function CollectionPage({ params }: Props) {
  const c = await load((await params).slug);
  const { t } = await getT();
  return (
    <Container className="pt-9 pb-24 md:pt-13">
      <h1 className="text-title">{c.title}</h1>
      {c.description && <p className="mt-3 max-w-2xl text-lg text-muted">{c.description}</p>}
      <div className="mt-10">{c.products.length ? <ProductGrid heading="h2" products={c.products.map((p) => p.product)} priorityCount={4} /> : <EmptyState title={t("Everything here is gone")}>{t("New pieces are added regularly.")}</EmptyState>}</div>
    </Container>
  );
}
