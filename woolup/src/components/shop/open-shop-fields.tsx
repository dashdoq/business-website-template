"use client";

import { Link } from "@/components/link";
import { CheckboxField, TextField, useFormState } from "@/components/ui/form";
import { useT } from "@/i18n/client";

export function SellerTypeField({ defaultValue }: { defaultValue?: "PRIVATE" | "TRADER" }) {
  const { t } = useT();
  const { state } = useFormState();
  const error = state.errors?.sellerType;
  const options = [
    { value: "PRIVATE", title: t("As a private person"), text: t("Knitting is your hobby and you sell a piece now and then.") },
    { value: "TRADER", title: t("As a professional trader"), text: t("You sell regularly to earn money, or you have a registered business. Consumer law applies to your sales, including the 14-day right of withdrawal.") },
  ];
  return (
    <fieldset>
      <legend className="mb-1 font-semibold">{t("How do you sell?")}</legend>
      <p className="mb-3 text-[0.9375rem] text-muted">{t("Buyers see this on every piece. If you're unsure, ask your local tax or business office; what counts is what you do, not what you call it.")}</p>
      <div className="grid gap-3">
        {options.map((o) => (
          <label key={o.value} className="flex gap-3.5 rounded-sm border border-[#a4937a] bg-white p-4 has-checked:border-moss has-checked:ring-1 has-checked:ring-moss">
            <input type="radio" name="sellerType" value={o.value} defaultChecked={defaultValue === o.value} aria-invalid={!!error} className="mt-1 size-5 shrink-0 accent-moss" />
            <span><span className="block font-semibold">{o.title}</span><span className="text-muted">{o.text}</span></span>
          </label>
        ))}
      </div>
      {error && <p className="mt-1.5 text-[0.9375rem] font-medium text-danger">{error}</p>}
    </fieldset>
  );
}

export function OpenShopFields() {
  const { t } = useT();
  return (
    <>
      <TextField name="shopName" label={t("Shop name")} hint={t("Your own name works well. You can change it later.")} maxLength={50} autoComplete="off" />
      <SellerTypeField />
      <div className="space-y-3">
        <CheckboxField name="adult" label={t("I am 18 or older.")} />
        <CheckboxField name="terms" label={<>{t("I accept the")} <Link href="/seller-terms" target="_blank" className="link">{t("maker terms")}</Link>, {t("and I make everything I sell by hand.")}</>} />
      </div>
    </>
  );
}
