"use client";

import { useState } from "react";
import { useT } from "@/i18n/client";
import { countryName } from "@/lib/countries";
import type { Rate } from "@/lib/shipping";

export function DeliveryEstimate({ rates, productionDays, country, from }: { rates: Rate[]; productionDays: number; country?: string | null; from: string }) {
  const { t, money, locale } = useT();
  const options = rates.map((r) => ({ value: r.country, label: countryName(r.country, locale) })).sort((a, b) => a.label.localeCompare(b.label, locale));
  const start = rates.find((r) => r.country === country) ?? rates.find((r) => r.country === from) ?? rates[0];
  const [chosen, setChosen] = useState(start?.country ?? "");
  const rate = rates.find((r) => r.country === chosen);
  if (!rate) return <p className="text-muted">{t("The maker hasn't set delivery prices yet.")}</p>;
  return (
    <div className="space-y-2.5">
      <label className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="font-semibold">{t("Delivery to")}</span>
        <select value={chosen} onChange={(e) => setChosen(e.target.value)} className="field w-auto max-w-full py-1.5">
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </label>
      <p aria-live="polite">
        {rate.firstItemCents ? money(rate.firstItemCents) : t("Free delivery")}. {t("Arrives in about {min} to {max} working days.", { min: productionDays + rate.minDays, max: productionDays + rate.maxDays })}
        {rate.firstItemCents > 0 && rate.extraItemCents < rate.firstItemCents && <span className="text-muted"> {t("Each extra piece from this maker adds {price}.", { price: money(rate.extraItemCents) })}</span>}
      </p>
      {country && !rates.some((r) => r.country === country) && <p className="text-danger">{t("This maker doesn't send to {country} yet. You can ask them about it.", { country: countryName(country, locale) })}</p>}
    </div>
  );
}
