import { ActionForm, CheckboxField, SelectField, SubmitButton, TextArea, TextField } from "@/components/ui/form";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader, Panel } from "@/components/ui/layout";
import { PhotoField } from "@/components/ui/photo-field";
import { getT } from "@/i18n/server";
import { countryOptions } from "@/lib/countries";
import { requireSeller } from "@/server/auth";
import { db } from "@/server/db";
import { canSeeMarketplace } from "@/server/launch";
import { saveShop } from "../actions";

export const metadata = { title: "Shop page" };

export default async function ShopSettings() {
  const { seller } = await requireSeller();
  const { t, locale } = await getT();
  const s = await db.sellerProfile.findUniqueOrThrow({ where: { id: seller.id } });
  return (
    <>
      <PageHeader title={t("Shop page")} description={t("People buy from people. Show them who's behind the needles.")} actions={(await canSeeMarketplace()) && <ButtonLink href={`/maker/${s.slug}`} variant="secondary">{t("View my shop")}</ButtonLink>} />
      <ActionForm action={saveShop} className="max-w-2xl space-y-0">
        <Panel title={t("Photos")}>
          <div className="space-y-8">
            <PhotoField name="avatarKey" shape="round" label={t("Your photo")} hint={t("A photo of you works better than a logo.")} defaultValue={s.avatarKey} />
            <PhotoField name="coverKey" label={t("Cover photo")} hint={t("Your workplace, your yarn, the view from your window. A wide photo fits best.")} defaultValue={s.coverKey} />
          </div>
        </Panel>
        <Panel title={t("About you")}>
          <div className="space-y-6">
            <TextField name="shopName" label={t("Shop name")} defaultValue={s.shopName} maxLength={50} hint={t("Your web address stays /maker/{slug}, so links you've shared keep working.", { slug: s.slug })} />
            <TextField name="tagline" label={t("In one sentence")} optional defaultValue={s.tagline ?? ""} maxLength={100} placeholder={t("Colourwork mittens from the Estonian coast")} />
            <TextArea name="story" label={t("Your story")} optional rows={9} maxLength={4000} defaultValue={s.story ?? ""} hint={t("How did you start? What do you love to make? Write it the way you'd tell it to a neighbour.")} />
            <div className="grid gap-6 sm:grid-cols-2">
              <TextField name="city" label={t("Town or city")} optional defaultValue={s.city ?? ""} maxLength={80} />
              <SelectField name="country" label={t("Country")} options={countryOptions(locale)} defaultValue={s.country} />
            </div>
            <TextField name="experienceYears" type="number" min={0} max={90} label={t("Years of knitting")} optional defaultValue={s.experienceYears ?? ""} className="max-w-48" />
          </div>
        </Panel>
        <Panel title={t("Taking a break")}>
          <CheckboxField name="onVacation" defaultChecked={s.onVacation} label={t("Pause my shop")} hint={t("Your pieces stay visible, but nobody can order until you're back.")} />
        </Panel>
        <SubmitButton>{t("Save changes")}</SubmitButton>
      </ActionForm>
    </>
  );
}
