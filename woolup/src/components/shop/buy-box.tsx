"use client";

import { useState } from "react";
import { addToCartAction } from "@/app/(public)/(market)/actions";
import { Link } from "@/components/link";
import { ActionForm, SubmitButton, useFormState } from "@/components/ui/form";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/cn";

type Variant = { id: string; size: string; measurements: string | null; quantity: number };

export function BuyBox({ variants, isUnique, disabled }: { variants: Variant[]; isUnique: boolean; disabled?: boolean }) {
  const { t } = useT();
  const available = variants.filter((v) => v.quantity > 0);
  const [chosen, setChosen] = useState(available.length === 1 && variants.length === 1 ? available[0]!.id : "");
  const variant = variants.find((v) => v.id === chosen);
  const single = variants.length === 1 ? variants[0] : undefined;
  if (!available.length) return null;

  return (
    <ActionForm action={addToCartAction} hideMessage className="space-y-5">
      {single ? (
        <div>
          <input type="hidden" name="variantId" value={single.id} />
          <p><span className="font-semibold">{t("Size")}:</span> {t(single.size)}{single.measurements && `, ${single.measurements}`}</p>
        </div>
      ) : (
        <fieldset>
          <legend className="mb-2 font-semibold">{t("Size")}</legend>
          <div className="flex flex-wrap gap-2">
            {variants.map((v) => (
              <label key={v.id} className={cn("flex min-h-11 min-w-12 items-center justify-center rounded-sm border bg-white px-3.5 has-checked:border-charcoal has-checked:bg-charcoal has-checked:text-ivory has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-moss", v.quantity ? "border-[#a4937a] hover:border-charcoal" : "border-line text-muted line-through")}>
                <input type="radio" name="variantId" value={v.id} checked={chosen === v.id} disabled={!v.quantity} onChange={() => setChosen(v.id)} className="sr-only" />
                {t(v.size)}
                {!v.quantity && <span className="sr-only"> ({t("Sold")})</span>}
              </label>
            ))}
          </div>
          {variant?.measurements && <p className="mt-2 text-muted">{variant.measurements}</p>}
        </fieldset>
      )}
      <Stock quantity={variant?.quantity} isUnique={isUnique} />
      {!isUnique && variant && variant.quantity > 1 && (
        <label className="flex items-center gap-3">
          <span className="font-semibold">{t("Quantity")}</span>
          <select name="quantity" className="field w-auto">
            {Array.from({ length: Math.min(variant.quantity, 10) }, (_, i) => <option key={i + 1}>{i + 1}</option>)}
          </select>
        </label>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <SubmitButton size="lg" name="intent" value="add" disabled={disabled}>{t("Add to cart")}</SubmitButton>
        <SubmitButton size="lg" variant="secondary" name="intent" value="buy" disabled={disabled}>{t("Buy now")}</SubmitButton>
      </div>
      <Result />
    </ActionForm>
  );
}

function Stock({ quantity, isUnique }: { quantity?: number; isUnique: boolean }) {
  const { t } = useT();
  const text = isUnique ? t("One of a kind. When it's sold, it's gone.") : quantity === 1 ? t("Only one left in this size.") : null;
  return text && <p className="font-semibold text-moss">{text}</p>;
}

function Result() {
  const { t } = useT();
  const { state } = useFormState();
  return (
    <div aria-live="polite">
      {state.status === "error" && <p className="border-l-4 border-danger py-1.5 pl-3 text-danger">{state.message}</p>}
      {state.status === "success" && state.message && (
        <p className="border-l-4 border-moss py-1.5 pl-3 text-moss">{state.message} <Link href="/cart" className="link font-semibold">{t("Go to cart")}</Link></p>
      )}
    </div>
  );
}
