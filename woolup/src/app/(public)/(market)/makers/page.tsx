import type { Metadata } from "next";
import { MakerCard } from "@/components/shop/maker-card";
import { FilterBar } from "@/components/ui/filter-bar";
import { Container, EmptyState } from "@/components/ui/layout";
import { Pagination, readPage } from "@/components/ui/pagination";
import { alternates, getT } from "@/i18n/server";
import { countryName, isEuCountry } from "@/lib/countries";
import { query } from "@/lib/query";
import { sellerCardSelect } from "@/server/catalog";
import { db } from "@/server/db";
import type { Prisma } from "@/generated/prisma/client";

const SIZE = 18;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Meet the makers"), description: t("The people behind the pieces: knitters from across the European Union, in their own words."), alternates: await alternates("/makers") };
}

export default async function Makers({ searchParams }: { searchParams: Promise<{ q?: string; country?: string; page?: string }> }) {
  const { t, locale } = await getT();
  const { q, country, page: raw } = await searchParams;
  const page = readPage(raw);
  const visible: Prisma.SellerProfileWhereInput = { status: "ACTIVE", user: { suspendedAt: null }, products: { some: { status: "PUBLISHED" } } };
  const where: Prisma.SellerProfileWhereInput = { ...visible, country: isEuCountry(country) ? country : undefined, ...(q ? { OR: [{ shopName: { contains: q, mode: "insensitive" } }, { city: { contains: q, mode: "insensitive" } }] } : {}) };
  const [makers, total, countries] = await Promise.all([
    db.sellerProfile.findMany({ where, select: sellerCardSelect, orderBy: [{ featuredAt: { sort: "desc", nulls: "last" } }, { createdAt: "asc" }], skip: (page - 1) * SIZE, take: SIZE }),
    db.sellerProfile.count({ where }),
    db.sellerProfile.groupBy({ by: ["country"], where: visible }),
  ]);
  return (
    <Container className="pt-9 pb-24 md:pt-13">
      <h1 className="text-title">{t("Meet the makers")}</h1>
      <p className="mt-3 mb-9 max-w-2xl text-lg text-muted">{t("Every piece on woolup has a name behind it. These are the people you buy from.")}</p>
      <FilterBar
        search={{ label: t("Shop or town"), value: q }}
        choices={[{ name: "country", label: t("Country"), value: country, options: countries.map((c) => ({ value: c.country, label: countryName(c.country, locale) })).sort((a, b) => a.label.localeCompare(b.label, locale)) }]}
        clearHref="/makers"
        apply={t("Show")}
        clear={t("Clear")}
      />
      {makers.length ? (
        <ul className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">{makers.map((m) => <li key={m.id}><MakerCard heading="h2" seller={m} /></li>)}</ul>
      ) : (
        <EmptyState title={t("No makers found")}>{t("Try another country or a shorter name.")}</EmptyState>
      )}
      <Pagination page={page} total={total} pageSize={SIZE} href={(p) => `/makers${query({ q, country, page: p })}`} />
    </Container>
  );
}
