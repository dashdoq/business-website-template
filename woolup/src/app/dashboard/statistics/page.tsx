import { ColumnChart } from "@/components/charts/column-chart";
import { Figures, RankedBars } from "@/components/charts/figures";
import { PeriodPicker } from "@/components/charts/period-picker";
import { PageHeader } from "@/components/ui/layout";
import { getT } from "@/i18n/server";
import { countryName } from "@/lib/countries";
import { DAY } from "@/lib/dates";
import { requireSeller } from "@/server/auth";
import { db } from "@/server/db";
import { bucketLabel, readPeriod, salesByDay, viewsByDay } from "@/server/statistics";

export const metadata = { title: "Statistics" };

export default async function Statistics({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const { seller } = await requireSeller();
  const { t, money, locale } = await getT();
  const period = readPeriod((await searchParams).days);
  const since = new Date(Date.now() - period * DAY);
  const paid = { sellerId: seller.id, order: { status: "PAID" as const, paidAt: { gte: since } } };
  const [sales, views, totals, orders, seen, followers] = await Promise.all([
    salesByDay(period, seller.id),
    viewsByDay(period, seller.id),
    db.sellerOrder.aggregate({ where: paid, _sum: { itemsCents: true, shippingCents: true, refundedCents: true }, _count: true }),
    db.sellerOrder.findMany({ where: paid, select: { order: { select: { shipCountry: true } } } }),
    db.productViewDaily.groupBy({ by: ["productId"], where: { product: { sellerId: seller.id }, day: { gte: since } }, _sum: { count: true }, orderBy: { _sum: { count: "desc" } }, take: 8 }),
    db.follow.count({ where: { sellerId: seller.id } }),
  ]);
  const titles = await db.product.findMany({ where: { id: { in: seen.map((s) => s.productId) } }, select: { id: true, title: true } });
  const countries = [...orders.reduce((map, o) => map.set(o.order.shipCountry, (map.get(o.order.shipCountry) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]).slice(0, 8);
  const viewCount = views.reduce((sum, v) => sum + v.value, 0);
  const s = totals._sum;
  const points = (rows: { day: Date; value: number }[]) => rows.map((r) => ({ label: bucketLabel(r.day, locale), value: r.value }));
  const step = period <= 30 ? t("Day") : period <= 90 ? t("Week from") : t("30 days from");
  return (
    <>
      <PageHeader title={t("Statistics")} description={t("Sales are after refunds and include delivery. Your own visits aren't counted.")} />
      <PeriodPicker value={period} href="/dashboard/statistics" label={t("Period")} names={{ 30: t("Last 30 days"), 90: t("Last 90 days"), 365: t("Last year") }} />
      <Figures
        items={[
          { label: t("Sales"), value: money((s.itemsCents ?? 0) + (s.shippingCents ?? 0) - (s.refundedCents ?? 0)) },
          { label: t("Orders"), value: totals._count, note: viewCount >= 100 ? t("{count} per 100 views", { count: ((totals._count / viewCount) * 100).toFixed(1) }) : undefined },
          { label: t("Product views"), value: viewCount },
          { label: t("Followers"), value: followers, note: t("In total") },
        ]}
      />
      <div className="mt-11 space-y-14">
        <ColumnChart title={t("Sales")} unit="money" points={points(sales)} valueLabel={t("Sales")} periodLabel={step} />
        <ColumnChart title={t("Product views")} points={points(views)} valueLabel={t("Views")} periodLabel={step} />
        <div className="grid gap-11 xl:grid-cols-2">
          <RankedBars title={t("Most viewed pieces")} empty={t("Nobody has looked in this period yet.")} items={seen.map((v) => ({ label: titles.find((x) => x.id === v.productId)?.title ?? "", value: v._sum.count ?? 0 }))} />
          <RankedBars title={t("Where your orders go")} empty={t("No orders in this period.")} items={countries.map(([c, n]) => ({ label: countryName(c, locale), value: n }))} />
        </div>
      </div>
    </>
  );
}
