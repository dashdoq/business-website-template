import type { Prisma } from "@/generated/prisma/client";
import { Link } from "@/components/link";
import { MakerBadge } from "@/components/brand/badge";
import { ActionButton } from "@/components/ui/action-button";
import { FilterBar } from "@/components/ui/filter-bar";
import { EmptyState, PageHeader, Status, Table } from "@/components/ui/layout";
import { Pagination, readPage } from "@/components/ui/pagination";
import { sortBadges } from "@/lib/badges";
import { countryName, countryOptions } from "@/lib/countries";
import { SELLER_STATUS } from "@/lib/labels";
import { query } from "@/lib/query";
import { db } from "@/server/db";
import { setSellerFeatured } from "../actions";

export const metadata = { title: "Makers" };
const SIZE = 50;

export default async function Makers({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; country?: string; page?: string }> }) {
  const { q, status, country, page: raw } = await searchParams;
  const page = readPage(raw);
  const where: Prisma.SellerProfileWhereInput = {
    status: status && status in SELLER_STATUS ? (status as keyof typeof SELLER_STATUS) : { not: "CLOSED" },
    country: country || undefined,
    ...(q ? { OR: [{ shopName: { contains: q, mode: "insensitive" } }, { user: { email: { contains: q, mode: "insensitive" } } }] } : {}),
  };
  const [makers, total] = await Promise.all([
    db.sellerProfile.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * SIZE, take: SIZE, include: { user: true, badges: { where: { revokedAt: null } }, _count: { select: { products: { where: { status: "PUBLISHED" } } } } } }),
    db.sellerProfile.count({ where }),
  ]);
  return (
    <>
      <PageHeader title="Makers" description="Featured makers appear on the homepage. The one you featured last tells their story there." />
      <FilterBar
        search={{ label: "Shop or email", value: q }}
        choices={[{ name: "status", label: "Status", value: status, options: Object.entries(SELLER_STATUS).map(([value, s]) => ({ value, label: s.label })) }, { name: "country", label: "Country", value: country, options: countryOptions() }]}
        clearHref="/admin/makers"
      />
      {makers.length ? (
        <Table head={["Shop", "Sells as", "For sale", "Completed orders", "Badges", "Homepage"]}>
          {makers.map((m) => (
            <tr key={m.id}>
              <td>
                <Link href={`/admin/makers/${m.id}`} className="link font-semibold">{m.shopName}</Link> {m.user.isDemo && <Status>Demo</Status>} {m.status !== "ACTIVE" && <Status tone={SELLER_STATUS[m.status].tone}>{SELLER_STATUS[m.status].label}</Status>}
                <br />
                <span className="text-muted">{countryName(m.country)}, {m.user.email}</span>
              </td>
              <td>{m.sellerType === "TRADER" ? "Trader" : "Private"}</td>
              <td>{m._count.products}</td>
              <td>{m.salesCount}</td>
              <td><span className="flex flex-wrap gap-1.5">{sortBadges(m.badges.map((b) => b.type)).map((b) => <MakerBadge key={b} type={b} compact />)}</span></td>
              <td><ActionButton action={setSellerFeatured} fields={{ id: m.id, featured: !m.featuredAt }} variant="secondary" size="sm">{m.featuredAt ? "Stop featuring" : "Feature"}</ActionButton></td>
            </tr>
          ))}
        </Table>
      ) : (
        <EmptyState title="No makers found">Shops appear here as soon as makers open them.</EmptyState>
      )}
      <Pagination page={page} total={total} pageSize={SIZE} href={(p) => `/admin/makers${query({ q, status, country, page: p })}`} />
    </>
  );
}
