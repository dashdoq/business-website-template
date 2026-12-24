import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/layout";
import { getT } from "@/i18n/server";
import { centsToInput } from "@/lib/money";
import { requireSeller } from "@/server/auth";
import { db } from "@/server/db";
import { ShippingEditor } from "../editor";

export const metadata = { title: "Edit shipping profile" };

export default async function EditShipping({ params }: { params: Promise<{ id: string }> }) {
  const { seller } = await requireSeller();
  const { t } = await getT();
  const profile = await db.shippingProfile.findFirst({ where: { id: (await params).id, sellerId: seller.id }, include: { rates: true, seller: { select: { country: true } } } });
  if (!profile) notFound();
  return (
    <>
      <PageHeader title={profile.name} description={t("Changes apply to new orders only.")} />
      <ShippingEditor
        id={profile.id}
        name={profile.name}
        home={profile.seller.country}
        rates={profile.rates.map((r) => ({ country: r.country, first: r.firstItemCents ? centsToInput(r.firstItemCents) : "", extra: r.extraItemCents ? centsToInput(r.extraItemCents) : "", minDays: String(r.minDays), maxDays: String(r.maxDays) }))}
      />
    </>
  );
}
