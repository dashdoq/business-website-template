import { ColumnChart } from "@/components/charts/column-chart";
import { Figures, RankedBars } from "@/components/charts/figures";
import { PeriodPicker } from "@/components/charts/period-picker";
import { PageHeader } from "@/components/ui/layout";
import { countryName } from "@/lib/countries";
import { DAY } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { db } from "@/server/db";
import { bucketLabel, readPeriod, registrationsByDay, salesByDay } from "@/server/statistics";

export const metadata = { title: "Statistics" };

export default async function Statistics({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const period = readPeriod((await searchParams).days);
  const since = new Date(Date.now() - period * DAY);
  const paid = { order: { status: "PAID" as const, paidAt: { gte: since } } };
  const [sales, registrations, totals, orders, buyers, byCountry, topMakers] = await Promise.all([
    salesByDay(period),
    registrationsByDay(period),
    db.sellerOrder.aggregate({ where: paid, _sum: { itemsCents: true, shippingCents: true, refundedCents: true, commissionCents: true } }),
    db.order.count({ where: { status: "PAID", paidAt: { gte: since } } }),
    db.user.count({ where: { createdAt: { gte: since }, deletedAt: null } }),
    db.order.groupBy({ by: ["shipCountry"], where: { status: "PAID", paidAt: { gte: since } }, _count: true, orderBy: { _count: { shipCountry: "desc" } }, take: 10 }),
    db.sellerOrder.groupBy({ by: ["sellerId"], where: paid, _sum: { itemsCents: true }, orderBy: { _sum: { itemsCents: "desc" } }, take: 10 }),
  ]);
  const names = await db.sellerProfile.findMany({ where: { id: { in: topMakers.map((m) => m.sellerId) } }, select: { id: true, shopName: true } });
  const s = totals._sum;
  const turnover = (s.itemsCents ?? 0) + (s.shippingCents ?? 0) - (s.refundedCents ?? 0);
  const points = (rows: { day: Date; value: number }[]) => rows.map((r) => ({ label: bucketLabel(r.day, "en"), value: r.value }));
  const step = period <= 30 ? "Day" : period <= 90 ? "Week from" : "30 days from";
  return (
    <>
      <PageHeader title="Statistics" description="Sales are after refunds and include delivery." />
      <PeriodPicker value={period} href="/admin/statistics" label="Period" names={{ 30: "Last 30 days", 90: "Last 90 days", 365: "Last year" }} />
      <Figures items={[{ label: "Sales", value: formatMoney(turnover) }, { label: "Commission earned", value: formatMoney(s.commissionCents ?? 0) }, { label: "Orders", value: orders, note: orders ? `${formatMoney(Math.round(turnover / orders))} on average` : undefined }, { label: "New accounts", value: buyers }]} />
      <div className="mt-11 space-y-14">
        <ColumnChart title="Sales" unit="money" points={points(sales)} valueLabel="Sales" periodLabel={step} />
        <ColumnChart title="Confirmed maker registrations" points={points(registrations)} valueLabel="Registrations" periodLabel={step} />
        <div className="grid gap-11 xl:grid-cols-2">
          <RankedBars title="Where orders go" empty="No orders in this period." items={byCountry.map((c) => ({ label: countryName(c.shipCountry), value: c._count }))} />
          <RankedBars title="Best selling makers" empty="No orders in this period." items={topMakers.map((m) => ({ label: names.find((n) => n.id === m.sellerId)?.shopName ?? "Unknown", value: m._sum.itemsCents ?? 0, shown: formatMoney(m._sum.itemsCents ?? 0) }))} />
        </div>
      </div>
    </>
  );
}
