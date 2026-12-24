import { ActionButton } from "@/components/ui/action-button";
import { ActionForm, CheckboxField, SelectField, SubmitButton, TextField } from "@/components/ui/form";
import { Notice, PageHeader, Panel } from "@/components/ui/layout";
import { LOCALES } from "@/i18n/config";
import { getT } from "@/i18n/server";
import { countryOptions } from "@/lib/countries";
import { requireUser } from "@/server/auth";
import { resendVerification } from "../(auth)/actions";
import { changeEmail, changePassword, saveSettings } from "./actions";

export const metadata = { title: "Account settings" };

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const user = await requireUser();
  const { t, locale } = await getT();
  const languages = LOCALES.filter((l) => l.enabled);
  return (
    <>
      <PageHeader title={(await searchParams).welcome ? t("Welcome, {name}", { name: user.name.split(" ")[0]! }) : t("Account settings")} />
      {!user.emailVerifiedAt && (
        <Notice tone="attention" title={t("Confirm your email address")} className="mb-9 max-w-2xl">
          <p className="mb-2">{t("We sent a link to {email}. You need it to order, to write to makers and to open a shop.", { email: user.email })}</p>
          <ActionButton action={resendVerification} variant="secondary" size="sm">{t("Send the link again")}</ActionButton>
        </Notice>
      )}
      <Panel title={t("About you")}>
        <ActionForm action={saveSettings} className="max-w-md">
          <TextField name="name" label={t("Name")} defaultValue={user.name} autoComplete="name" hint={t("Makers see your name when you order or write to them. Reviews show only your first name.")} />
          <SelectField name="country" label={t("Country")} placeholder={t("Choose a country")} options={countryOptions(locale)} defaultValue={user.country ?? ""} />
          {languages.length > 1 && <SelectField name="locale" label={t("Language of our emails")} options={languages.map((l) => ({ value: l.code, label: l.name }))} defaultValue={user.locale} />}
          <CheckboxField name="marketing" label={t("Email me now and then about new makers and collections.")} defaultChecked={!!user.marketingConsentAt} />
          <SubmitButton>{t("Save changes")}</SubmitButton>
        </ActionForm>
      </Panel>
      <Panel title={t("Email address")} description={t("You log in with {email}.", { email: user.email })}>
        <ActionForm action={changeEmail} resetOnSuccess className="max-w-md">
          <TextField name="email" type="email" label={t("New email address")} autoComplete="email" />
          <TextField name="current" type="password" label={t("Your password")} autoComplete="current-password" />
          <SubmitButton variant="secondary">{t("Change email address")}</SubmitButton>
        </ActionForm>
      </Panel>
      <Panel title={t("Password")}>
        <ActionForm action={changePassword} resetOnSuccess className="max-w-md">
          <TextField name="current" type="password" label={t("Current password")} autoComplete="current-password" />
          <TextField name="password" type="password" label={t("New password")} hint={t("At least 10 characters. A few unrelated words work well.")} autoComplete="new-password" />
          <SubmitButton variant="secondary">{t("Change password")}</SubmitButton>
        </ActionForm>
      </Panel>
    </>
  );
}
