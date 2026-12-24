"use client";

import { SlidersHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useSyncExternalStore, useTransition, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n/client";
import { COLORS, FIBRES, PRODUCTION_TIMES, SIZES, SORTS } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import type { ProductFilters } from "@/server/catalog";

const FORM = "shop-filters";
const WIDE = "(min-width: 64rem)";
type Option = { value: string; label: string };

const watchWidth = (notify: () => void) => {
  const media = window.matchMedia(WIDE);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
};

/** Applies on every choice; without JavaScript the button at the end submits the same form. */
export function Filters({ filters, categories, countries, activeCount }: { filters: ProductFilters; categories: Option[]; countries: Option[]; activeCount: number }) {
  const { t, path } = useT();
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [pending, start] = useTransition();
  // globals.css keeps the panel open on wide screens; this does the same in older browsers.
  const wide = useSyncExternalStore(watchWidth, () => window.matchMedia(WIDE).matches, () => false);

  const apply = () => {
    if (!form.current) return;
    const params = new URLSearchParams();
    for (const [key, value] of new FormData(form.current)) if (value && !(key === "sort" && value === "new")) params.append(key, String(value));
    start(() => router.push(path(`/shop${params.size ? `?${params}` : ""}`), { scroll: false }));
  };
  const euros = (cents?: number) => (cents === undefined ? "" : String(cents / 100));

  return (
    <details className="group/filters lg:block" open={wide || undefined}>
      <summary className="mb-5 flex min-h-12 w-full list-none items-center justify-center gap-2.5 rounded-sm border border-charcoal/70 font-semibold lg:hidden [&::-webkit-details-marker]:hidden">
        <SlidersHorizontal className="size-4.5" aria-hidden />
        {activeCount ? t("Filters ({count})", { count: activeCount }) : t("Filters")}
      </summary>
      <form
        id={FORM}
        ref={form}
        action={path("/shop")}
        onSubmit={(e) => {
          e.preventDefault();
          apply();
        }}
        onChange={(e) => {
          const { type } = e.target as unknown as HTMLInputElement;
          if (type !== "text") apply();
        }}
        className={cn("pb-6 transition-opacity", pending && "opacity-60")}
      >
        {filters.q && <input type="hidden" name="q" value={filters.q} />}
        <Section title={t("Category")} open>
          <Choices name="category" type="radio" options={[{ value: "", label: t("Everything") }, ...categories]} chosen={[filters.category ?? ""]} />
        </Section>
        <Section title={t("Price")} open>
          <div className="flex items-center gap-2">
            {(["min", "max"] as const).map((name) => (
              <label key={name} className="relative flex-1">
                <span className="sr-only">{name === "min" ? t("Lowest price in euros") : t("Highest price in euros")}</span>
                <span aria-hidden className="absolute inset-y-0 left-3 flex items-center text-muted">€</span>
                <input name={name} type="text" inputMode="decimal" placeholder={name === "min" ? t("From") : t("To")} defaultValue={euros(filters[name])} onBlur={(e) => e.target.value !== euros(filters[name]) && apply()} className="field pl-7" />
              </label>
            ))}
          </div>
        </Section>
        <Section title={t("Colour")} open={filters.color.length > 0}>
          <div className="flex flex-wrap gap-2">
            {COLORS.map((c) => (
              <label key={c.value} title={t(c.label)} className="relative grid size-10 place-items-center rounded-full border-2 border-transparent has-checked:border-charcoal has-focus-visible:outline-2 has-focus-visible:outline-moss">
                <input type="checkbox" name="color" value={c.value} defaultChecked={filters.color.includes(c.value)} className="absolute inset-0 cursor-pointer opacity-0" aria-label={t(c.label)} />
                <span aria-hidden className="size-7.5 rounded-full border border-charcoal/25" style={{ background: c.hex || "conic-gradient(#a3372f,#d3a03e,#5c6b4e,#4a6480,#6e5573,#a3372f)" }} />
              </label>
            ))}
          </div>
        </Section>
        <Section title={t("Material")} open={filters.material.length > 0}>
          <Choices name="material" type="checkbox" options={FIBRES.map((f) => ({ value: f.value, label: t(f.label) }))} chosen={filters.material} />
        </Section>
        <Section title={t("Size")} open={!!filters.size}>
          <Select name="size" label={t("Size")} any={t("Any size")} value={filters.size} options={SIZES.map((s) => ({ value: s, label: t(s) }))} />
        </Section>
        <Section title={t("Where it's from")} open={!!filters.country}>
          <Select name="country" label={t("Maker's country")} any={t("Anywhere in the EU")} value={filters.country} options={countries} />
        </Section>
        <Section title={t("Delivery")} open={!!filters.shipsTo || filters.within !== undefined}>
          <div className="space-y-3">
            <Select name="shipsTo" label={t("Sent to")} showLabel any={t("Any country")} value={filters.shipsTo} options={countries} />
            <Select name="within" label={t("Time to make it")} showLabel any={t("Any")} value={filters.within?.toString()} options={PRODUCTION_TIMES.map((p) => ({ value: p.value, label: t(p.label) }))} />
          </div>
        </Section>
        <Section title={t("Maker's rating")} open={!!filters.rating}>
          <Choices name="rating" type="radio" options={[{ value: "", label: t("Any") }, ...["4.5", "4", "3"].map((r) => ({ value: r, label: t("{rating} and higher", { rating: r }) }))]} chosen={[filters.rating?.toString() ?? ""]} />
        </Section>
        <label className="flex min-h-11 items-center gap-3 border-t border-line pt-4">
          <input type="checkbox" name="available" defaultChecked={filters.available} className="size-5 accent-terracotta" />
          {t("Hide sold pieces")}
        </label>
        <noscript>
          <Button type="submit" className="mt-5 w-full">{t("Show results")}</Button>
        </noscript>
      </form>
    </details>
  );
}

export function SortSelect({ value }: { value: string }) {
  const { t } = useT();
  return (
    <label className="flex items-center gap-3">
      <span className="text-muted">{t("Sort by")}</span>
      <select name="sort" form={FORM} defaultValue={value} onChange={(e) => e.target.form?.requestSubmit()} className="field w-auto">
        {SORTS.map((s) => <option key={s.value} value={s.value}>{t(s.label)}</option>)}
      </select>
    </label>
  );
}

const Section = ({ title, open, children }: { title: string; open?: boolean; children: ReactNode }) => (
  <details open={open} className="group/section border-t border-line">
    <summary className="flex min-h-12 list-none items-center justify-between font-semibold [&::-webkit-details-marker]:hidden">
      {title}
      <span aria-hidden className="text-xl leading-none font-normal group-open/section:rotate-45">+</span>
    </summary>
    <div className="pb-5">{children}</div>
  </details>
);

const Choices = ({ name, type, options, chosen }: { name: string; type: "radio" | "checkbox"; options: Option[]; chosen: string[] }) => (
  <div>
    {options.map((o) => (
      <label key={o.value} className="flex min-h-9 items-center gap-3">
        <input type={type} name={name} value={o.value} defaultChecked={chosen.includes(o.value)} className="size-4.5 accent-terracotta" />
        {o.label}
      </label>
    ))}
  </div>
);

const Select = ({ name, label, any, value, options, showLabel }: { name: string; label: string; any: string; value?: string; options: Option[]; showLabel?: boolean }) => (
  <label className="block">
    <span className={showLabel ? "mb-1 block text-[0.9375rem]" : "sr-only"}>{label}</span>
    <select name={name} defaultValue={value ?? ""} className="field">
      <option value="">{any}</option>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  </label>
);
