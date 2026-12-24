import { Link } from "@/components/link";
import { PageHeader } from "@/components/ui/layout";
import { getT } from "@/i18n/server";
import { countryOptions } from "@/lib/countries";
import { requireSeller } from "@/server/auth";
import { db } from "@/server/db";
import { LegalForm } from "./legal-form";

export const metadata = { title: "Seller details" };

export default async function SellerDetails() {
  const { user, seller } = await requireSeller();
  const { t, locale } = await getT();
  const s = await db.sellerProfile.findUniqueOrThrow({ where: { id: seller.id }, include: { legal: true } });
  const { tinEnc, birthDateEnc, ...legal } = s.legal ?? { tinEnc: null, birthDateEnc: null };
  return (
    <>
      <PageHeader title={t("Seller details")} description={<>{t("European law requires marketplaces to know who sells through them.")} <Link href="/privacy" className="link">{t("How we handle your data")}</Link></>} />
      <LegalForm
        sellerType={s.sellerType}
        values={{ country: s.country, contactEmail: user.email, ...legal }}
        // Whether something is stored, never the value itself.
        stored={{ tin: !!tinEnc, birthDate: !!birthDateEnc }}
        countries={countryOptions(locale)}
      />
    </>
  );
}
