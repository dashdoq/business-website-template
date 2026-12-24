import type { Metadata } from "next";
import { BadgePatch } from "@/components/brand/badge";
import { OpenShopFields } from "@/components/shop/open-shop-fields";
import { SimplePage } from "@/components/site/simple-page";
import { ActionForm, SubmitButton, TextField } from "@/components/ui/form";
import { ButtonLink } from "@/components/ui/button";
import { getT } from "@/i18n/server";
import { findInvitation } from "@/server/preregistration";
import { activateShop } from "./actions";

export const metadata: Metadata = { title: "Open your shop", robots: { index: false }, referrer: "no-referrer" };

export default async function ActivatePage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { t } = await getT();
  const { token = "" } = await searchParams;
  const invitation = await findInvitation(token);
  if (!invitation) {
    return (
      <SimplePage title={t("This invitation doesn't work anymore")} intro={<p>{t("It may have expired, or you already used it. If you opened your shop before, just log in. Otherwise write to us and we'll send you a new one.")}</p>}>
        <div className="flex flex-wrap gap-4">
          <ButtonLink href="/login?next=/dashboard">{t("Log in")}</ButtonLink>
          <ButtonLink href="/contact" variant="secondary">{t("Contact us")}</ButtonLink>
        </div>
      </SimplePage>
    );
  }
  return (
    <SimplePage title={t("Welcome back, {name}", { name: invitation.firstName })} intro={<p>{t("Your shop is ready to open, and your Founding Maker badge comes with it.")}</p>}>
      <BadgePatch type="FOUNDING_MAKER" className="mb-9 -rotate-2" />
      <ActionForm action={activateShop}>
        <input type="hidden" name="token" value={token} />
        <OpenShopFields />
        <div>
          <p className="mb-1.5 font-semibold">{t("Email address")}</p>
          <p className="text-muted">{invitation.email}</p>
        </div>
        <TextField name="password" type="password" label={t("Choose a password")} hint={t("At least 10 characters. A few unrelated words work well.")} autoComplete="new-password" />
        <SubmitButton size="lg">{t("Open my shop")}</SubmitButton>
      </ActionForm>
    </SimplePage>
  );
}
