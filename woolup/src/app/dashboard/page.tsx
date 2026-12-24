import { ArrowRight, Check, Circle } from "lucide-react";
import { Figures } from "@/components/charts/figures";
import { Link } from "@/components/link";
import { EmptyState, Notice, PageHeader, Panel, Status } from "@/components/ui/layout";
import { getT } from "@/i18n/server";
import { DAY } from "@/lib/dates";
import { ORDER_STATUS } from "@/lib/labels";
import { requireSeller } from "@/server/auth";
import { db } from "@/server/db";
import { unreadForSeller } from "@/server/messaging";

export default async function Overview({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const { user, seller } = await requireSeller();
  const { t, tn, money, date } = await getT();
  const { welcome } = await searchParams;
  const since = new Date(Date.now() - 30 * DAY);
  const [profile, products, profiles, recent, sales, unread, newOrders, disputes, views] = await Promise.all([
    db.sellerProfile.findUniqueOrThrow({ where: { id: seller.id }, include: { legal: { select: { id: true } } } }),
    db.product.count({ where: { sellerId: seller.id, status: "PUBLISHED" } }),
    db.shippingProfile.count({ where: { sellerId: seller.id } }),
    db.sellerOrder.findMany({ where: { sellerId: seller.id, order: { status: "PAID" } }, orderBy: { createdAt: "desc" }, take: 5, include: { order: true, items: true } }),
    db.sellerOrder.aggregate({ where: { sellerId: seller.id, order: { status: "PAID", paidAt: { gte: since } } }, _sum: { itemsCents: true, shippingCents: true, refundedCents: true }, _count: true }),
    unreadForSeller(seller.id),
    db.sellerOrder.count({ where: { sellerId: seller.id, status: "NEW" } }),
    db.dispute.count({ where: { status: "OPEN", sellerOrder: { sellerId: seller.id } } }),
    db.productViewDaily.aggregate({ where: { product: { sellerId: seller.id }, day: { gte: since } }, _sum: { count: true } }),
  ]);
  const steps = [
    { done: !!(profile.story && profile.avatarKey), href: "/dashboard/shop", label: t("Tell your story and add a photo of yourself") },
    { done: profiles > 0, href: "/dashboard/shipping", label: t("Say where you send to and what it costs") },
    { done: !!profile.legal, href: "/dashboard/account", label: t("Fill in your seller details") },
    { done: products > 0, href: "/dashboard/products/new", label: t("Publish your first piece") },
    { done: profile.stripePayoutsEnabled, href: "/dashboard/earnings", label: t("Connect your bank account to get paid") },
  ];
  const left = steps.filter((s) => !s.done).length;
  const todo = [
    newOrders > 0 && { href: "/dashboard/orders?status=NEW", text: tn(newOrders, { one: "{count} new order to start on", other: "{count} new orders to start on" }) },
    disputes > 0 && { href: "/dashboard/orders?problem=1", text: tn(disputes, { one: "{count} reported problem needs your answer", other: "{count} reported problems need your answer" }) },
    unread > 0 && { href: "/dashboard/messages", text: tn(unread, { one: "{count} unread message", other: "{count} unread messages" }) },
  ].filter((x) => !!x);
  const s = sales._sum;

  return (
    <>
      <PageHeader title={welcome ? t("Your shop is open, {name}", { name: user.name.split(" ")[0]! }) : t("Hello, {name}", { name: user.name.split(" ")[0]! })} />
      {todo.length > 0 && (
        <Notice tone="attention" className="mb-9">
          <ul>{todo.map((x) => <li key={x.href}><Link href={x.href} className="flex min-h-9 items-center justify-between gap-4 font-semibold hover:underline">{x.text}<ArrowRight className="size-5" aria-hidden /></Link></li>)}</ul>
        </Notice>
      )}
      {left > 0 && (
        <section aria-labelledby="steps" className="mb-11">
          <h2 id="steps" className="text-heading">{tn(left, { one: "{count} thing left to do", other: "{count} things left to do" })}</h2>
          <ul className="mt-4 border-t border-line">
            {steps.map((step) => (
              <li key={step.href} className="border-b border-line">
                {step.done ? (
                  <span className="flex min-h-13 items-center gap-3 text-muted"><Check className="size-5 text-moss" aria-hidden /><s>{step.label}</s><span className="sr-only">({t("done")})</span></span>
                ) : (
                  <Link href={step.href} className="flex min-h-13 items-center gap-3 font-semibold hover:bg-cream/60"><Circle className="size-5 text-terracotta" strokeWidth={1.8} aria-hidden />{step.label}</Link>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
      <h2 className="mb-4 text-heading">{t("The last 30 days")}</h2>
      <Figures
        items={[
          { label: t("Sales"), value: money((s.itemsCents ?? 0) + (s.shippingCents ?? 0) - (s.refundedCents ?? 0)) },
          { label: t("Orders"), value: sales._count },
          { label: t("Product views"), value: views._sum.count ?? 0 },
          { label: t("For sale now"), value: products },
        ]}
      />
      <Panel title={t("Latest orders")} className="mt-11">
        {recent.length ? (
          <ul className="divide-y divide-line border-y border-line">
            {recent.map((o) => (
              <li key={o.id}>
                <Link href={`/dashboard/orders/${o.id}`} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3.5 hover:bg-cream/50">
                  <span className="min-w-0"><span className="block font-semibold">{o.items.map((i) => i.title).join(", ")}</span><span className="text-muted">{o.order.shipName}, {date(o.createdAt)}</span></span>
                  <span className="flex items-center gap-5"><Status tone={ORDER_STATUS[o.status]!.tone}>{t(ORDER_STATUS[o.status]!.label)}</Status>{money(o.itemsCents + o.shippingCents)}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title={t("No orders yet")}>{t("The first one can take a while. Sharing your shop with people who know your work helps most.")}</EmptyState>
        )}
      </Panel>
    </>
  );
}
