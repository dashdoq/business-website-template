"use client";

import { useState } from "react";
import { Link } from "@/components/link";
import { ActionForm, CheckboxField, SelectField, SubmitButton, TextField } from "@/components/ui/form";
import { useT } from "@/i18n/client";
import { startCheckout } from "./actions";

export type Quote = { cents: number; minDays: number; maxDays: number } | null;
type Group = { shop: string; trader: boolean; itemsCents: number; lines: { id: string; title: string; size: string; quantity: number; cents: number }[] };
type Address = Record<"name" | "line1" | "line2" | "postalCode" | "city" | "country", string>;

export function CheckoutForm({ groups, quotes, countries, address, simulated }: { groups: Group[]; quotes: Record<string, Quote[]>; countries: { value: string; label: string }[]; address: Address; simulated: boolean }) {
  const { t, money } = useT();
  const [country, setCountry] = useState(address.country);
  const delivery = quotes[country];
  const reachable = !!delivery && delivery.every(Boolean);
  const items = groups.reduce((sum, g) => sum + g.itemsCents, 0);
  const total = items + (reachable ? delivery.reduce((sum, q) => sum + q!.cents, 0) : 0);

  return (
    <ActionForm action={startCheckout} className="mt-9 grid gap-x-16 gap-y-10 space-y-0 lg:grid-cols-[minmax(0,1.4fr)_minmax(19rem,1fr)]">
      <div className="space-y-6">
        <h2 className="text-heading">{t("Where should it go?")}</h2>
        <TextField name="name" label={t("Full name")} defaultValue={address.name} autoComplete="shipping name" />
        <TextField name="line1" label={t("Street and house number")} defaultValue={address.line1} autoComplete="shipping address-line1" />
        <TextField name="line2" label={t("Apartment, floor or company")} optional defaultValue={address.line2} autoComplete="shipping address-line2" />
        <div className="grid gap-6 sm:grid-cols-[1fr_2fr]">
          <TextField name="postalCode" label={t("Postal code")} defaultValue={address.postalCode} autoComplete="shipping postal-code" />
          <TextField name="city" label={t("Town or city")} defaultValue={address.city} autoComplete="shipping address-level2" />
        </div>
        <SelectField name="country" label={t("Country")} placeholder={t("Choose a country")} options={countries} value={country} onChange={(e) => setCountry(e.target.value)} autoComplete="shipping country" hint={t("woolup delivers within the European Union.")} />
      </div>
      <section aria-labelledby="summary" className="self-start rounded-sm bg-cream p-7 lg:sticky lg:top-36">
        <h2 id="summary" className="text-heading">{t("Your order")}</h2>
        {groups.map((g, i) => {
          const quote = delivery?.[i];
          return (
            <div key={g.shop + i} className="mt-5 border-t border-charcoal/25 pt-4">
              <p className="font-semibold">{g.shop} <span className="font-normal text-muted">({g.trader ? t("professional trader") : t("private seller")})</span></p>
              <ul className="mt-2 space-y-1.5">
                {g.lines.map((l) => <li key={l.id} className="flex justify-between gap-5"><span>{l.quantity > 1 && `${l.quantity} × `}{l.title}, {t(l.size)}</span><span>{money(l.cents)}</span></li>)}
                <li className="flex justify-between gap-5" aria-live="polite">
                  {quote ? (
                    <><span>{t("Delivery, {min} to {max} working days", { min: quote.minDays, max: quote.maxDays })}</span><span>{quote.cents ? money(quote.cents) : t("Free")}</span></>
                  ) : (
                    <span className={country ? "font-medium text-danger" : "text-muted"}>{country ? t("Doesn't send to this country") : t("Choose a country to see the delivery price")}</span>
                  )}
                </li>
              </ul>
            </div>
          );
        })}
        <p className="mt-5 flex justify-between border-t border-charcoal/60 pt-4 text-xl font-semibold"><span>{t("Total")}</span><span>{money(total)}</span></p>
        <div className="mt-6 space-y-5">
          <input type="hidden" name="total" value={total} />
          <CheckboxField
            name="terms"
            label={<>{t("I accept the")} <Link href="/terms" target="_blank" className="link">{t("terms of use")}</Link> {t("and have read about the")} <Link href="/withdrawal" target="_blank" className="link">{t("right of withdrawal")}</Link>.</>}
          />
          <SubmitButton size="lg" className="w-full" disabled={!reachable} pendingLabel={t("Reserving your pieces…")}>{t("Order and pay {total}", { total: money(total) })}</SubmitButton>
          <p className="text-[0.9375rem] text-muted">
            {simulated ? t("Test mode: the next page simulates the payment. No money moves.") : t("You pay on the secure page of Stripe. We hold your pieces for 30 minutes.")}
          </p>
        </div>
      </section>
    </ActionForm>
  );
}
