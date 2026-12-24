import Image from "next/image";
import { notFound } from "next/navigation";
import { DisputeThread, OrderHistory } from "@/components/orders/order-parts";
import { Link } from "@/components/link";
import { Stars } from "@/components/shop/stars";
import { ActionButton, ConfirmButton } from "@/components/ui/action-button";
import { ButtonLink } from "@/components/ui/button";
import { Facts } from "@/components/ui/facts";
import { SelectField, TextArea } from "@/components/ui/form";
import { Notice, PageHeader, Status } from "@/components/ui/layout";
import { getT } from "@/i18n/server";
import { countryName } from "@/lib/countries";
import { DAY } from "@/lib/dates";
import { DISPUTE_REASONS, ORDER_STATUS, statusProps } from "@/lib/labels";
import { mediaUrl } from "@/lib/media";
import { requireUser } from "@/server/auth";
import { db } from "@/server/db";
import { sellerOrderInclude, type SellerOrderDetails } from "@/server/orders";
import { canDispute, canWithdraw } from "@/server/trust";
import { confirmReceived, reportProblem, withdrawFromPurchase } from "../../actions";
import { ReviewForm } from "./review-form";

export async function generateMetadata({ params }: { params: Promise<{ number: string }> }) {
  return { title: `Order ${(await params).number}` };
}

export default async function OrderPage({ params }: { params: Promise<{ number: string }> }) {
  const user = await requireUser();
  const { t, date, money, locale } = await getT();
  const order = await db.order.findFirst({ where: { number: (await params).number, buyerId: user.id, status: "PAID" }, include: { sellerOrders: { include: sellerOrderInclude } } });
  if (!order) notFound();
  return (
    <>
      <Link href="/account/orders" className="link">{t("All orders")}</Link>
      <PageHeader className="mt-4" title={t("Order {number}", { number: order.number })} description={t("Placed on {date}", { date: date(order.createdAt) })} />
      {order.sellerOrders.map((so) => <Parcel key={so.id} so={so} userId={user.id} />)}
      <section aria-labelledby="summary" className="grid gap-9 border-t border-charcoal/40 pt-7 md:grid-cols-2">
        <div>
          <h2 id="summary" className="text-heading">{t("Payment")}</h2>
          <div className="mt-4">
            <Facts items={[[t("Pieces"), money(order.itemsCents)], [t("Delivery"), order.shippingCents ? money(order.shippingCents) : t("Free")], [t("Total"), <strong key="t">{money(order.totalCents)}</strong>], [t("Paid on"), order.paidAt && date(order.paidAt)]]} />
          </div>
        </div>
        <div>
          <h2 className="text-heading">{t("Delivery address")}</h2>
          <address className="mt-4 whitespace-pre-line not-italic">{[order.shipName, order.shipLine1, order.shipLine2, `${order.shipPostalCode} ${order.shipCity}`, countryName(order.shipCountry, locale)].filter(Boolean).join("\n")}</address>
        </div>
      </section>
    </>
  );
}

async function Parcel({ so, userId }: { so: SellerOrderDetails; userId: string }) {
  const { t, date, money } = await getT();
  const status = statusProps(ORDER_STATUS, so.status);
  const openDispute = so.disputes.some((d) => d.status === "OPEN" || d.status === "ESCALATED");
  const reasons = DISPUTE_REASONS.filter((r) => r.value !== "WITHDRAWAL").map((r) => ({ value: r.value, label: t(r.label) }));
  const paid = so.order.paidAt ?? so.createdAt;
  // Working days, so weekends are added to the estimate.
  const calendar = (days: number) => date(new Date(paid.getTime() + Math.ceil((days * 7) / 5) * DAY));
  return (
    <section aria-label={t("Parcel from {name}", { name: so.seller.shopName })} className="mb-11 border-t border-charcoal/40 pt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-heading">{t("From")} <Link href={`/maker/${so.seller.slug}`} className="hover:underline">{so.seller.shopName}</Link></h2>
        <Status tone={status.tone}>{t(status.label)}</Status>
      </div>
      <div className="mt-6 grid gap-x-12 gap-y-8 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <ul className="space-y-6">
          {so.items.map((i) => (
            <li key={i.id} className="grid grid-cols-[5.5rem_1fr] gap-5">
              <span className="relative aspect-4/5 overflow-hidden rounded-xs bg-cream">{i.imageKey && <Image src={mediaUrl(i.imageKey)} alt="" fill sizes="5.5rem" className="object-cover" />}</span>
              <div>
                <p className="font-semibold">{i.product ? <Link href={`/product/${i.product.slug}`} className="hover:underline">{i.title}</Link> : i.title}</p>
                <p className="text-muted">{t(i.size)}, {i.quantity} × {money(i.unitCents)}</p>
                {i.review ? (
                  <div className="mt-2"><Stars value={i.review.rating} /><p className="mt-1">{i.review.body}</p></div>
                ) : (
                  so.status === "COMPLETED" && <ReviewForm itemId={i.id} title={i.title} />
                )}
              </div>
            </li>
          ))}
        </ul>
        <div className="space-y-6">
          <OrderHistory events={so.events} />
          {(so.status === "NEW" || so.status === "IN_PRODUCTION") && <p>{t("Expected between {from} and {to}.", { from: calendar(so.minDeliveryDays), to: calendar(so.maxDeliveryDays) })}</p>}
          {so.trackingNumber && <p>{so.carrier}: {so.trackingUrl ? <a href={so.trackingUrl} target="_blank" rel="noopener noreferrer" className="link">{so.trackingNumber}</a> : so.trackingNumber}</p>}
          {so.refundedCents > 0 && <Notice tone="good">{t("Refunded: {amount}", { amount: money(so.refundedCents) })}</Notice>}
        </div>
      </div>
      <div className="mt-7 space-y-6">
        {so.status === "SHIPPED" && !openDispute && (
          <Notice title={t("Did it arrive?")}>
            <p className="mb-3">{t("Confirming pays the maker. If something is wrong, report it first.")}</p>
            <ActionButton action={confirmReceived} fields={{ id: so.id }}>{t("Yes, I have it")}</ActionButton>
          </Notice>
        )}
        <DisputeThread order={so} userId={userId} />
        <div className="flex flex-wrap items-center gap-3">
          <ButtonLink href={`/maker/${so.seller.slug}/contact`} variant="secondary" size="sm">{t("Contact the maker")}</ButtonLink>
          {canWithdraw(so) && (
            <ConfirmButton action={withdrawFromPurchase} fields={{ id: so.id }} label={t("Withdraw from contract")} title={t("Withdraw from this purchase?")} body={t("You have 14 days after delivery and don't need a reason. Pieces made to your own specifications are excluded. We'll email you a confirmation with the date and time.")} confirmLabel={t("Confirm withdrawal")} confirmVariant="primary">
              <TextArea name="note" label={t("Anything the maker should know?")} optional maxLength={1000} />
            </ConfirmButton>
          )}
          {canDispute(so) && (
            <ConfirmButton action={reportProblem} fields={{ id: so.id }} variant="quiet" label={t("Report a problem")} title={t("What's wrong?")} body={t("The maker hears about it right away, and their payment waits until it's solved.")} confirmLabel={t("Send")} confirmVariant="primary">
              <SelectField name="reason" label={t("Reason")} placeholder={t("Choose a reason")} options={reasons} />
              <TextArea name="description" label={t("What happened?")} maxLength={3000} />
            </ConfirmButton>
          )}
        </div>
      </div>
    </section>
  );
}
