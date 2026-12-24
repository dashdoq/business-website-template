import { notFound } from "next/navigation";
import { Link } from "@/components/link";
import { ConfirmButton } from "@/components/ui/action-button";
import { Facts } from "@/components/ui/facts";
import { TextArea, TextField } from "@/components/ui/form";
import { PageHeader, Panel, Status, Table } from "@/components/ui/layout";
import { countryName } from "@/lib/countries";
import { formatDate } from "@/lib/dates";
import { EVENTS, ORDER_STATUS, PAYOUT_STATUS } from "@/lib/labels";
import { centsToInput, formatMoney } from "@/lib/money";
import { db } from "@/server/db";
import { grossOf, payoutFor, sellerOrderInclude } from "@/server/orders";
import { refundOrder } from "../../actions";

export const metadata = { title: "Order" };

export default async function AdminOrder({ params }: { params: Promise<{ id: string }> }) {
  const o = await db.sellerOrder.findUnique({ where: { id: (await params).id }, include: { ...sellerOrderInclude, transactions: { orderBy: { createdAt: "asc" } } } });
  if (!o) notFound();
  const left = grossOf(o) - o.refundedCents;
  return (
    <>
      <Link href="/admin/orders" className="link">All orders</Link>
      <PageHeader
        className="mt-5"
        title={`Order ${o.order.number}`}
        description={<><Status tone={ORDER_STATUS[o.status]!.tone}>{ORDER_STATUS[o.status]!.label}</Status> <Status tone={PAYOUT_STATUS[o.payoutStatus]!.tone}>{PAYOUT_STATUS[o.payoutStatus]!.label}</Status></>}
        actions={
          o.order.status === "PAID" && left > 0 && (
            <ConfirmButton action={refundOrder} fields={{ id: o.id }} variant="danger" size="md" label="Refund" title="Refund the buyer" body={`At most ${formatMoney(left)}. The commission is reduced along with it. If the maker was already paid, their share is taken back.`} confirmLabel="Refund">
              <TextField name="amount" label="Amount" prefix="€" inputMode="decimal" defaultValue={centsToInput(left)} />
              <TextArea name="note" label="Reason" />
            </ConfirmButton>
          )
        }
      />
      <Panel title="Pieces">
        <Table head={["Piece", "Size", "Quantity", "Price"]}>
          {o.items.map((i) => <tr key={i.id}><td>{i.product ? <Link href={`/product/${i.product.slug}`} className="link">{i.title}</Link> : i.title}</td><td>{i.size}</td><td>{i.quantity}</td><td>{formatMoney(i.unitCents * i.quantity)}</td></tr>)}
        </Table>
        <div className="mt-6"><Facts items={[["Delivery", formatMoney(o.shippingCents)], ["Refunded", o.refundedCents > 0 && formatMoney(o.refundedCents)], [`Commission (${o.commissionBps / 100}%)`, formatMoney(o.commissionCents)], ["Maker receives", formatMoney(o.payoutCents ?? payoutFor(o))]]} /></div>
      </Panel>
      <Panel title="People">
        <Facts items={[["Buyer", `${o.order.buyer?.name ?? o.order.shipName}\n${o.order.email}`], ["Delivery address", [o.order.shipName, o.order.shipLine1, o.order.shipLine2, `${o.order.shipPostalCode} ${o.order.shipCity}`, countryName(o.order.shipCountry)].filter(Boolean).join("\n")], ["Maker", <Link key="m" href={`/admin/makers/${o.sellerId}`} className="link">{o.seller.shopName}</Link>], ["Sold as", o.sellerType === "TRADER" ? "Professional trader" : "Private person"], ["Tracking", [o.carrier, o.trackingNumber].filter(Boolean).join(", ")]]} />
      </Panel>
      <Panel title="History">
        <ul className="space-y-2">{o.events.map((e) => <li key={e.id}><span className="text-muted">{formatDate(e.createdAt, "en", true)}</span> {EVENTS[e.type] ?? e.type}{e.note && `. ${e.note}`}</li>)}</ul>
      </Panel>
      <Panel title="Money movements" description="Positive amounts are in the maker's favour.">
        <Table head={["When", "Type", "Amount", "Reference"]}>
          {o.transactions.map((x) => <tr key={x.id}><td>{formatDate(x.createdAt, "en", true)}</td><td>{x.type.toLowerCase().replace(/_/g, " ")}</td><td className="tabular-nums">{formatMoney(x.amountCents)}</td><td className="text-sm break-all text-muted">{x.externalId}</td></tr>)}
        </Table>
      </Panel>
    </>
  );
}
