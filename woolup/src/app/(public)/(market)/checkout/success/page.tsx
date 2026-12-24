import { notFound } from "next/navigation";
import { SimplePage } from "@/components/site/simple-page";
import { ButtonLink } from "@/components/ui/button";
import { getT } from "@/i18n/server";
import { requireUser } from "@/server/auth";
import { db } from "@/server/db";
import { Refresh } from "./refresh";

export const metadata = { title: "Thank you", robots: { index: false } };

export default async function SuccessPage({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const user = await requireUser();
  const { t } = await getT();
  const order = await db.order.findFirst({ where: { number: (await searchParams).order ?? "", buyerId: user.id }, include: { sellerOrders: { include: { seller: { select: { shopName: true } } } } } });
  if (!order) notFound();
  if (order.status === "PENDING_PAYMENT") {
    // Coming back from the payment page doesn't prove anything; only the provider's message does.
    return (
      <SimplePage title={t("One moment, we're confirming your payment")} intro={<p>{t("This usually takes a few seconds. You can close this page; we'll email you as soon as it's done.")}</p>}>
        <Refresh />
      </SimplePage>
    );
  }
  if (order.status === "EXPIRED") {
    return <SimplePage title={t("This order has expired")} intro={<p>{t("If you did pay, we refund the full amount automatically.")}</p>}><ButtonLink href="/cart">{t("Back to your cart")}</ButtonLink></SimplePage>;
  }
  const shops = order.sellerOrders.map((s) => s.seller.shopName);
  return (
    <SimplePage
      title={t("Thank you. Your order is in good hands.")}
      intro={
        <>
          <p>{shops.length === 1 ? t("{shop} has been told and will start on it.", { shop: shops[0]! }) : t("The makers have been told: {shops}.", { shops: shops.join(", ") })}</p>
          <p>{t("Order {number}. A confirmation is on its way to {email}.", { number: order.number, email: order.email })}</p>
        </>
      }
    >
      <div className="flex flex-wrap gap-4">
        <ButtonLink href={`/account/orders/${order.number}`}>{t("Follow my order")}</ButtonLink>
        <ButtonLink href="/shop" variant="secondary">{t("Keep looking around")}</ButtonLink>
      </div>
    </SimplePage>
  );
}
