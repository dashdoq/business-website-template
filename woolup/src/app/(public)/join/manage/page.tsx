import type { Metadata } from "next";
import { SimplePage } from "@/components/site/simple-page";
import { ConfirmButton } from "@/components/ui/action-button";
import { ActionForm, CheckboxField, SubmitButton } from "@/components/ui/form";
import { getT } from "@/i18n/server";
import { DEFAULT_CATEGORIES } from "@/lib/catalog";
import { countryName } from "@/lib/countries";
import { findManaged } from "@/server/preregistration";
import { removeRegistration, updateMarketing } from "../actions";

export const metadata: Metadata = { title: "Your registration", robots: { index: false }, referrer: "no-referrer" };

export default async function ManagePage({ searchParams }: { searchParams: Promise<{ id?: string; key?: string }> }) {
  const { t, locale, date } = await getT();
  const { id = "", key = "" } = await searchParams;
  const registration = await findManaged(String(id), String(key));
  if (!registration) {
    return <SimplePage title={t("We couldn't find this registration")} intro={<p>{t("The link may be incomplete, or the registration has already been removed.")}</p>} />;
  }
  const rows: [string, string][] = [
    [t("First name"), registration.firstName],
    [t("Email address"), registration.email],
    [t("Country"), countryName(registration.country, locale)],
    [t("You knit"), registration.products.map((p) => t(DEFAULT_CATEGORIES.find((c) => c.slug === p)?.name ?? p)).join(", ")],
    [t("Link"), registration.link ?? t("Not provided")],
    [t("Introduction"), registration.introduction ?? t("Not provided")],
    [t("Registered on"), date(registration.createdAt)],
  ];
  return (
    <SimplePage title={t("Your registration")} intro={<p>{t("This is everything we have stored about you.")}</p>}>
      <dl className="border-t border-line">
        {rows.map(([label, value]) => (
          <div key={label} className="grid gap-1 border-b border-line py-3 sm:grid-cols-[11rem_1fr]">
            <dt className="font-semibold">{label}</dt>
            <dd className="break-words whitespace-pre-line">{value}</dd>
          </div>
        ))}
      </dl>
      <ActionForm action={updateMarketing} className="mt-9 space-y-4">
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="key" value={key} />
        <CheckboxField name="marketing" defaultChecked={!!registration.marketingConsentAt} label={t("Send me news and tips for makers, about once a month")} />
        <SubmitButton variant="secondary">{t("Save my choice")}</SubmitButton>
      </ActionForm>
      <div className="mt-12 border-t border-line pt-7">
        <h2 className="text-heading">{t("Leave the list")}</h2>
        <p className="mt-2 mb-4 text-muted">{t("We delete all of the details above straight away. You also give up your place as a founding maker.")}</p>
        <ConfirmButton action={removeRegistration} fields={{ id, key }} variant="danger" label={t("Remove my registration")} title={t("Remove your registration?")} body={t("Your details are deleted immediately and can't be restored.")} confirmLabel={t("Remove my registration")} />
      </div>
    </SimplePage>
  );
}
