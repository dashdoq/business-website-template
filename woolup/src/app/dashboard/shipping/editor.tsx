"use client";

import { useState } from "react";
import { ActionForm, SubmitButton, TextField, useFormState } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n/client";
import { countryOptions } from "@/lib/countries";
import { saveShipping } from "../actions";

export type RateRow = { country: string; first: string; extra: string; minDays: string; maxDays: string };
const blank = { first: "", extra: "", minDays: "3", maxDays: "7" };

export function ShippingEditor({ id, name, rates, home }: { id?: string; name?: string; rates?: RateRow[]; home: string }) {
  const { t, locale } = useT();
  const countries = countryOptions(locale);
  const [rows, setRows] = useState<Record<string, RateRow>>(() => Object.fromEntries((rates ?? [{ ...blank, country: home, minDays: "1", maxDays: "3" }]).map((r) => [r.country, r])));
  const [bulk, setBulk] = useState(blank);
  const set = (country: string, change: Partial<RateRow>) => setRows((all) => ({ ...all, [country]: { ...all[country]!, ...change } }));
  const toggle = (country: string, on: boolean) =>
    setRows((all) => {
      const { [country]: _, ...rest } = all;
      return on ? { ...rest, [country]: { ...bulk, country } } : rest;
    });
  const fillAll = () => setRows((all) => ({ ...Object.fromEntries(countries.filter((c) => c.value !== home).map((c) => [c.value, { ...bulk, country: c.value }])), ...(all[home] ? { [home]: all[home] } : {}) }));

  const cells = (value: Omit<RateRow, "country">, change: (c: Partial<RateRow>) => void, label: string) => (
    <>
      <Cell label={t("First piece")} sr={label} value={value.first} onChange={(first) => change({ first })} euro />
      <Cell label={t("Each extra piece")} sr={label} value={value.extra} onChange={(extra) => change({ extra })} euro />
      <Cell label={t("Days, from")} sr={label} value={value.minDays} onChange={(minDays) => change({ minDays })} />
      <Cell label={t("Days, to")} sr={label} value={value.maxDays} onChange={(maxDays) => change({ maxDays })} />
    </>
  );

  return (
    <ActionForm action={saveShipping} className="max-w-4xl">
      <input type="hidden" name="id" value={id ?? ""} />
      <TextField name="name" label={t("Name of this profile")} hint={t("Only you see it, like “Parcel” or “Letter for hats and socks”.")} defaultValue={name} maxLength={60} className="max-w-md" />
      <fieldset className="rounded-sm bg-cream p-5">
        <legend className="float-left mb-3 w-full font-semibold">{t("Fill in several countries at once")}</legend>
        <div className="clear-both grid grid-cols-2 items-end gap-3 sm:grid-cols-[repeat(4,1fr)_auto]">
          {cells(bulk, (c) => setBulk((b) => ({ ...b, ...c })), t("All countries"))}
          <Button variant="secondary" onClick={fillAll} className="col-span-2 sm:col-span-1">{t("Use for the whole EU")}</Button>
        </div>
        <p className="mt-3 text-[0.9375rem] text-muted">{t("Your own country keeps its own prices. Afterwards you can change or remove any country below.")}</p>
      </fieldset>
      <fieldset>
        <legend className="mb-1 font-semibold">{t("Countries you send to")}</legend>
        <p className="mb-3 text-[0.9375rem] text-muted">{t("Working days in the post, without the time to make it. Leave the price empty for free delivery.")}</p>
        <ul className="border-t border-line">
          {countries.map((c) => {
            const row = rows[c.value];
            return (
              <li key={c.value} className="grid items-end gap-x-3 gap-y-2 border-b border-line py-2.5 sm:grid-cols-[13rem_1fr]">
                <label className="flex min-h-11 items-center gap-3">
                  <input type="checkbox" checked={!!row} onChange={(e) => toggle(c.value, e.target.checked)} className="size-5 accent-terracotta" />
                  {c.label}
                </label>
                {row && <div className="grid grid-cols-2 gap-3 pb-1 sm:grid-cols-4">{cells(row, (change) => set(c.value, change), c.label)}</div>}
              </li>
            );
          })}
        </ul>
      </fieldset>
      <input type="hidden" name="rates" value={JSON.stringify(Object.values(rows))} />
      <Problem />
      <SubmitButton>{t("Save profile")}</SubmitButton>
    </ActionForm>
  );
}

const Cell = ({ label, sr, value, onChange, euro }: { label: string; sr: string; value: string; onChange: (v: string) => void; euro?: boolean }) => (
  <label>
    <span className="mb-1 block text-sm text-muted">{label}<span className="sr-only">, {sr}</span></span>
    <span className="relative block">
      {euro && <span aria-hidden className="absolute inset-y-0 left-3 flex items-center text-muted">€</span>}
      <input value={value} inputMode={euro ? "decimal" : "numeric"} maxLength={8} onChange={(e) => onChange(e.target.value)} className={euro ? "field pl-7" : "field"} />
    </span>
  </label>
);

function Problem() {
  const { state } = useFormState();
  return state.errors?.rates ? <p role="alert" className="font-medium text-danger">{state.errors.rates}</p> : null;
}
