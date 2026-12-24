"use client";

import { Star } from "lucide-react";
import { useState } from "react";
import { ActionForm, SubmitButton, TextArea, useFormState } from "@/components/ui/form";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/cn";
import { writeReview } from "../../actions";

export function ReviewForm({ itemId, title }: { itemId: string; title: string }) {
  const { t } = useT();
  return (
    <details className="mt-3">
      <summary className="link w-fit list-none font-semibold">{t("Write a review")}</summary>
      <ActionForm action={writeReview} className="mt-4 space-y-4">
        <input type="hidden" name="itemId" value={itemId} />
        <StarField label={t("Stars for “{title}”", { title })} />
        <TextArea name="body" label={t("How is it?")} hint={t("The fit, the feel, how it was made. The maker's page shows your first name.")} maxLength={2000} />
        <SubmitButton size="sm">{t("Publish review")}</SubmitButton>
      </ActionForm>
    </details>
  );
}

function StarField({ label }: { label: string }) {
  const { tn } = useT();
  const [value, setValue] = useState(0);
  const { state } = useFormState();
  return (
    <fieldset>
      <legend className="mb-1.5 font-semibold">{label}</legend>
      <div className="flex">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="relative cursor-pointer p-1 has-focus-visible:outline-2 has-focus-visible:outline-moss">
            <input type="radio" name="rating" value={n} checked={value === n} onChange={() => setValue(n)} className="absolute inset-0 cursor-pointer opacity-0" aria-label={tn(n, { one: "{count} star", other: "{count} stars" })} aria-invalid={!!state.errors?.rating} />
            <Star className={cn("size-8", n <= value ? "fill-ochre text-ochre" : "text-[#a4937a]")} strokeWidth={1.5} aria-hidden />
          </label>
        ))}
      </div>
      {state.errors?.rating && <p className="mt-1 text-[0.9375rem] font-medium text-danger">{state.errors.rating}</p>}
    </fieldset>
  );
}
