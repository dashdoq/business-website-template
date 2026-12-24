import Image from "next/image";
import { Link } from "@/components/link";
import { ActionButton } from "@/components/ui/action-button";
import { ButtonLink } from "@/components/ui/button";
import { FilterBar } from "@/components/ui/filter-bar";
import { EmptyState, PageHeader, Status, Table } from "@/components/ui/layout";
import { Pagination, readPage } from "@/components/ui/pagination";
import type { Prisma, ProductStatus } from "@/generated/prisma/client";
import { getT } from "@/i18n/server";
import { PRODUCT_STATUS } from "@/lib/labels";
import { mediaUrl } from "@/lib/media";
import { query } from "@/lib/query";
import { requireSeller } from "@/server/auth";
import { db } from "@/server/db";
import { pause, publish } from "../actions";

export const metadata = { title: "My products" };
const SIZE = 25;
const SHOWN = ["PUBLISHED", "DRAFT", "PAUSED", "REMOVED"];

export default async function Products({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; page?: string }> }) {
  const { seller } = await requireSeller();
  const { t, tn, money } = await getT();
  const { q, status, page: raw } = await searchParams;
  const page = readPage(raw);
  const where: Prisma.ProductWhereInput = { sellerId: seller.id, status: status && SHOWN.includes(status) ? (status as ProductStatus) : { not: "ARCHIVED" }, ...(q ? { title: { contains: q, mode: "insensitive" } } : {}) };
  const [items, total, any] = await Promise.all([
    db.product.findMany({ where, orderBy: { updatedAt: "desc" }, skip: (page - 1) * SIZE, take: SIZE, include: { images: { orderBy: { position: "asc" }, take: 1 }, variants: true } }),
    db.product.count({ where }),
    db.product.count({ where: { sellerId: seller.id, status: { not: "ARCHIVED" } } }),
  ]);
  return (
    <>
      <PageHeader title={t("My products")} actions={<ButtonLink href="/dashboard/products/new">{t("Add a product")}</ButtonLink>} />
      {!any ? (
        <EmptyState title={t("Your shelves are still empty")} action={<ButtonLink href="/dashboard/products/new">{t("Add your first piece")}</ButtonLink>}>{t("Start with something you've already finished. Two or three good photos and a few honest sentences are enough.")}</EmptyState>
      ) : (
        <>
          <FilterBar search={{ label: t("Name"), value: q }} choices={[{ name: "status", label: t("Status"), value: status, options: SHOWN.map((s) => ({ value: s, label: t(PRODUCT_STATUS[s]!.label) })) }]} clearHref="/dashboard/products" apply={t("Show")} clear={t("Clear")} />
          {items.length ? (
            <Table head={[t("Piece"), t("Status"), t("Price"), t("Stock"), t("Interest"), <span key="a" className="sr-only">{t("Actions")}</span>]}>
              {items.map((p) => {
                const s = PRODUCT_STATUS[p.status]!;
                const stock = p.variants.reduce((sum, v) => sum + v.quantity, 0);
                return (
                  <tr key={p.id}>
                    <td>
                      <Link href={`/dashboard/products/${p.id}`} className="flex items-center gap-4">
                        <span className="relative h-17 w-14 shrink-0 overflow-hidden rounded-xs bg-cream">{p.images[0] && <Image src={mediaUrl(p.images[0].key)} alt="" fill sizes="3.5rem" className="object-cover" />}</span>
                        <span className="link font-semibold">{p.title}</span>
                      </Link>
                    </td>
                    <td><Status tone={s.tone}>{t(s.label)}</Status></td>
                    <td>{p.priceCents ? money(p.priceCents) : null}</td>
                    <td>{stock ? (p.isUnique ? t("One of a kind") : stock) : t("Sold out")}</td>
                    <td className="text-muted">{tn(p.viewCount, { one: "{count} view", other: "{count} views" })}<br />{tn(p.favoriteCount, { one: "{count} favourite", other: "{count} favourites" })}</td>
                    <td className="text-right">
                      {p.status === "PUBLISHED" && <ActionButton action={pause} fields={{ id: p.id }} variant="quiet" size="sm" aria-label={t("Pause {title}", { title: p.title })}>{t("Pause")}</ActionButton>}
                      {p.status === "PAUSED" && <ActionButton action={publish} fields={{ id: p.id }} variant="quiet" size="sm" aria-label={t("Publish {title}", { title: p.title })}>{t("Publish")}</ActionButton>}
                      {p.status === "DRAFT" && <Link href={`/dashboard/products/${p.id}`} className="link">{t("Finish")}</Link>}
                    </td>
                  </tr>
                );
              })}
            </Table>
          ) : (
            <EmptyState title={t("Nothing matches")}>{t("Try another word or status.")}</EmptyState>
          )}
          <Pagination page={page} total={total} pageSize={SIZE} href={(p) => `/dashboard/products${query({ q, status, page: p })}`} />
        </>
      )}
    </>
  );
}
