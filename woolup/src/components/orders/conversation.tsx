import Image from "next/image";
import { sendReply } from "@/app/thread-actions";
import { Link } from "@/components/link";
import { ActionForm, SubmitButton, TextArea } from "@/components/ui/form";
import { EmptyState } from "@/components/ui/layout";
import { getT } from "@/i18n/server";
import { cn } from "@/lib/cn";
import { mediaUrl } from "@/lib/media";
import { isUnread, type ConversationDetails, type listConversations } from "@/server/messaging";

type Side = "buyer" | "seller";
const base = (side: Side) => (side === "buyer" ? "/account/messages" : "/dashboard/messages");

export async function ConversationList({ items, side }: { items: Awaited<ReturnType<typeof listConversations>>; side: Side }) {
  const { t, date } = await getT();
  if (!items.length) {
    return (
      <EmptyState title={t("No messages yet")}>
        {side === "buyer" ? t("Questions you ask makers show up here, together with their answers.") : t("When someone asks about a piece or requests one, you'll find it here and in your email.")}
      </EmptyState>
    );
  }
  return (
    <ul className="divide-y divide-line border-y border-line">
      {items.map((c) => {
        const unread = isUnread(c, side);
        const name = side === "buyer" ? c.seller.shopName : c.buyer.name;
        const image = c.product?.images[0];
        return (
          <li key={c.id}>
            <Link href={`${base(side)}/${c.id}`} className="grid grid-cols-[3.5rem_1fr] items-center gap-4 py-4 hover:bg-cream/50">
              <span className="relative aspect-square overflow-hidden rounded-xs bg-cream">{image && <Image src={mediaUrl(image.key)} alt="" fill sizes="3.5rem" className="object-cover" />}</span>
              <span className="min-w-0">
                <span className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <span className={cn(unread && "font-bold")}>{name}{unread && <span className="sr-only"> ({t("unread")})</span>}</span>
                  <span className="text-[0.9375rem] text-muted">{date(c.lastMessageAt)}</span>
                </span>
                <span className="block truncate text-muted">{c.kind === "CUSTOM_REQUEST" && `${t("Custom request")}: `}{c.product?.title}</span>
                <span className={cn("block truncate", unread && "font-semibold")}>{c.messages[0]?.body}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export async function ConversationThread({ conversation: c, side, userId }: { conversation: ConversationDetails; side: Side; userId: string }) {
  const { t, date, money } = await getT();
  const other = side === "buyer" ? c.seller.shopName : c.buyer.name;
  const image = c.product?.images[0];
  return (
    <div className="max-w-2xl">
      <Link href={base(side)} className="link">{t("All messages")}</Link>
      <h1 className="mt-4 text-title">{side === "buyer" ? <Link href={`/maker/${c.seller.slug}`} className="hover:underline">{other}</Link> : other}</h1>
      {c.kind === "CUSTOM_REQUEST" && <p className="mt-1 text-lg text-muted">{t("Custom request")}</p>}
      {c.product && (
        <Link href={`/product/${c.product.slug}`} className="mt-5 flex items-center gap-4 rounded-sm bg-cream p-3 pr-5 hover:bg-beige/60">
          <span className="relative size-16 shrink-0 overflow-hidden rounded-xs">{image && <Image src={mediaUrl(image.key)} alt="" fill sizes="4rem" className="object-cover" />}</span>
          <span><span className="block font-semibold">{c.product.title}</span>{money(c.product.priceCents)}</span>
        </Link>
      )}
      <ol className="mt-8 space-y-6">
        {c.messages.map((m) => {
          const mine = m.senderId === userId;
          return (
            <li key={m.id} className={cn("max-w-[88%]", mine && "ml-auto")}>
              <p className="mb-1 text-[0.9375rem] text-muted">{mine ? t("You") : other}, {date(m.createdAt, true)}</p>
              <p className={cn("rounded-md px-4.5 py-3 break-words whitespace-pre-line", mine ? "bg-moss text-white" : "border border-line bg-white")}>{m.body}</p>
            </li>
          );
        })}
      </ol>
      <ActionForm action={sendReply} resetOnSuccess className="mt-9 space-y-4 border-t border-line pt-7">
        <input type="hidden" name="id" value={c.id} />
        <TextArea name="body" label={t("Your reply")} maxLength={3000} />
        <SubmitButton>{t("Send")}</SubmitButton>
      </ActionForm>
      {side === "seller" && c.kind === "CUSTOM_REQUEST" && (
        <p className="mt-6 text-muted">{t("Agreed on a price? Add the piece to your shop as made to order and send the link here, so the payment is protected for both of you.")} <Link href="/dashboard/products/new" className="link">{t("Add a product")}</Link></p>
      )}
    </div>
  );
}
