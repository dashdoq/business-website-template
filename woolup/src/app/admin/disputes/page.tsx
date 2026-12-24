import { Link } from "@/components/link";
import { ConfirmButton } from "@/components/ui/action-button";
import { ActionForm, SubmitButton, TextArea, TextField } from "@/components/ui/form";
import { EmptyState, PageHeader, Panel, Status } from "@/components/ui/layout";
import { formatDate } from "@/lib/dates";
import { DISPUTE_REASONS, DISPUTE_STATUS } from "@/lib/labels";
import { labelOf } from "@/lib/catalog";
import { formatMoney } from "@/lib/money";
import { db } from "@/server/db";
import { grossOf } from "@/server/orders";
import { decideDispute, writeInDispute } from "../actions";

export const metadata = { title: "Disputes" };

export default async function Disputes({ searchParams }: { searchParams: Promise<{ closed?: string }> }) {
  const closed = (await searchParams).closed === "1";
  const disputes = await db.dispute.findMany({
    where: { status: { in: closed ? ["RESOLVED_REFUNDED", "RESOLVED_REJECTED"] : ["ESCALATED", "OPEN"] } },
    orderBy: closed ? { resolvedAt: "desc" } : [{ status: "desc" }, { createdAt: "asc" }],
    take: 50,
    include: { openedBy: true, messages: { orderBy: { createdAt: "asc" }, include: { author: true } }, sellerOrder: { include: { order: true, seller: true, items: true } } },
  });
  return (
    <>
      <PageHeader title="Disputes" description="Buyer and maker first try to solve it together. Either can ask woolup to decide, and those come first here." actions={<Link href={closed ? "/admin/disputes" : "/admin/disputes?closed=1"} className="link">{closed ? "Show open disputes" : "Show closed disputes"}</Link>} />
      {!disputes.length && <EmptyState title={closed ? "No closed disputes" : "No open disputes"}>{!closed && "Good news. Nobody is waiting for a decision."}</EmptyState>}
      {disputes.map((d) => {
        const left = grossOf(d.sellerOrder) - d.sellerOrder.refundedCents;
        return (
          <Panel key={d.id} title={labelOf(DISPUTE_REASONS, d.reason)} description={<><Status tone={DISPUTE_STATUS[d.status]!.tone}>{DISPUTE_STATUS[d.status]!.label}</Status> <Link href={`/admin/orders/${d.sellerOrderId}`} className="link">Order {d.sellerOrder.order.number}</Link>, {d.sellerOrder.seller.shopName}, {formatMoney(left)} can still be refunded</>}>
            <ul className="max-w-2xl space-y-4">
              <li><p className="text-sm text-muted">{d.openedBy?.name ?? "Former member"} (buyer), {formatDate(d.createdAt, "en", true)}</p><p className="whitespace-pre-line">{d.description}</p></li>
              {d.messages.map((m) => <li key={m.id}><p className="text-sm text-muted">{m.author?.role === "ADMIN" ? "woolup" : (m.author?.name ?? "Former member")}, {formatDate(m.createdAt, "en", true)}</p><p className="whitespace-pre-line">{m.body}</p></li>)}
            </ul>
            {d.resolution && <p className="mt-5 max-w-2xl border-l-4 border-moss pl-4">{d.refundCents ? `${formatMoney(d.refundCents)} refunded. ` : "No refund. "}{d.resolution}</p>}
            {!closed && (
              <div className="mt-6 max-w-2xl space-y-5">
                <ActionForm action={writeInDispute} resetOnSuccess className="space-y-3">
                  <input type="hidden" name="id" value={d.id} />
                  <TextArea name="body" label="Write to both sides" rows={3} />
                  <SubmitButton variant="secondary">Send</SubmitButton>
                </ActionForm>
                {d.reason === "CHARGEBACK" ? (
                  <p className="text-muted">The bank decides on this one. Answer it in the Stripe dashboard; it closes here by itself once Stripe reports the outcome.</p>
                ) : <ConfirmButton action={decideDispute} fields={{ id: d.id }} variant="primary" confirmVariant="primary" size="md" label="Decide" title="Decide this dispute" body={`Enter 0 to close it without a refund. At most ${formatMoney(left)} can be refunded.`} confirmLabel="Decide">
                  <TextField name="amount" label="Refund to the buyer" prefix="€" inputMode="decimal" defaultValue="0" />
                  <TextArea name="note" label="Explanation, sent to both sides" />
                </ConfirmButton>}
              </div>
            )}
          </Panel>
        );
      })}
    </>
  );
}
