"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { submitProduct } from "@/app/dashboard/actions";
import { Link } from "@/components/link";
import { ActionForm, CheckboxField, ChoiceGroup, FormMessage, SelectField, SubmitButton, TextArea, TextField, useFormState } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { PhotosField, type Photo } from "@/components/ui/photos-field";
import { useT } from "@/i18n/client";
import { CARE, COLORS, FIBRES, PRODUCTION_TIMES, SIZES, type Material } from "@/lib/catalog";

export type VariantRow = { id?: string; size: string; measurements: string; quantity: number; was?: number };
export type EditorProduct = {
  id: string; title: string; description: string; story: string; categoryId: string; price: string; woolType: string;
  materials: Material[]; colors: string[]; care: string[]; careNotes: string; isUnique: boolean; madeToOrder: boolean;
  acceptsCustom: boolean; productionDays: number; safetyInfo: string; shippingProfileId: string; images: Photo[]; variants: VariantRow[]; published: boolean;
};
type Option = { value: string; label: string };

export function ProductEditor({ product: p, categories, babyCategoryId, shippingProfiles, maxPhotos }: { product?: EditorProduct; categories: Option[]; babyCategoryId?: string; shippingProfiles: Option[]; maxPhotos: number }) {
  const { t } = useT();
  const [unique, setUnique] = useState(p?.isUnique ?? true);
  const [category, setCategory] = useState(p?.categoryId ?? "");
  return (
    <ActionForm action={submitProduct} hideMessage className="max-w-3xl space-y-0">
      <input type="hidden" name="id" value={p?.id ?? ""} />
      <Part title={t("Photos")}>
        <PhotosField name="images" label={t("Up to {max} photos", { max: maxPhotos })} hint={t("Daylight works best. Show the whole piece, a close-up of the stitches, and someone wearing it if you can. Drag to change the order.")} defaultValue={p?.images} max={maxPhotos} />
      </Part>
      <Part title={t("The piece")}>
        <TextField name="title" label={t("Name")} hint={t("Say what it is: “Grey cable-knit cardigan with wooden buttons”.")} defaultValue={p?.title} maxLength={100} />
        <SelectField name="categoryId" label={t("Category")} placeholder={t("Choose a category")} options={categories} value={category} onChange={(e) => setCategory(e.target.value)} />
        <TextArea name="description" label={t("Description")} hint={t("How it fits, feels and looks. What should a buyer know before ordering?")} rows={7} maxLength={5000} defaultValue={p?.description} />
        <TextArea name="story" label={t("Its story")} optional hint={t("Where did the idea come from? Who taught you the pattern? This gets its own place on the page.")} rows={5} maxLength={3000} defaultValue={p?.story} />
        {category === babyCategoryId && babyCategoryId && (
          <TextArea name="safetyInfo" label={t("Safety information")} hint={t("Required for baby clothing. Mention the age it's for and how buttons, ribbons and cords are attached. Cords near the neck aren't allowed for young children.")} rows={3} maxLength={1000} defaultValue={p?.safetyInfo} />
        )}
      </Part>
      <Part title={t("Material and care")}>
        <Materials defaultValue={p?.materials ?? []} />
        <TextField name="woolType" label={t("Yarn")} optional hint={t("The brand, the farm or the kind of wool, if you'd like to mention it.")} defaultValue={p?.woolType} maxLength={100} />
        <ChoiceGroup legend={t("Colours")} name="colors[]" options={COLORS.map((c) => ({ ...c, label: t(c.label), hex: c.hex || undefined }))} defaultValue={p?.colors} />
        <ChoiceGroup legend={t("Care")} name="care[]" options={CARE.map((c) => ({ ...c, label: t(c.label) }))} defaultValue={p?.care} />
        <TextField name="careNotes" label={t("More about care")} optional defaultValue={p?.careNotes} maxLength={500} />
      </Part>
      <Part title={t("Sizes and stock")}>
        <CheckboxField name="isUnique" checked={unique} onChange={(e) => setUnique(e.target.checked)} label={t("One of a kind")} hint={t("There is only one. It's marked as sold the moment someone buys it.")} />
        <Variants defaultValue={p?.variants} unique={unique} />
      </Part>
      <Part title={t("Price and making")}>
        <TextField name="price" label={t("Price")} prefix="€" inputMode="decimal" defaultValue={p?.price} hint={t("Including any VAT. The buyer pays delivery on top.")} className="max-w-56" />
        <SelectField name="productionDays" label={t("How long before you can send it?")} options={PRODUCTION_TIMES.map((o) => ({ value: o.value, label: t(o.label) }))} defaultValue={String(p?.productionDays ?? 0)} className="max-w-sm" />
        <CheckboxField name="madeToOrder" defaultChecked={p?.madeToOrder} label={t("Made to order")} hint={t("You start knitting after someone orders. The stock number is how many orders you can take.")} />
        <CheckboxField name="acceptsCustom" defaultChecked={p?.acceptsCustom} label={t("I take custom requests")} hint={t("Buyers can ask for another size or colour. You decide whether to accept.")} />
      </Part>
      <Part title={t("Shipping")}>
        {shippingProfiles.length ? (
          <SelectField name="shippingProfileId" label={t("Shipping profile")} placeholder={t("Choose a profile")} options={shippingProfiles} defaultValue={p?.shippingProfileId || (shippingProfiles.length === 1 ? shippingProfiles[0]!.value : "")} className="max-w-sm" />
        ) : (
          <p>{t("You haven't said yet where you send to and what it costs. Save this piece as a draft first, then")} <Link href="/dashboard/shipping/new" className="link">{t("add a shipping profile")}</Link>.</p>
        )}
      </Part>
      <div className="sticky bottom-0 z-20 -mx-5 border-t border-charcoal/25 bg-ivory px-5 py-4 sm:mx-0 sm:px-0">
        <FormMessage className="mb-3" />
        <FirstProblem />
        <div className="flex flex-wrap items-center gap-3">
          {p?.published ? (
            <SubmitButton name="intent" value="save">{t("Save changes")}</SubmitButton>
          ) : (
            <>
              <SubmitButton name="intent" value="publish">{t("Publish")}</SubmitButton>
              <SubmitButton name="intent" value="save" variant="secondary">{t("Save draft")}</SubmitButton>
            </>
          )}
          <SubmitButton name="intent" value="preview" variant="quiet">{t("Save and preview")}</SubmitButton>
        </div>
      </div>
    </ActionForm>
  );
}

const Part = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section aria-label={title} className="border-t border-charcoal/25 pt-7 pb-11">
    <h2 className="mb-6 text-heading">{title}</h2>
    <div className="space-y-7">{children}</div>
  </section>
);

/** The form is long; repeat errors of fields that can't show their own next to the buttons. */
function FirstProblem() {
  const { state } = useFormState();
  const text = state.errors?.materials ?? state.errors?.variants;
  return text ? <p className="mb-3 font-medium text-danger">{text}</p> : null;
}

function Materials({ defaultValue }: { defaultValue: Material[] }) {
  const { t } = useT();
  const [rows, setRows] = useState<Material[]>(defaultValue.length ? defaultValue : [{ fibre: "wool", percent: 100 }]);
  const total = rows.reduce((sum, r) => sum + (r.percent || 0), 0);
  const set = (i: number, change: Partial<Material>) => setRows((list) => list.map((r, n) => (n === i ? { ...r, ...change } : r)));
  return (
    <fieldset>
      <legend className="mb-1 font-semibold">{t("What is it made of?")}</legend>
      <p className="mb-3 text-[0.9375rem] text-muted">{t("EU law asks for the exact fibres in percent. You'll find them on the yarn's label.")}</p>
      <ul className="space-y-2.5">
        {rows.map((r, i) => (
          <li key={i} className="flex items-center gap-2.5">
            <span className="relative w-26 shrink-0">
              <input type="number" min={1} max={100} value={r.percent || ""} onChange={(e) => set(i, { percent: Math.trunc(Number(e.target.value)) })} aria-label={t("Percentage of fibre {number}", { number: i + 1 })} className="field pr-8" />
              <span aria-hidden className="absolute inset-y-0 right-3 flex items-center text-muted">%</span>
            </span>
            <select value={r.fibre} onChange={(e) => set(i, { fibre: e.target.value })} aria-label={t("Fibre {number}", { number: i + 1 })} className="field max-w-64">
              {FIBRES.map((f) => <option key={f.value} value={f.value} disabled={rows.some((o, n) => n !== i && o.fibre === f.value)}>{t(f.label)}</option>)}
            </select>
            {rows.length > 1 && <RemoveRow label={t("Remove fibre {number}", { number: i + 1 })} onClick={() => setRows((list) => list.filter((_, n) => n !== i))} />}
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
        {rows.length < 8 && (
          <Button variant="secondary" size="sm" onClick={() => setRows((list) => [...list, { fibre: FIBRES.find((f) => !list.some((r) => r.fibre === f.value))!.value, percent: Math.max(100 - total, 0) }])}>
            <Plus className="size-4" aria-hidden />{t("Add a fibre")}
          </Button>
        )}
        <span aria-live="polite" className={total === 100 ? "text-moss" : "font-medium text-danger"}>{t("Together: {total}%", { total })}</span>
      </div>
      <input type="hidden" name="materials" value={JSON.stringify(rows.filter((r) => r.percent > 0))} />
    </fieldset>
  );
}

function Variants({ defaultValue, unique }: { defaultValue?: VariantRow[]; unique: boolean }) {
  const { t } = useT();
  const [rows, setRows] = useState<VariantRow[]>(defaultValue?.length ? defaultValue : [{ size: "One size", measurements: "", quantity: 1 }]);
  const shown = unique ? rows.slice(0, 1) : rows;
  const set = (i: number, change: Partial<VariantRow>) => setRows((list) => list.map((r, n) => (n === i ? { ...r, ...change } : r)));
  return (
    <fieldset>
      <legend className="mb-3 font-semibold">{unique ? t("Its size") : t("Sizes")}</legend>
      <ul className="space-y-5">
        {shown.map((r, i) => (
          <li key={r.id ?? i} className="grid items-end gap-3 sm:grid-cols-[11rem_1fr_6rem_auto]">
            <label>
              <span className="mb-1 block text-[0.9375rem]">{t("Size")}</span>
              <select value={r.size} onChange={(e) => set(i, { size: e.target.value })} className="field">
                {[...new Set([...SIZES, r.size])].map((s) => <option key={s} value={s}>{t(s)}</option>)}
              </select>
            </label>
            <label>
              <span className="mb-1 block text-[0.9375rem]">{t("Measurements in cm")}</span>
              <input value={r.measurements} maxLength={300} placeholder={t("Chest 104, length 66, sleeve 48")} onChange={(e) => set(i, { measurements: e.target.value })} className="field" />
            </label>
            <label>
              <span className="mb-1 block text-[0.9375rem]">{unique ? t("Available") : t("Stock")}</span>
              {unique ? (
                <select value={Math.min(r.quantity, 1)} onChange={(e) => set(i, { quantity: Number(e.target.value) })} className="field"><option value={1}>{t("Yes")}</option><option value={0}>{t("No")}</option></select>
              ) : (
                <input type="number" min={0} max={999} value={r.quantity} onChange={(e) => set(i, { quantity: Math.min(Math.max(Math.trunc(Number(e.target.value)), 0), 999) })} className="field" />
              )}
            </label>
            {!unique && rows.length > 1 ? <RemoveRow label={t("Remove size {size}", { size: t(r.size) })} onClick={() => setRows((list) => list.filter((_, n) => n !== i))} /> : <span />}
          </li>
        ))}
      </ul>
      {!unique && rows.length < 20 && (
        <Button variant="secondary" size="sm" className="mt-4" onClick={() => setRows((list) => [...list, { size: SIZES.find((s) => !list.some((r) => r.size === s)) ?? "Other", measurements: "", quantity: 1 }])}>
          <Plus className="size-4" aria-hidden />{t("Add a size")}
        </Button>
      )}
      <input type="hidden" name="variants" value={JSON.stringify(shown)} />
    </fieldset>
  );
}

const RemoveRow = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button type="button" onClick={onClick} aria-label={label} className="grid size-11 shrink-0 place-items-center rounded-sm hover:bg-cream"><Trash2 className="size-5" strokeWidth={1.6} /></button>
);
