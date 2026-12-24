import Image from "next/image";
import { notFound } from "next/navigation";
import { DisputeThread, OrderHistory } from "@/components/orders/order-parts";
import { Link } from "@/components/link";
import { ActionButton, ConfirmButton } from "@/components/ui/action-button";
import { Facts } from "@/components/ui/facts";
import { ActionForm, SubmitButton, TextArea, TextField } from "@/components/ui/form";
import { PageHeader, Panel, Status } from "@/components/ui/layout";
import { getT } from "@/i18n/server";
import { countryName } from "@/lib/countries";
import { DAY } from "@/lib/dates";
import { ORDER_STATUS, PAYOUT_STATUS } from "@/lib/labels";
import { mediaUrl } from "@/lib/media";
import { centsToInput } from "@/lib/money";
import { requireSeller } from "@/server/auth";
import { db } from "@/server/db";
import { grossOf, payoutFor, sellerOrderInclude } from "@/server/orders";
import { beginOrder, cancel, refundDispute, sendOrder } from "../../actions";

export const metadata = { title: "Order" };

export default async function SellerOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { user, seller } = await requireSeller();
  const { t, date, money, locale } = await getT();
  const o = await db.sellerOrder.findFirst({ where: { id: (await params).id, sellerId: seller.id, order: { status: "PAID" } }, include: sellerOrderInclude });
  if (!o) notFound();
  const status = ORDER_STATUS[o.status]!;
  const toSend = o.status === "NEW" || o.status === "IN_PRODUCTION";
  const { order } = o;
  const left = grossOf(o) - o.refundedCents;
  const sendBy = new Date((order.paidAt ?? o.createdAt).getTime() + Math.ceil((o.maxDeliveryDays * 7) / 5) * DAY);
  return (
    <>
      <Link href="/dashboard/orders" className="link">{t("All orders")}</Link>
      <PageHeader className="mt-4" title={t("Order {number}", { number: order.number })} description={<><Status tone={status.tone}>{t(status.label)}</Status> {t("Placed on {date}", { date: date(o.createdAt) })}</>} />

      {o.disputes.length > 0 && (
        <div className="mb-11">
          <DisputeThread
            order={o}
            userId={user.id}
            actions={(d) =>
              left > 0 && d.reason !== "CHARGEBACK" && (
                <ConfirmButton action={refundDispute} fields={{ id: d.id }} variant="primary" confirmVariant="primary" label={t("Refund the buyer")} title={t("Refund and settle")} body={t("This closes the reported problem. You can refund everything or a part you both agreed on, up to {amount}.", { amount: money(left) })} confirmLabel={t("Refund")}>
                  <TextField name="amount" label={t("Amount")} prefix="€" inputMode="decimal" defaultValue={centsToInput(left)} />
                  <TextArea name="note" label={t("Message to the buyer")} rows={3} />
                </ConfirmButton>
              )
            }
          />
        </div>
      )}

      {toSend && (
        <Panel title={t("What to do now")} description={t("The buyer expects it by {date}.", { date: date(sendBy) })}>
          {o.status === "NEW" && (
            <div className="mb-8">
              <ActionButton action={beginOrder} fields={{ id: o.id }} variant="secondary">{t("I've started on it")}</ActionButton>
              <p className="mt-2 text-muted">{t("The buyer gets a short message. Skip this if it's ready to send.")}</p>
            </div>
          )}
          <ActionForm action={sendOrder} className="max-w-xl">
            <input type="hidden" name="id" value={o.id} />
            <div className="grid gap-6 sm:grid-cols-2">
              <TextField name="carrier" label={t("Carrier")} optional placeholder="PostNL, DHL, La Poste" />
              <TextField name="trackingNumber" label={t("Tracking number")} optional autoComplete="off" />
            </div>
            <TextField name="trackingUrl" type="url" label={t("Tracking link")} optional hint={t("Tracking protects you if a parcel gets lost.")} />
            <SubmitButton>{t("Mark as sent")}</SubmitButton>
          </ActionForm>
        </Panel>
      )}

      <Panel title={t("Pieces")}>
        <ul className="space-y-5">
          {o.items.map((i) => (
            <li key={i.id} className="flex gap-5">
              <span className="relative h-25 w-20 shrink-0 overflow-hidden rounded-xs bg-cream">{i.imageKey && <Image src={mediaUrl(i.imageKey)} alt="" fill sizes="5rem" className="object-cover" />}</span>
              <span><strong className="block font-semibold">{i.title}</strong>{t("Size")}: {t(i.size)}<br />{i.quantity} × {money(i.unitCents)}</span>
            </li>
          ))}
        </ul>
      </Panel>
      <div className="grid gap-x-12 md:grid-cols-2">
        <Panel title={t("Send to")}>
          <address className="text-lg leading-relaxed whitespace-pre-line not-italic">{[order.shipName, order.shipLine1, order.shipLine2, `${order.shipPostalCode} ${order.shipCity}`, countryName(order.shipCountry, locale)].filter(Boolean).join("\n")}</address>
          <p className="mt-3 text-[0.9375rem] text-muted">{t("Use this address for this order only, and don't keep it longer than your bookkeeping requires.")}</p>
        </Panel>
        <Panel title={t("History")}><OrderHistory events={o.events} /></Panel>
      </div>
      <Panel title={t("Your earnings")}>
        <Facts
          items={[
            [t("Pieces"), money(o.itemsCents)],
            [t("Delivery"), money(o.shippingCents)],
            [t("Refunded"), o.refundedCents > 0 && `−${money(o.refundedCents)}`],
            [t("Commission ({percent}%)", { percent: o.commissionBps / 100 }), `−${money(o.commissionCents)}`],
            [t("You receive"), <strong key="r">{money(o.payoutCents ?? payoutFor(o))}</strong>],
            [t("Payout"), <Status key="p" tone={PAYOUT_STATUS[o.payoutStatus]!.tone}>{t(PAYOUT_STATUS[o.payoutStatus]!.label)}</Status>],
          ]}
        />
      </Panel>
      {toSend && (
        <ConfirmButton action={cancel} fields={{ id: o.id }} variant="danger" label={t("Cancel this order")} title={t("Cancel and refund the buyer?")} body={t("The buyer gets everything back and the pieces return to your shop. Only do this when you really can't deliver.")} confirmLabel={t("Cancel and refund")}>
          <TextArea name="reason" label={t("What should the buyer know?")} rows={3} maxLength={500} />
        </ConfirmButton>
      )}
    </>
  );
}
