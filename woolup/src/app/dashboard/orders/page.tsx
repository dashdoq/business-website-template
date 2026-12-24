import { Link } from "@/components/link";
import { FilterBar } from "@/components/ui/filter-bar";
import { EmptyState, PageHeader, Status, Table } from "@/components/ui/layout";
import { Pagination, readPage } from "@/components/ui/pagination";
import type { FulfilmentStatus, Prisma } from "@/generated/prisma/client";
import { getT } from "@/i18n/server";
import { countryName } from "@/lib/countries";
import { ORDER_STATUS } from "@/lib/labels";
import { query } from "@/lib/query";
import { requireSeller } from "@/server/auth";
import { db } from "@/server/db";

export const metadata = { title: "Orders" };
const SIZE = 25;
const SHOWN = ["NEW", "IN_PRODUCTION", "SHIPPED", "COMPLETED", "CANCELLED"];

export default async function Orders({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; problem?: string; page?: string }> }) {
  const { seller } = await requireSeller();
  const { t, date, money, locale } = await getT();
  const { q, status, problem, page: raw } = await searchParams;
  const page = readPage(raw);
  const open = { some: { status: { in: ["OPEN" as const, "ESCALATED" as const] } } };
  const where: Prisma.SellerOrderWhereInput = {
    sellerId: seller.id,
    status: status && SHOWN.includes(status) ? (status as FulfilmentStatus) : { not: "AWAITING_PAYMENT" },
    order: { status: "PAID", ...(q ? { OR: [{ number: { contains: q, mode: "insensitive" } }, { shipName: { contains: q, mode: "insensitive" } }] } : {}) },
    ...(problem ? { disputes: open } : {}),
  };
  const [orders, total] = await Promise.all([
    db.sellerOrder.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * SIZE, take: SIZE, include: { order: true, items: true, disputes: { where: { status: { in: ["OPEN", "ESCALATED"] } } } } }),
    db.sellerOrder.count({ where }),
  ]);
  return (
    <>
      <PageHeader title={t("Orders")} />
      <FilterBar search={{ label: t("Order number or name"), value: q }} choices={[{ name: "status", label: t("Status"), value: status, options: SHOWN.map((s) => ({ value: s, label: t(ORDER_STATUS[s]!.label) })) }, { name: "problem", label: t("Problems"), value: problem, options: [{ value: "1", label: t("With a reported problem") }] }]} clearHref="/dashboard/orders" apply={t("Show")} clear={t("Clear")} />
      {orders.length ? (
        <Table head={[t("Order"), t("Pieces"), t("Going to"), t("Status"), t("Amount")]}>
          {orders.map((o) => (
            <tr key={o.id}>
              <td><Link href={`/dashboard/orders/${o.id}`} className="link font-semibold">{o.order.number}</Link><br /><span className="text-muted">{date(o.createdAt)}</span></td>
              <td>{o.items.map((i) => <div key={i.id}>{i.quantity > 1 && `${i.quantity} × `}{i.title}, {t(i.size)}</div>)}</td>
              <td>{o.order.shipName}<br /><span className="text-muted">{countryName(o.order.shipCountry, locale)}</span></td>
              <td className="space-y-1"><Status tone={ORDER_STATUS[o.status]!.tone}>{t(ORDER_STATUS[o.status]!.label)}</Status>{o.disputes.length > 0 && <div><Status tone="bad">{t("Problem reported")}</Status></div>}</td>
              <td>{money(o.itemsCents + o.shippingCents)}</td>
            </tr>
          ))}
        </Table>
      ) : (
        <EmptyState title={q || status || problem ? t("Nothing matches") : t("No orders yet")}>{q || status || problem ? t("Try another word or status.") : t("When someone buys a piece, you get an email and find everything you need here.")}</EmptyState>
      )}
      <Pagination page={page} total={total} pageSize={SIZE} href={(p) => `/dashboard/orders${query({ q, status, problem, page: p })}`} />
    </>
  );
}
