import type { Prisma } from "@/generated/prisma/client";
import { Link } from "@/components/link";
import { ActionButton } from "@/components/ui/action-button";
import { FilterBar } from "@/components/ui/filter-bar";
import { EmptyState, PageHeader, Status, Table } from "@/components/ui/layout";
import { Pagination, readPage } from "@/components/ui/pagination";
import { formatDate } from "@/lib/dates";
import { ORDER_STATUS, PAYOUT_STATUS } from "@/lib/labels";
import { formatMoney } from "@/lib/money";
import { query } from "@/lib/query";
import { db } from "@/server/db";
import { grossOf } from "@/server/orders";
import { retryPayout } from "../actions";

export const metadata = { title: "Orders and payouts" };
const SIZE = 50;

export default async function Orders({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; payout?: string; page?: string }> }) {
  const { q, status, payout, page: raw } = await searchParams;
  const page = readPage(raw);
  const where: Prisma.SellerOrderWhereInput = {
    order: { status: "PAID" },
    status: status && status in ORDER_STATUS ? (status as "NEW") : undefined,
    payoutStatus: payout && payout in PAYOUT_STATUS ? (payout as "READY") : undefined,
    ...(q ? { OR: [{ order: { number: { contains: q, mode: "insensitive" } } }, { order: { email: { contains: q, mode: "insensitive" } } }, { seller: { shopName: { contains: q, mode: "insensitive" } } }] } : {}),
  };
  const [orders, total] = await Promise.all([
    db.sellerOrder.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * SIZE, take: SIZE, include: { order: true, seller: true } }),
    db.sellerOrder.count({ where }),
  ]);
  const options = (map: typeof ORDER_STATUS) => Object.entries(map).map(([value, s]) => ({ value, label: s.label }));
  return (
    <>
      <PageHeader title="Orders and payouts" description="One row per maker. A buyer who bought from three makers has three rows with the same order number." />
      <FilterBar search={{ label: "Order number, buyer or shop", value: q }} choices={[{ name: "status", label: "Order", value: status, options: options(ORDER_STATUS) }, { name: "payout", label: "Payout", value: payout, options: options(PAYOUT_STATUS) }]} clearHref="/admin/orders" />
      {orders.length ? (
        <Table head={["Order", "Maker", "Total", "Commission", "Status", "Payout"]}>
          {orders.map((o) => (
            <tr key={o.id}>
              <td><Link href={`/admin/orders/${o.id}`} className="link font-semibold">{o.order.number}</Link>{o.order.provider === "SIMULATED" && <> <Status>Simulated</Status></>}<br /><span className="text-muted">{formatDate(o.createdAt)}</span></td>
              <td>{o.seller.shopName}</td>
              <td>{formatMoney(grossOf(o))}{o.refundedCents > 0 && <><br /><span className="text-sm text-muted">{formatMoney(o.refundedCents)} refunded</span></>}</td>
              <td>{formatMoney(o.commissionCents)}</td>
              <td><Status tone={ORDER_STATUS[o.status]!.tone}>{ORDER_STATUS[o.status]!.label}</Status></td>
              <td>
                <Status tone={PAYOUT_STATUS[o.payoutStatus]!.tone}>{PAYOUT_STATUS[o.payoutStatus]!.label}</Status>
                {o.payoutError && <p className="mt-1 max-w-60 text-sm text-danger">{o.payoutError}</p>}
                {(o.payoutStatus === "READY" || o.payoutError) && <div className="mt-2"><ActionButton action={retryPayout} fields={{ id: o.id }} variant="secondary" size="sm">{o.payoutStatus === "READY" ? "Pay out now" : "Take back again"}</ActionButton></div>}
              </td>
            </tr>
          ))}
        </Table>
      ) : (
        <EmptyState title="No orders found">Paid orders appear here.</EmptyState>
      )}
      <Pagination page={page} total={total} pageSize={SIZE} href={(p) => `/admin/orders${query({ q, status, payout, page: p })}`} />
    </>
  );
}
