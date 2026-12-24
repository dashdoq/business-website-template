import { notFound } from "next/navigation";
import { Link } from "@/components/link";
import { ActionButton, ConfirmButton } from "@/components/ui/action-button";
import { ButtonLink } from "@/components/ui/button";
import { Notice, PageHeader, Status } from "@/components/ui/layout";
import { getT } from "@/i18n/server";
import { readMaterials } from "@/lib/catalog";
import { PRODUCT_STATUS } from "@/lib/labels";
import { centsToInput } from "@/lib/money";
import { requireSeller } from "@/server/auth";
import { db } from "@/server/db";
import { canSeeMarketplace } from "@/server/launch";
import { getChecklist } from "@/server/products";
import { pause, remove } from "../../actions";
import { ProductEditor } from "../editor";
import { editorOptions } from "../load";

export const metadata = { title: "Edit product" };

export default async function EditProduct({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  const { seller } = await requireSeller();
  const { t } = await getT();
  const { saved } = await searchParams;
  const p = await db.product.findFirst({
    where: { id: (await params).id, sellerId: seller.id, status: { not: "ARCHIVED" } },
    include: { images: { orderBy: { position: "asc" } }, variants: { orderBy: { position: "asc" } } },
  });
  if (!p) notFound();
  const [missing, options, market] = await Promise.all([getChecklist(p.id, seller.id), editorOptions(seller.id), canSeeMarketplace()]);
  const status = PRODUCT_STATUS[p.status]!;
  const published = p.status === "PUBLISHED";
  return (
    <>
      <Link href="/dashboard/products" className="link">{t("All products")}</Link>
      <PageHeader
        className="mt-4"
        title={p.title}
        description={<Status tone={status.tone}>{t(status.label)}</Status>}
        actions={
          <>
            {published && market && <ButtonLink href={`/product/${p.slug}`} variant="secondary" size="sm">{t("View page")}</ButtonLink>}
            {published && <ActionButton action={pause} fields={{ id: p.id }} variant="secondary" size="sm">{t("Pause")}</ActionButton>}
            <ConfirmButton action={remove} fields={{ id: p.id }} variant="quiet" label={t("Delete")} title={t("Delete “{title}”?", { title: p.title })} body={t("It disappears from your shop. Past orders keep their details.")} confirmLabel={t("Delete")} />
          </>
        }
      />
      <div className="mb-9 max-w-3xl space-y-4 empty:hidden">
        {p.status === "REMOVED" && <Notice tone="bad" title={t("Our team removed this piece")}>{p.moderationReason}</Notice>}
        {saved === "published" && published && <Notice tone="good" title={market ? t("It's for sale. Good luck!") : t("Ready for opening day")}>{t("Share the link with people who like your work.")}</Notice>}
        {saved === "1" && <Notice tone="good">{t("Saved.")}</Notice>}
        {missing.length > 0 && (
          <Notice tone="attention" title={saved === "incomplete" ? t("Saved as a draft. Before you can publish it:") : published ? t("Buyers would like to know more:") : t("Before you can publish it:")}>
            <ul className="list-disc space-y-0.5 pl-5">{missing.map((m) => <li key={m}>{t(m)}</li>)}</ul>
          </Notice>
        )}
      </div>
      <ProductEditor
        // Saving changes the stock numbers the form compares with, so start again from what was stored.
        key={p.updatedAt.getTime()}
        {...options}
        product={{
          id: p.id, title: p.title, description: p.description, story: p.story ?? "", categoryId: p.categoryId ?? "", price: p.priceCents ? centsToInput(p.priceCents) : "",
          woolType: p.woolType ?? "", materials: readMaterials(p.materials), colors: p.colors, care: p.care, careNotes: p.careNotes ?? "", isUnique: p.isUnique, madeToOrder: p.madeToOrder,
          acceptsCustom: p.acceptsCustom, productionDays: p.productionDays, safetyInfo: p.safetyInfo ?? "", shippingProfileId: p.shippingProfileId ?? "", published,
          images: p.images.map(({ key, alt, width, height }) => ({ key, alt, width, height })),
          variants: p.variants.map((v) => ({ id: v.id, size: v.size, measurements: v.measurements ?? "", quantity: v.quantity, was: v.quantity })),
        }}
      />
    </>
  );
}
