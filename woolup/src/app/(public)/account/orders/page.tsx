import Image from "next/image";
import { Link } from "@/components/link";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState, PageHeader, Status } from "@/components/ui/layout";
import { Pagination, readPage } from "@/components/ui/pagination";
import { getT } from "@/i18n/server";
import { ORDER_STATUS, statusProps } from "@/lib/labels";
import { mediaUrl } from "@/lib/media";
import { requireUser } from "@/server/auth";
import { db } from "@/server/db";

export const metadata = { title: "My orders" };
const SIZE = 10;

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const user = await requireUser();
  const { t, date, money } = await getT();
  const page = readPage((await searchParams).page);
  const where = { buyerId: user.id, status: "PAID" as const };
  const [orders, total] = await Promise.all([
    db.order.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * SIZE, take: SIZE, include: { sellerOrders: { include: { items: true, seller: { select: { shopName: true } } } } } }),
    db.order.count({ where }),
  ]);
  return (
    <>
      <PageHeader title={t("My orders")} />
      {orders.length ? (
        <ul className="space-y-9">
          {orders.map((o) => (
            <li key={o.id} className="border-t border-charcoal/40 pt-4">
              <p className="flex flex-wrap items-baseline justify-between gap-x-6">
                <Link href={`/account/orders/${o.number}`} className="link text-lg font-semibold">{t("Order {number}", { number: o.number })}</Link>
                <span className="text-muted">{date(o.createdAt)}, {money(o.totalCents)}</span>
              </p>
              <ul className="mt-3 space-y-4">
                {o.sellerOrders.map((so) => {
                  const status = statusProps(ORDER_STATUS, so.status);
                  return (
                    <li key={so.id} className="flex flex-wrap items-center gap-x-5 gap-y-2">
                      <span className="flex -space-x-2">
                        {so.items.slice(0, 4).map((i) => <span key={i.id} className="relative h-17 w-14 overflow-hidden rounded-xs border-2 border-ivory bg-cream">{i.imageKey && <Image src={mediaUrl(i.imageKey)} alt="" fill sizes="3.5rem" className="object-cover" />}</span>)}
                      </span>
                      <span className="min-w-0 flex-1 basis-52"><span className="block">{so.items.map((i) => i.title).join(", ")}</span><span className="text-muted">{t("From {name}", { name: so.seller.shopName })}</span></span>
                      <Status tone={status.tone}>{t(status.label)}</Status>
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title={t("No orders yet")} action={<ButtonLink href="/shop">{t("Look around")}</ButtonLink>}>{t("When you buy something, you can follow it here from the first stitch to your door.")}</EmptyState>
      )}
      <Pagination page={page} total={total} pageSize={SIZE} href={(p) => `/account/orders?page=${p}`} />
    </>
  );
}
