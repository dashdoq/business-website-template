import { Figures } from "@/components/charts/figures";
import { Link } from "@/components/link";
import { ActionButton } from "@/components/ui/action-button";
import { EmptyState, Notice, PageHeader, Panel, Status, Table } from "@/components/ui/layout";
import { Pagination, readPage } from "@/components/ui/pagination";
import { getT } from "@/i18n/server";
import { msg } from "@/lib/errors";
import { PAYOUT_STATUS } from "@/lib/labels";
import { requireSeller } from "@/server/auth";
import { db } from "@/server/db";
import { payoutFor, releaseDuePayouts } from "@/server/orders";
import { paymentProvider, readAccount } from "@/server/payments";
import { getSettings } from "@/server/settings";
import { connectStripe, openStripe, simulateOnboarding } from "../actions";

export const metadata = { title: "Earnings and payouts" };
const SIZE = 30;

const TYPES: Record<string, string> = {
  SALE: msg("Sale"),
  COMMISSION: msg("Commission"),
  REFUND: msg("Refund to the buyer"),
  COMMISSION_REFUND: msg("Commission returned"),
  PAYOUT: msg("Paid out to you"),
  PAYOUT_REVERSAL: msg("Taken back after a refund"),
};

/** The webhook normally reports this; asking once on return means people never wait for it. */
async function syncAccount(sellerId: string, accountId: string) {
  try {
    const status = await readAccount(accountId);
    await db.sellerProfile.update({ where: { id: sellerId }, data: { stripeDetailsSubmitted: status.detailsSubmitted, stripePayoutsEnabled: status.payoutsEnabled } });
    if (status.payoutsEnabled) await releaseDuePayouts(sellerId);
  } catch (error) {
    console.error("[earnings] account sync failed", error instanceof Error ? error.message : error);
  }
}

export default async function Earnings({ searchParams }: { searchParams: Promise<{ onboarding?: string; page?: string }> }) {
  const { seller } = await requireSeller();
  const { t, date, money } = await getT();
  const { onboarding, page: raw } = await searchParams;
  const page = readPage(raw);
  const provider = (() => {
    try {
      return paymentProvider();
    } catch {
      return null;
    }
  })();
  const before = await db.sellerProfile.findUniqueOrThrow({ where: { id: seller.id } });
  if (onboarding && provider === "STRIPE" && before.stripeAccountId) await syncAccount(seller.id, before.stripeAccountId);

  const [profile, open, paidOut, transactions, total, { commerce }] = await Promise.all([
    db.sellerProfile.findUniqueOrThrow({ where: { id: seller.id } }),
    db.sellerOrder.findMany({ where: { sellerId: seller.id, order: { status: "PAID" }, payoutStatus: { in: ["ON_HOLD", "READY"] } }, orderBy: { createdAt: "desc" }, include: { order: { select: { number: true } } } }),
    db.transaction.aggregate({ where: { sellerId: seller.id, type: { in: ["PAYOUT", "PAYOUT_REVERSAL"] } }, _sum: { amountCents: true } }),
    db.transaction.findMany({ where: { sellerId: seller.id }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: (page - 1) * SIZE, take: SIZE, include: { sellerOrder: { select: { id: true, order: { select: { number: true } } } } } }),
    db.transaction.count({ where: { sellerId: seller.id } }),
    getSettings(),
  ]);
  const sum = (status: string) => open.filter((o) => o.payoutStatus === status).reduce((n, o) => n + payoutFor(o), 0);
  const ready = profile.stripePayoutsEnabled;
  return (
    <>
      <PageHeader title={t("Earnings and payouts")} description={t("woolup keeps {percent}% of each new order, including delivery. The rest is transferred to you when the buyer has received it.", { percent: commerce.commissionBps / 100 })} />
      {ready ? (
        <Notice tone="good" title={t("You're ready to get paid")} className="mb-9">
          {profile.stripeAccountId && provider === "STRIPE" ? <ActionButton action={openStripe} variant="quiet" size="sm">{t("Open your Stripe account")}</ActionButton> : t("Payouts are simulated in this environment.")}
        </Notice>
      ) : (
        <Notice tone="attention" title={profile.stripeDetailsSubmitted ? t("Stripe is checking your details") : t("Connect your bank account")} className="mb-9">
          <p className="mb-3">
            {profile.stripeDetailsSubmitted
              ? t("That can take a day or two. If Stripe needs more from you, continue below.")
              : t("Payments go through Stripe. They ask for your identity document and bank account; woolup never sees either. You can sell before this is done, but your money waits until it is.")}
          </p>
          {provider === "STRIPE" ? (
            <ActionButton action={connectStripe}>{profile.stripeAccountId ? t("Continue with Stripe") : t("Connect with Stripe")}</ActionButton>
          ) : provider === "SIMULATED" ? (
            <ActionButton action={simulateOnboarding}>{t("Simulate this step")}</ActionButton>
          ) : (
            <p className="font-semibold">{t("Payouts aren't set up on this site yet. We'll email you when you can connect your account.")}</p>
          )}
        </Notice>
      )}
      <Figures
        items={[
          { label: t("On its way"), value: money(sum("ON_HOLD")), note: t("Orders that aren't completed yet") },
          { label: t("Ready to pay out"), value: money(sum("READY")), note: !ready && sum("READY") > 0 ? t("Waiting for your bank account") : undefined },
          { label: t("Paid out so far"), value: money(-(paidOut._sum.amountCents ?? 0)) },
        ]}
      />
      {open.length > 0 && (
        <Panel title={t("Still to come")} className="mt-11">
          <Table head={[t("Order"), t("Amount"), t("Payout")]}>
            {open.map((o) => (
              <tr key={o.id}>
                <td><Link href={`/dashboard/orders/${o.id}`} className="link">{o.order.number}</Link></td>
                <td>{money(payoutFor(o))}</td>
                <td><Status tone={PAYOUT_STATUS[o.payoutStatus]!.tone}>{t(PAYOUT_STATUS[o.payoutStatus]!.label)}</Status>{o.payoutError && <p className="mt-1 text-danger">{t("The last transfer didn't work. We try again every day.")}</p>}</td>
              </tr>
            ))}
          </Table>
        </Panel>
      )}
      <Panel title={t("Every movement")} className="mt-11">
        {transactions.length ? (
          <Table head={[t("Date"), t("What"), t("Order"), t("Amount")]}>
            {transactions.map((x) => (
              <tr key={x.id}>
                <td>{date(x.createdAt)}</td>
                <td>{t(TYPES[x.type] ?? x.type)}</td>
                <td>{x.sellerOrder && <Link href={`/dashboard/orders/${x.sellerOrder.id}`} className="link">{x.sellerOrder.order.number}</Link>}</td>
                <td className="tabular-nums">{money(x.amountCents)}</td>
              </tr>
            ))}
          </Table>
        ) : (
          <EmptyState title={t("Nothing here yet")}>{t("Sales, commission, refunds and payouts appear here one by one, so you can always check the sums.")}</EmptyState>
        )}
        <Pagination page={page} total={total} pageSize={SIZE} href={(p) => `/dashboard/earnings?page=${p}`} />
      </Panel>
    </>
  );
}
