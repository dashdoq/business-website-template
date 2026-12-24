import Image from "next/image";
import type { Prisma } from "@/generated/prisma/client";
import { Link } from "@/components/link";
import { ActionButton, ConfirmButton } from "@/components/ui/action-button";
import { FilterBar } from "@/components/ui/filter-bar";
import { TextArea } from "@/components/ui/form";
import { EmptyState, PageHeader, Status, Table } from "@/components/ui/layout";
import { Pagination, readPage } from "@/components/ui/pagination";
import { PRODUCT_STATUS } from "@/lib/labels";
import { mediaUrl } from "@/lib/media";
import { formatMoney } from "@/lib/money";
import { query } from "@/lib/query";
import { db } from "@/server/db";
import { moderateListing, setProductFeatured } from "../actions";

export const metadata = { title: "Products" };
const SIZE = 40;

export default async function Products({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; category?: string; page?: string }> }) {
  const { q, status, category, page: raw } = await searchParams;
  const page = readPage(raw);
  const where: Prisma.ProductWhereInput = {
    status: status && status in PRODUCT_STATUS ? (status as keyof typeof PRODUCT_STATUS as "DRAFT") : { not: "DRAFT" },
    category: category ? { slug: category } : undefined,
    ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" } }, { seller: { shopName: { contains: q, mode: "insensitive" } } }] } : {}),
  };
  const [products, total, categories] = await Promise.all([
    db.product.findMany({ where, orderBy: [{ publishedAt: { sort: "desc", nulls: "last" } }], skip: (page - 1) * SIZE, take: SIZE, include: { images: { orderBy: { position: "asc" }, take: 1 }, seller: true, category: true } }),
    db.product.count({ where }),
    db.category.findMany({ orderBy: { position: "asc" } }),
  ]);
  return (
    <>
      <PageHeader title="Products" description="Everything makers have published. Featured pieces appear on the homepage." />
      <FilterBar search={{ label: "Piece or shop", value: q }} choices={[{ name: "status", label: "Status", value: status, options: Object.entries(PRODUCT_STATUS).map(([value, s]) => ({ value, label: s.label })) }, { name: "category", label: "Category", value: category, options: categories.map((c) => ({ value: c.slug, label: c.name })) }]} clearHref="/admin/products" />
      {products.length ? (
        <Table head={["", "Piece", "Price", "Status", "", ""]}>
          {products.map((p) => (
            <tr key={p.id}>
              <td className="w-16"><span className="relative block size-14 overflow-hidden rounded-xs bg-cream">{p.images[0] && <Image src={mediaUrl(p.images[0].key)} alt="" fill sizes="3.5rem" className="object-cover" />}</span></td>
              <td>
                <Link href={`/product/${p.slug}`} className="link font-semibold">{p.title}</Link>
                <br />
                <Link href={`/admin/makers/${p.sellerId}`} className="text-muted hover:underline">{p.seller.shopName}</Link>
                {p.moderationReason && <p className="mt-1 max-w-sm text-sm text-muted">Reason: {p.moderationReason}</p>}
              </td>
              <td>{formatMoney(p.priceCents)}</td>
              <td><Status tone={PRODUCT_STATUS[p.status]!.tone}>{PRODUCT_STATUS[p.status]!.label}</Status>{p.status === "PUBLISHED" && !p.inStock && <><br /><span className="text-sm text-muted">Sold out</span></>}</td>
              <td>{p.status === "PUBLISHED" && <ActionButton action={setProductFeatured} fields={{ id: p.id, featured: !p.featuredAt }} variant="secondary" size="sm">{p.featuredAt ? "Stop featuring" : "Feature"}</ActionButton>}</td>
              <td className="text-right">
                {p.status === "REMOVED" ? (
                  <ConfirmButton action={moderateListing} fields={{ id: p.id, remove: false }} label="Restore" title={`Restore “${p.title}”?`} body="It comes back as paused. The maker decides when to publish it again." confirmLabel="Restore" confirmVariant="primary" />
                ) : p.status !== "ARCHIVED" && (
                  <ConfirmButton action={moderateListing} fields={{ id: p.id, remove: true }} label="Remove" title={`Remove “${p.title}”?`} body="It disappears from the marketplace. The maker receives your reason and how to object, as EU law requires." confirmLabel="Remove listing">
                    <TextArea name="reason" label="Reason, sent to the maker" />
                  </ConfirmButton>
                )}
              </td>
            </tr>
          ))}
        </Table>
      ) : (
        <EmptyState title="No pieces found">Clear the filters, or wait for makers to publish.</EmptyState>
      )}
      <Pagination page={page} total={total} pageSize={SIZE} href={(p) => `/admin/products${query({ q, status, category, page: p })}`} />
    </>
  );
}
