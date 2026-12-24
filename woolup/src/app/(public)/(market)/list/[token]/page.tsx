import { notFound } from "next/navigation";
import { ProductGrid } from "@/components/shop/product-card";
import { Container, EmptyState } from "@/components/ui/layout";
import { getT } from "@/i18n/server";
import { VISIBLE, cardSelect } from "@/server/catalog";
import { db } from "@/server/db";

export const metadata = { title: "A wish list", robots: { index: false }, referrer: "no-referrer" as const };

export default async function SharedList({ params }: { params: Promise<{ token: string }> }) {
  const { t } = await getT();
  const list = await db.wishlist.findUnique({ where: { shareToken: (await params).token }, include: { user: { select: { name: true } }, items: { where: { product: VISIBLE }, orderBy: { createdAt: "desc" }, include: { product: { select: cardSelect } } } } });
  if (!list) notFound();
  return (
    <Container className="pt-9 pb-24 md:pt-13">
      <h1 className="text-title">{list.name}</h1>
      <p className="mt-3 mb-10 text-lg text-muted">{t("A wish list by {name}", { name: list.user.name.split(" ")[0]! })}</p>
      {list.items.length ? <ProductGrid heading="h2" products={list.items.map((i) => i.product)} /> : <EmptyState title={t("This list is empty")} />}
    </Container>
  );
}
