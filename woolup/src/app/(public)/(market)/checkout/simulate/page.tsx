import { notFound } from "next/navigation";
import { SimplePage } from "@/components/site/simple-page";
import { ActionButton } from "@/components/ui/action-button";
import { Notice } from "@/components/ui/layout";
import { getT } from "@/i18n/server";
import { requireUser } from "@/server/auth";
import { db } from "@/server/db";
import { paymentProvider } from "@/server/payments";
import { simulatePayment } from "../actions";

export const metadata = { title: "Simulated payment", robots: { index: false } };

export default async function SimulatePage({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  if (paymentProvider() !== "SIMULATED") notFound();
  const user = await requireUser();
  const { t, money } = await getT();
  const order = await db.order.findFirst({ where: { number: (await searchParams).order ?? "", buyerId: user.id, provider: "SIMULATED" } });
  if (!order) notFound();
  return (
    <SimplePage title={t("Pay {total}", { total: money(order.totalCents) })}>
      <Notice tone="attention" title={t("This is a simulated payment")} className="mb-8">{t("Stripe isn't connected, so this page takes its place. No money moves. Add a Stripe test key to see the real payment page.")}</Notice>
      {order.status === "PENDING_PAYMENT" ? (
        <div className="flex flex-wrap gap-4">
          <ActionButton action={simulatePayment} fields={{ number: order.number, result: "pay" }} size="lg">{t("Simulate a successful payment")}</ActionButton>
          <ActionButton action={simulatePayment} fields={{ number: order.number, result: "cancel" }} size="lg" variant="secondary">{t("Cancel")}</ActionButton>
        </div>
      ) : (
        <p>{t("This order is already paid or has expired.")}</p>
      )}
    </SimplePage>
  );
}
