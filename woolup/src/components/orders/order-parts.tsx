import { askWoolup, replyToDispute } from "@/app/thread-actions";
import { ConfirmButton } from "@/components/ui/action-button";
import { ActionForm, SubmitButton, TextArea } from "@/components/ui/form";
import { Status } from "@/components/ui/layout";
import { getT } from "@/i18n/server";
import { DISPUTE_REASONS, DISPUTE_STATUS, EVENTS, statusProps } from "@/lib/labels";
import { labelOf } from "@/lib/catalog";
import type { SellerOrderDetails } from "@/server/orders";
import type { ReactNode } from "react";

export async function OrderHistory({ events }: { events: SellerOrderDetails["events"] }) {
  const { t, date } = await getT();
  return (
    <ol className="space-y-3 border-l-2 border-dashed border-beige pl-5">
      {events.map((e) => (
        <li key={e.id} className="relative before:absolute before:top-2.5 before:-left-[1.6rem] before:size-2.5 before:rounded-full before:bg-terracotta">
          <span className="font-semibold">{t(EVENTS[e.type] ?? e.type)}</span> <span className="text-muted">{date(e.createdAt, true)}</span>
          {e.note && <span className="block">{e.note}</span>}
        </li>
      ))}
    </ol>
  );
}

/** The same discussion for buyer and maker. `actions` adds what only one of them can do. */
export async function DisputeThread({ order, userId, actions }: { order: SellerOrderDetails; userId: string; actions?: (dispute: SellerOrderDetails["disputes"][number]) => ReactNode }) {
  const { t, date, money } = await getT();
  return order.disputes.map((d) => {
    const open = d.status === "OPEN" || d.status === "ESCALATED";
    const status = statusProps(DISPUTE_STATUS, d.status);
    const nameOf = (author: { id: string; role: string } | null) =>
      author?.id === userId ? t("You") : author?.id === order.seller.user.id ? order.seller.shopName : author?.role === "ADMIN" ? "woolup" : order.order.shipName;
    return (
      <section key={d.id} aria-label={t("Reported problem")} className="border-l-4 border-ochre pl-5">
        <h3 className="flex flex-wrap items-center gap-3 font-sans text-lg font-semibold">{t("Reported problem")}: {t(labelOf(DISPUTE_REASONS, d.reason))} <Status tone={status.tone}>{t(status.label)}</Status></h3>
        <ol className="mt-4 space-y-4">
          <li>
            <p className="text-[0.9375rem] text-muted">{d.openedById === userId ? t("You") : order.order.shipName}, {date(d.createdAt, true)}</p>
            <p className="whitespace-pre-line">{d.reason === "CHARGEBACK" ? t(d.description) : d.description}</p>
          </li>
          {d.messages.map((m) => (
            <li key={m.id}>
              <p className="text-[0.9375rem] text-muted">{nameOf(m.author)}, {date(m.createdAt, true)}</p>
              <p className="whitespace-pre-line">{m.body}</p>
            </li>
          ))}
        </ol>
        {open ? (
          <>
            <ActionForm action={replyToDispute} resetOnSuccess className="mt-6 space-y-4">
              <input type="hidden" name="id" value={d.id} />
              <TextArea name="body" rows={3} label={t("Reply")} maxLength={3000} />
              <SubmitButton size="sm" variant="secondary">{t("Send reply")}</SubmitButton>
            </ActionForm>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              {actions?.(d)}
              {d.status === "OPEN" ? (
                <ConfirmButton action={askWoolup} fields={{ id: d.id }} label={t("Ask woolup to decide")} title={t("Ask woolup to decide?")} body={t("Do this when you can't agree. A person reads the whole discussion and decides about a refund.")} confirmLabel={t("Ask woolup")} confirmVariant="primary" />
              ) : (
                <p className="text-muted">{d.reason === "CHARGEBACK" ? t("We answer the bank with everything you add here. Their decision can take a few months.") : t("A person at woolup is looking at this and will email you both.")}</p>
              )}
            </div>
          </>
        ) : (
          <p className="mt-4 font-medium">{d.refundCents ? t("Settled with a refund of {amount}.", { amount: money(d.refundCents) }) : t("Closed without a refund.")} {d.reason === "CHARGEBACK" && d.resolution ? t(d.resolution) : d.resolution}</p>
        )}
      </section>
    );
  });
}
