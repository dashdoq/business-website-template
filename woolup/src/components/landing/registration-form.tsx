"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { registerMaker } from "@/app/(public)/join/actions";
import { BadgePatch } from "@/components/brand/badge";
import { Link } from "@/components/link";
import { Honeypot } from "@/components/site/honeypot";
import { Button } from "@/components/ui/button";
import { ActionForm, CheckboxField, ChoiceGroup, SelectField, SubmitButton, TextArea, TextField } from "@/components/ui/form";
import { useT } from "@/i18n/client";
import { DEFAULT_CATEGORIES } from "@/lib/catalog";
import { COUNTRY_PICKED } from "./blanket";

type Props = { countries: { value: string; label: string }[]; formToken: string; turnstileKey?: string; nonce?: string };

export function RegistrationForm({ countries, formToken, turnstileKey, nonce }: Props) {
  const { t } = useT();
  const [done, setDone] = useState<Record<string, string> | null>(null);
  const [country, setCountry] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const pick = (event: Event) => setCountry((event as CustomEvent<string>).detail);
    window.addEventListener(COUNTRY_PICKED, pick);
    return () => window.removeEventListener(COUNTRY_PICKED, pick);
  }, []);
  useEffect(() => {
    if (done) heading.current?.focus();
  }, [done]);

  if (done) {
    return (
      <div className="flex flex-col items-start gap-8 bg-cream p-8 sm:flex-row sm:items-center sm:p-12" role="status">
        <BadgePatch type="FOUNDING_MAKER" className="w-40 shrink-0 -rotate-3" />
        <div>
          <h3 ref={heading} tabIndex={-1} className="text-title outline-none">
            {t("Check your inbox, {name}", { name: done.firstName ?? "" })}
          </h3>
          <p className="mt-4">
            {t("We sent a link to {email}. Click it and your place as a founding maker is saved.", { email: done.email ?? "" })}
          </p>
          <p className="mt-3 text-muted">{t("Nothing there after a few minutes? Look in your spam folder, or check the address for a typing mistake.")}</p>
          <Button variant="quiet" className="mt-3" onClick={() => setDone(null)}>
            {t("Use a different address")}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <ActionForm action={registerMaker} onSuccess={(state) => setDone(state.data ?? {})} className="space-y-8">
      <div className="grid gap-6 sm:grid-cols-2">
        <TextField name="firstName" label={t("First name")} autoComplete="given-name" maxLength={60} required />
        <TextField name="email" type="email" label={t("Email address")} autoComplete="email" inputMode="email" required />
      </div>
      <SelectField name="country" label={t("Country you live in")} placeholder={t("Choose a country")} options={countries} value={country} onChange={(e) => setCountry(e.target.value)} autoComplete="country" required />
      <ChoiceGroup name="products[]" legend={t("What do you knit?")} hint={t("Choose everything that fits.")} options={DEFAULT_CATEGORIES.map((c) => ({ value: c.slug, label: t(c.name) }))} />
      <TextField name="link" label={t("Instagram or portfolio")} optional placeholder={t("@yourname")} />
      <TextArea name="introduction" label={t("A few words about you and your knitting")} optional maxLength={1000} placeholder={t("Who taught you, what you love making, how long you've been at it…")} />
      <div className="space-y-4">
        <CheckboxField
          name="privacy"
          required
          label={
            <>
              {t("I have read the")}{" "}
              <Link href="/privacy" target="_blank" className="link">
                {t("privacy policy")}
              </Link>{" "}
              {t("and agree that woolup uses my details to handle my registration.")}
            </>
          }
        />
        <CheckboxField name="marketing" label={t("Also send me news and tips for makers, about once a month. (Optional; you can stop at any time.)")} />
      </div>
      <Honeypot token={formToken} />
      {turnstileKey && (
        <>
          <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" nonce={nonce} async defer />
          <div className="cf-turnstile" data-sitekey={turnstileKey} data-theme="light" />
        </>
      )}
      <SubmitButton size="lg" pendingLabel={t("Saving your place…")}>
        {t("Join as a founding maker")}
      </SubmitButton>
    </ActionForm>
  );
}
