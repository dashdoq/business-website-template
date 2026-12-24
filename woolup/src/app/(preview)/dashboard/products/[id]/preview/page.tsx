import { notFound } from "next/navigation";
import { ProductView } from "@/components/shop/product-view";
import { ActionButton } from "@/components/ui/action-button";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/layout";
import { getT } from "@/i18n/server";
import { publish } from "@/app/dashboard/actions";
import { requireSeller } from "@/server/auth";
import { findProductBySlug } from "@/server/catalog";
import { db } from "@/server/db";
import { getChecklist } from "@/server/products";

export const metadata = { title: "Preview", robots: { index: false } };

export default async function PreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { user, seller } = await requireSeller();
  const { t } = await getT();
  const own = await db.product.findFirst({ where: { id: (await params).id, sellerId: seller.id, status: { not: "ARCHIVED" } }, select: { slug: true } });
  const product = own && (await findProductBySlug(own.slug));
  if (!product) notFound();
  const missing = await getChecklist(product.id, seller.id);
  return (
    <>
      <header className="sticky top-0 z-40 bg-charcoal text-ivory">
        <Container className="flex flex-wrap items-center justify-between gap-3 py-3">
          <p>{product.status === "PUBLISHED" ? t("This is how buyers see it.") : missing.length ? t("Preview. A few things are still missing before you can publish it.") : t("Preview. Buyers can't see this yet.")}</p>
          <div className="flex items-center gap-4">
            <ButtonLink href={`/dashboard/products/${product.id}`} size="sm" variant="secondary" className="border-ivory text-ivory hover:border-ivory hover:bg-ivory hover:text-charcoal">{t("Back to editing")}</ButtonLink>
            {product.status !== "PUBLISHED" && !missing.length && <ActionButton action={publish} fields={{ id: product.id }} size="sm">{t("Publish")}</ActionButton>}
          </div>
        </Container>
      </header>
      <main id="content"><ProductView product={product} country={user.country} preview /></main>
    </>
  );
}
