"use client";

import { useState } from "react";
import { SellerTypeField } from "@/components/shop/open-shop-fields";
import { ActionForm, CheckboxField, SelectField, SubmitButton, TextField } from "@/components/ui/form";
import { Notice, Panel } from "@/components/ui/layout";
import { useT } from "@/i18n/client";
import { saveLegal } from "../actions";

type Values = Partial<Record<"legalName" | "addressLine1" | "addressLine2" | "postalCode" | "city" | "country" | "contactEmail" | "contactPhone" | "registrationNumber" | "vatId", string | null>> & { selfCertifiedAt?: Date | null };

export function LegalForm({ sellerType, values: v, stored, countries }: { sellerType: "PRIVATE" | "TRADER"; values: Values; stored: { tin: boolean; birthDate: boolean }; countries: { value: string; label: string }[] }) {
  const { t } = useT();
  const [type, setType] = useState(sellerType);
  const trader = type === "TRADER";
  const text = (name: keyof Omit<Values, "selfCertifiedAt">) => ({ name, defaultValue: v[name] ?? "" });
  return (
    <ActionForm action={saveLegal} className="max-w-2xl space-y-0" onChange={(e) => {
      const target = e.target as unknown as HTMLInputElement;
      if (target.name === "sellerType") setType(target.value as typeof type);
    }}>
      <Panel><SellerTypeField defaultValue={sellerType} /></Panel>
      <Panel title={t("Who you are")}>
        <div className="space-y-6">
          <Notice>{trader ? t("Buyers see your name, address, contact details and registration on your shop page. The law requires that for traders.") : t("Only woolup sees this. We share it with authorities when the law requires it, and with a buyer only if a sale ends in a legal dispute.")}</Notice>
          <TextField {...text("legalName")} label={trader ? t("Name of your business") : t("Full legal name")} autoComplete={trader ? "organization" : "name"} />
          <TextField {...text("addressLine1")} label={t("Street and house number")} autoComplete="address-line1" />
          <TextField {...text("addressLine2")} label={t("Apartment, floor or company")} optional autoComplete="address-line2" />
          <div className="grid gap-6 sm:grid-cols-[1fr_2fr]">
            <TextField {...text("postalCode")} label={t("Postal code")} autoComplete="postal-code" />
            <TextField {...text("city")} label={t("Town or city")} autoComplete="address-level2" />
          </div>
          <SelectField {...text("country")} label={t("Country")} options={countries} autoComplete="country" />
          <TextField {...text("contactEmail")} type="email" label={t("Contact email")} autoComplete="email" />
          <TextField {...text("contactPhone")} type="tel" label={t("Phone number")} optional={!trader} autoComplete="tel" />
          {trader && (
            <>
              <TextField {...text("registrationNumber")} label={t("Business registration number")} hint={t("Your number in the trade register. If your country doesn't issue one, write “none”.")} />
              <TextField {...text("vatId")} label={t("VAT number")} optional hint={t("Leave it empty if you use the exemption for small businesses.")} />
              <CheckboxField name="selfCertified" defaultChecked={!!v.selfCertifiedAt} label={t("I only offer products that follow EU law, including the rules on product safety and textile labels.")} />
            </>
          )}
        </div>
      </Panel>
      <Panel title={t("For the tax authorities")} description={t("Under EU rules known as DAC7, we report sellers who make 30 or more sales or earn more than €2,000 in a year. Reporting doesn't mean that you owe tax.")}>
        <div className="space-y-6">
          <TextField name="tin" label={t("Tax identification number")} optional autoComplete="off" hint={stored.tin ? t("We have one, stored encrypted. Fill this in only to replace it.") : t("Stored encrypted. You can add it later, but we may have to pause payouts if you pass the limits without it.")} />
          <TextField name="birthDate" type="date" label={t("Date of birth")} optional hint={stored.birthDate ? t("We have it, stored encrypted. Fill this in only to replace it.") : t("Stored encrypted.")} className="max-w-60" />
        </div>
      </Panel>
      <SubmitButton>{t("Save details")}</SubmitButton>
    </ActionForm>
  );
}
