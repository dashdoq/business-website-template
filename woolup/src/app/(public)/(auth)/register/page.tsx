import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Link } from "@/components/link";
import { Honeypot } from "@/components/site/honeypot";
import { SimplePage } from "@/components/site/simple-page";
import { ActionForm, CheckboxField, SelectField, SubmitButton, TextField } from "@/components/ui/form";
import { getT } from "@/i18n/server";
import { countryOptions } from "@/lib/countries";
import { getCurrentUser, safeNext } from "@/server/auth";
import { requireMarketplace } from "@/server/launch";
import { createFormToken } from "@/server/spam";
import { createAccount } from "../actions";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Create an account") };
}

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  await requireMarketplace();
  const { t, locale, path } = await getT();
  const { next } = await searchParams;
  if (await getCurrentUser()) redirect(path(safeNext(next)));
  return (
    <SimplePage title={t("Create an account")} intro={<p>{t("For buying, saving favourites and, if you like, opening a shop later.")}</p>} className="max-w-md">
      <ActionForm action={createAccount}>
        <input type="hidden" name="next" value={next ?? ""} />
        <TextField name="name" label={t("Your name")} autoComplete="name" required />
        <TextField name="email" type="email" label={t("Email address")} autoComplete="email" required />
        <TextField name="password" type="password" label={t("Password")} hint={t("At least 10 characters. A few unrelated words work well.")} autoComplete="new-password" required />
        <SelectField name="country" label={t("Country you live in")} placeholder={t("Choose a country")} options={countryOptions(locale)} autoComplete="country" required />
        <CheckboxField
          name="terms"
          label={
            <>
              {t("I accept the")} <Link href="/terms" target="_blank" className="link">{t("terms of use")}</Link> {t("and have read the")}{" "}
              <Link href="/privacy" target="_blank" className="link">{t("privacy policy")}</Link>.
            </>
          }
        />
        <Honeypot token={createFormToken()} />
        <SubmitButton>{t("Create account")}</SubmitButton>
      </ActionForm>
      <p className="mt-10 border-t border-line pt-6">
        {t("Already have an account?")}{" "}
        <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="link font-semibold">{t("Log in")}</Link>
      </p>
    </SimplePage>
  );
}
