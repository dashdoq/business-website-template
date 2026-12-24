import { Figures } from "@/components/charts/figures";
import { ColumnChart } from "@/components/charts/column-chart";
import { ButtonLink } from "@/components/ui/button";
import { Notice, PageHeader } from "@/components/ui/layout";
import { env } from "@/lib/env";
import { formatMoney } from "@/lib/money";
import { db } from "@/server/db";
import { getSettings } from "@/server/settings";
import { bucketLabel, registrationsByDay, salesByDay } from "@/server/statistics";

export default async function AdminHome() {
  const { launch } = await getSettings();
  const live = launch.mode === "live";
  const [confirmed, invited, activated, makers, products, open, payouts, chart] = await Promise.all([
    db.preRegistration.count({ where: { status: { not: "PENDING" } } }),
    db.preRegistration.count({ where: { status: "INVITED" } }),
    db.preRegistration.count({ where: { status: "ACTIVATED" } }),
    db.sellerProfile.count({ where: { status: "ACTIVE" } }),
    db.product.count({ where: { status: "PUBLISHED" } }),
    db.sellerOrder.count({ where: { status: { in: ["NEW", "IN_PRODUCTION", "SHIPPED"] } } }),
    db.sellerOrder.count({ where: { payoutStatus: "READY" } }),
    live ? salesByDay(30) : registrationsByDay(30),
  ]);
  const e = env();
  const missing = [
    [!e.RESEND_API_KEY, "Email isn't connected (RESEND_API_KEY). Messages are written to .data/outbox instead of being sent."],
    [!e.STRIPE_SECRET_KEY, "Stripe isn't connected (STRIPE_SECRET_KEY). Payments are simulated outside production and refused in production."],
    [!!e.STRIPE_SECRET_KEY && !e.STRIPE_WEBHOOK_SECRET, "The Stripe webhook secret is missing (STRIPE_WEBHOOK_SECRET), so paid orders won't be confirmed."],
    [!e.S3_BUCKET, "No storage bucket is set (S3_BUCKET). Photos are kept on this server's disk."],
    [!e.CRON_SECRET, "Scheduled maintenance has no key (CRON_SECRET), so unpaid orders won't be released automatically."],
    [!e.COMPANY_NAME || !e.COMPANY_ADDRESS, "Company details are incomplete, which leaves visible gaps on the legal pages."],
  ].flatMap(([show, text]) => (show ? [String(text)] : []));

  return (
    <>
      <PageHeader
        title={live ? "The marketplace is open" : "The marketplace opens later"}
        description={live ? "Everyone can browse and buy." : "Visitors see the pre-launch page. You can preview the marketplace because you are an administrator."}
        actions={<ButtonLink href="/admin/launch" variant="secondary">Launch controls</ButtonLink>}
      />
      <Figures
        items={[
          { label: "Confirmed registrations", value: confirmed, note: `${invited} invited, ${activated} with a shop`, href: "/admin/registrations" },
          { label: "Active makers", value: makers, href: "/admin/makers" },
          { label: "Pieces for sale", value: products, href: "/admin/products" },
          { label: "Orders in progress", value: open, note: payouts ? `${payouts} payouts waiting` : undefined, href: "/admin/orders" },
        ]}
      />
      <div className="mt-11">
        <ColumnChart
          title={live ? `Sales in the last 30 days: ${formatMoney(chart.reduce((s, b) => s + b.value, 0))}` : "Confirmed registrations in the last 30 days"}
          unit={live ? "money" : "count"}
          points={chart.map((b) => ({ label: bucketLabel(b.day, "en"), value: b.value }))}
          valueLabel={live ? "Sales" : "Registrations"}
          periodLabel="Day"
        />
      </div>
      {missing.length > 0 && (
        <Notice tone="attention" title="Before you go live" className="mt-11">
          <ul className="list-disc space-y-1 pl-5">{missing.map((m) => <li key={m}>{m}</li>)}</ul>
        </Notice>
      )}
    </>
  );
}
