import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { Link } from "@/components/link";
import { OpenShopFields } from "@/components/shop/open-shop-fields";
import { ActionForm, SelectField, SubmitButton } from "@/components/ui/form";
import { ButtonLink } from "@/components/ui/button";
import { Container, Notice } from "@/components/ui/layout";
import { alternates, getT } from "@/i18n/server";
import { countryOptions } from "@/lib/countries";
import { getCurrentUser } from "@/server/auth";
import { getSettings } from "@/server/settings";
import { openMyShop } from "../../activate/actions";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Sell your knitting"), description: t("Open a free shop and sell your handmade knitwear to buyers in 27 countries. You pay a commission only when you sell."), alternates: await alternates("/sell") };
}

export default async function SellPage() {
  const { t, path, locale } = await getT();
  const [user, { commerce }] = await Promise.all([getCurrentUser(), getSettings()]);
  if (user?.seller && user.seller.status !== "CLOSED") redirect(path("/dashboard"));
  return (
    <Container className="grid items-start gap-x-20 gap-y-12 pt-9 pb-24 md:pt-13 lg:grid-cols-2">
      <div className="lg:sticky lg:top-36">
        <div className="relative aspect-4/3 overflow-hidden rounded-xs bg-cream"><Image src="/images/making.webp" alt={t("A colourwork band on the needles with two balls of yarn")} fill preload sizes="(min-width: 1024px) 45vw, 100vw" className="object-cover" /></div>
        <h1 className="mt-9 text-title">{t("Open your shop")}</h1>
        <p className="mt-4 text-lg text-muted">
          {t("It's free to open and free to list. When you sell something, woolup keeps {percent}% of the price and delivery cost. The rest is yours.", { percent: commerce.commissionBps / 100 })}
        </p>
        <Link href="/seller-terms" className="link mt-3 inline-block">{t("Read the maker terms")}</Link>
      </div>
      <div className="lg:pt-4">
        {user ? (
          user.emailVerifiedAt ? (
            <ActionForm action={openMyShop}>
              <OpenShopFields />
              <SelectField name="country" label={t("Country you live in")} placeholder={t("Choose a country")} options={countryOptions(locale)} defaultValue={user.country ?? ""} />
              <SubmitButton size="lg">{t("Open my shop")}</SubmitButton>
            </ActionForm>
          ) : (
            <Notice tone="attention" title={t("Confirm your email address first")}>{t("Buyers' messages and orders arrive there. Click the link we sent you, then come back to this page.")} <Link href="/account" className="link">{t("Send the link again")}</Link></Notice>
          )
        ) : (
          <div>
            <h2 className="text-heading">{t("First, an account")}</h2>
            <p className="mt-2 text-muted">{t("You use the same account to buy and to sell.")}</p>
            <div className="mt-6 flex flex-wrap gap-4">
              <ButtonLink href="/register?next=/sell" size="lg">{t("Create an account")}</ButtonLink>
              <ButtonLink href="/login?next=/sell" size="lg" variant="secondary">{t("Log in")}</ButtonLink>
            </div>
          </div>
        )}
      </div>
    </Container>
  );
}
