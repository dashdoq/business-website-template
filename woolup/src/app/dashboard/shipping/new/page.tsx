import { PageHeader } from "@/components/ui/layout";
import { getT } from "@/i18n/server";
import { requireSeller } from "@/server/auth";
import { db } from "@/server/db";
import { ShippingEditor } from "../editor";

export const metadata = { title: "Add a shipping profile" };

export default async function NewShipping() {
  const { seller } = await requireSeller();
  const { t } = await getT();
  const { country } = await db.sellerProfile.findUniqueOrThrow({ where: { id: seller.id }, select: { country: true } });
  return (
    <>
      <PageHeader title={t("Add a shipping profile")} />
      <ShippingEditor home={country} />
    </>
  );
}
