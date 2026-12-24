import { X } from "lucide-react";
import type { Metadata } from "next";
import { Link } from "@/components/link";
import { ProductGrid } from "@/components/shop/product-card";
import { ButtonLink } from "@/components/ui/button";
import { Container, EmptyState } from "@/components/ui/layout";
import { Pagination, readPage } from "@/components/ui/pagination";
import { alternates, getT } from "@/i18n/server";
import { COLORS, FIBRES, PRODUCTION_TIMES, labelOf } from "@/lib/catalog";
import { countryName, countryOptions } from "@/lib/countries";
import { query } from "@/lib/query";
import { activeCategories, readFilters, searchProducts, type ProductFilters } from "@/server/catalog";
import { Filters, SortSelect } from "./filters";

type Params = Promise<Record<string, string | string[] | undefined>>;
const PAGE_SIZE = 24;

const toQuery = (f: ProductFilters, page?: number) =>
  query({
    q: f.q, category: f.category, country: f.country, material: f.material, color: f.color, size: f.size,
    min: f.min === undefined ? undefined : f.min / 100, max: f.max === undefined ? undefined : f.max / 100,
    available: f.available ? "on" : undefined, within: f.within, shipsTo: f.shipsTo, rating: f.rating,
    sort: f.sort === "new" ? undefined : f.sort, page: page && page > 1 ? page : undefined,
  });

export async function generateMetadata({ searchParams }: { searchParams: Params }): Promise<Metadata> {
  const { t } = await getT();
  const filters = readFilters(await searchParams);
  const category = (await activeCategories()).find((c) => c.slug === filters.category);
  const onlyCategory = toQuery(filters) === query({ category: filters.category });
  return {
    title: category ? t("Handmade {category}", { category: t(category.name).toLowerCase() }) : t("Handmade knitwear"),
    description: category?.description ?? t("Sweaters, socks, mittens and blankets, knitted by hand by makers in the European Union."),
    alternates: await alternates(`/shop${query({ category: category?.slug })}`),
    // Endless filter combinations are useful to people, not to search engines.
    robots: onlyCategory ? undefined : { index: false },
  };
}

export default async function ShopPage({ searchParams }: { searchParams: Params }) {
  const params = await searchParams;
  const { t, tn, locale, money } = await getT();
  const filters = readFilters(params);
  const page = readPage(params.page);
  const [categories, { items, total }] = await Promise.all([activeCategories(), searchProducts(filters, page, PAGE_SIZE)]);
  const category = categories.find((c) => c.slug === filters.category);

  const chips: { label: string; without: Partial<ProductFilters> }[] = [
    ...(filters.q ? [{ label: `“${filters.q}”`, without: { q: undefined } }] : []),
    ...filters.color.map((c) => ({ label: t(labelOf(COLORS, c)), without: { color: filters.color.filter((x) => x !== c) } })),
    ...filters.material.map((m) => ({ label: t(labelOf(FIBRES, m)), without: { material: filters.material.filter((x) => x !== m) } })),
    ...(filters.min !== undefined ? [{ label: t("From {price}", { price: money(filters.min) }), without: { min: undefined } }] : []),
    ...(filters.max !== undefined ? [{ label: t("Up to {price}", { price: money(filters.max) }), without: { max: undefined } }] : []),
    ...(filters.size ? [{ label: t("Size {size}", { size: t(filters.size) }), without: { size: undefined } }] : []),
    ...(filters.country ? [{ label: t("Made in {country}", { country: countryName(filters.country, locale) }), without: { country: undefined } }] : []),
    ...(filters.shipsTo ? [{ label: t("Sent to {country}", { country: countryName(filters.shipsTo, locale) }), without: { shipsTo: undefined } }] : []),
    ...(filters.within !== undefined ? [{ label: t(labelOf(PRODUCTION_TIMES, String(filters.within))), without: { within: undefined } }] : []),
    ...(filters.rating ? [{ label: t("Rated {rating} and higher", { rating: filters.rating }), without: { rating: undefined } }] : []),
    ...(filters.available ? [{ label: t("Not sold"), without: { available: false } }] : []),
  ];

  return (
    <Container className="pt-9 pb-24 md:pt-13">
      <h1 className="text-title">{category ? t(category.name) : filters.q ? t("Results for “{query}”", { query: filters.q }) : t("Handmade knitwear")}</h1>
      {category?.description && <p className="mt-3 max-w-2xl text-muted">{category.description}</p>}
      <div className="mt-8 grid gap-x-12 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <aside aria-label={t("Filters")}>
          {/* The key resets the fields when a chip or the browser's back button changes the filters. */}
          <Filters key={toQuery(filters)} filters={filters} activeCount={chips.length} categories={categories.map((c) => ({ value: c.slug, label: t(c.name) }))} countries={countryOptions(locale)} />
        </aside>
        <div>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <p aria-live="polite">{tn(total, { one: "{count} piece", other: "{count} pieces" })}</p>
            <SortSelect key={filters.sort} value={filters.sort} />
          </div>
          {chips.length > 0 && (
            <ul className="mb-7 flex flex-wrap gap-2">
              {chips.map((c) => (
                <li key={c.label}>
                  <Link href={`/shop${toQuery({ ...filters, ...c.without })}`} aria-label={t("Remove filter: {name}", { name: c.label })} className="flex min-h-10 items-center gap-2 rounded-sm bg-cream px-3 hover:bg-beige/70">
                    {c.label}
                    <X className="size-4" aria-hidden />
                  </Link>
                </li>
              ))}
              <li><Link href={`/shop${query({ category: filters.category })}`} className="link flex min-h-10 items-center px-2">{t("Clear all")}</Link></li>
            </ul>
          )}
          {items.length ? (
            <ProductGrid heading="h2" products={items} className="lg:grid-cols-3" priorityCount={3} />
          ) : (
            <EmptyState title={t("Nothing like that yet")} action={<ButtonLink href="/shop" variant="secondary">{t("See everything")}</ButtonLink>}>
              {t("Remove a filter or try a broader word. Many makers also knit to order, so you can ask for what you have in mind.")}
            </EmptyState>
          )}
          <Pagination page={page} total={total} pageSize={PAGE_SIZE} href={(p) => `/shop${toQuery(filters, p)}`} />
        </div>
      </div>
    </Container>
  );
}
