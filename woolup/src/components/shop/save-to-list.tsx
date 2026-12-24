"use client";

import { saveToList } from "@/app/(public)/(market)/actions";
import { ActionForm, SubmitButton, TextField } from "@/components/ui/form";
import { useT } from "@/i18n/client";

export function SaveToList({ productId, lists }: { productId: string; lists: { id: string; name: string }[] }) {
  const { t } = useT();
  return (
    <details className="mt-1">
      <summary className="link w-fit list-none py-2">{t("Add to a wish list")}</summary>
      <div className="mt-2 space-y-4 rounded-sm bg-cream p-5">
        {lists.length > 0 && (
          <ActionForm action={saveToList} className="space-y-3">
            <input type="hidden" name="productId" value={productId} />
            <label className="block">
              <span className="mb-1 block font-semibold">{t("Your lists")}</span>
              <select name="wishlistId" className="field">{lists.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
            </label>
            <SubmitButton size="sm" variant="secondary">{t("Add")}</SubmitButton>
          </ActionForm>
        )}
        <ActionForm action={saveToList} className="space-y-3" resetOnSuccess>
          <input type="hidden" name="productId" value={productId} />
          <TextField name="name" label={t("New list")} placeholder={t("Gifts for winter")} maxLength={60} />
          <SubmitButton size="sm" variant="secondary">{t("Create and add")}</SubmitButton>
        </ActionForm>
      </div>
    </details>
  );
}
