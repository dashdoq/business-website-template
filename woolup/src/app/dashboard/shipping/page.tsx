import { Link } from "@/components/link";
import { ConfirmButton } from "@/components/ui/action-button";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState, PageHeader } from "@/components/ui/layout";
import { getT } from "@/i18n/server";
import { requireSeller } from "@/server/auth";
import { db } from "@/server/db";
import { deleteShipping } from "../actions";

export const metadata = { title: "Shipping" };

export default async function Shipping() {
  const { seller } = await requireSeller();
  const { t, tn, money } = await getT();
  const profiles = await db.shippingProfile.findMany({ where: { sellerId: seller.id }, orderBy: { createdAt: "asc" }, include: { rates: true, _count: { select: { products: { where: { status: { not: "ARCHIVED" } } } } } } });
  return (
    <>
      <PageHeader title={t("Shipping")} description={t("A profile says where you send to, what it costs and how long the post takes. Make one for letters and one for parcels, for example.")} actions={<ButtonLink href="/dashboard/shipping/new">{t("Add a profile")}</ButtonLink>} />
      {profiles.length ? (
        <ul className="border-t border-line">
          {profiles.map((p) => {
            const prices = p.rates.map((r) => r.firstItemCents);
            return (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-b border-line py-5">
                <div>
                  <Link href={`/dashboard/shipping/${p.id}`} className="link text-lg font-semibold">{p.name}</Link>
                  <p className="text-muted">{tn(p.rates.length, { one: "{count} country", other: "{count} countries" })}, {t("from {price}", { price: money(Math.min(...prices)) })}. {tn(p._count.products, { one: "Used by {count} piece", other: "Used by {count} pieces" })}</p>
                </div>
                <div className="flex items-center gap-5">
                  <ButtonLink href={`/dashboard/shipping/${p.id}`} variant="secondary" size="sm">{t("Edit")}</ButtonLink>
                  <ConfirmButton action={deleteShipping} fields={{ id: p.id }} variant="quiet" label={t("Delete")} title={t("Delete “{name}”?", { name: p.name })} confirmLabel={t("Delete")} />
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState title={t("Where would you like to send your work?")} action={<ButtonLink href="/dashboard/shipping/new">{t("Add your first profile")}</ButtonLink>}>{t("You need one profile before you can publish a piece. Your post office's website lists the prices.")}</EmptyState>
      )}
    </>
  );
}
