"use client";

import { subscribe } from "@/app/(public)/newsletter/actions";
import { ActionForm, SubmitButton, useFormState } from "@/components/ui/form";
import { useT } from "@/i18n/client";
import { Honeypot } from "./honeypot";

export function NewsletterForm({ formToken }: { formToken: string }) {
  const { t } = useT();
  return (
    <ActionForm action={subscribe} hideMessage resetOnSuccess className="space-y-2">
      <label htmlFor="newsletter-email" className="block font-bold">
        {t("New pieces and maker stories, once a month")}
      </label>
      <div className="flex gap-2">
        <input id="newsletter-email" name="email" type="email" autoComplete="email" placeholder={t("you@example.com")} className="field" aria-describedby="newsletter-note" />
        <SubmitButton size="md" className="after:hidden">
          {t("Subscribe")}
        </SubmitButton>
      </div>
      <Honeypot token={formToken} />
      <Outcome />
    </ActionForm>
  );
}

function Outcome() {
  const { t } = useT();
  const { state } = useFormState();
  return (
    <p id="newsletter-note" aria-live="polite" className="text-[0.9375rem] opacity-85">
      {state.errors?.email ?? state.message ?? t("We'll ask you to confirm by email. Unsubscribe whenever you like.")}
    </p>
  );
}
