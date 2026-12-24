import type { ConversationKind, Prisma } from "@/generated/prisma/client";
import { translatorFor } from "@/i18n/server";
import { MINUTE } from "@/lib/dates";
import { env } from "@/lib/env";
import { UserError } from "@/lib/errors";
import { db } from "./db";
import { sendEmail } from "./email";

const include = {
  buyer: { select: { id: true, name: true, email: true, locale: true } },
  seller: { select: { id: true, slug: true, shopName: true, userId: true, avatarKey: true, user: { select: { email: true, locale: true } } } },
  product: { select: { slug: true, title: true, priceCents: true, images: { take: 1, orderBy: { position: "asc" }, select: { key: true, alt: true } } } },
  messages: { orderBy: { createdAt: "asc" } },
} satisfies Prisma.ConversationInclude;
export type ConversationDetails = Prisma.ConversationGetPayload<{ include: typeof include }>;

/** Continues the existing conversation about the same piece, or starts one. */
export async function startConversation(input: { buyerId: string; sellerId: string; productId: string | null; kind: ConversationKind; body: string }): Promise<string> {
  const seller = await db.sellerProfile.findFirst({ where: { id: input.sellerId, status: "ACTIVE" } });
  if (!seller) throw new UserError("This shop can't receive messages at the moment.");
  if (seller.userId === input.buyerId) throw new UserError("This is your own shop.");
  const { body, ...key } = input;
  const conversation = (await db.conversation.findFirst({ where: key })) ?? (await db.conversation.create({ data: key }));
  await addMessage(conversation.id, input.buyerId, body);
  return conversation.id;
}

export async function reply(conversationId: string, userId: string, body: string): Promise<void> {
  if (!(await getConversation(conversationId, userId))) throw new UserError("We couldn't find this conversation.");
  await addMessage(conversationId, userId, body);
}

async function addMessage(conversationId: string, senderId: string, body: string) {
  const conversation = await db.conversation.findUniqueOrThrow({ where: { id: conversationId }, include });
  const fromBuyer = conversation.buyerId === senderId;
  const now = new Date();
  const previous = conversation.messages.at(-1);
  await db.$transaction([
    db.message.create({ data: { conversationId, senderId, body } }),
    db.conversation.update({ where: { id: conversationId }, data: { lastMessageAt: now, ...(fromBuyer ? { buyerReadAt: now } : { sellerReadAt: now }) } }),
  ]);
  // One email per burst of messages, not one per line.
  if (previous?.senderId === senderId && now.getTime() - previous.createdAt.getTime() < 15 * MINUTE) return;

  const to = fromBuyer ? conversation.seller.user : conversation.buyer;
  const from = fromBuyer ? conversation.buyer.name : conversation.seller.shopName;
  const { t } = translatorFor(to.locale);
  await sendEmail(to.email, {
    locale: to.locale,
    subject: t("New message from {name}", { name: from }),
    heading: t("{name} wrote to you", { name: from }),
    paragraphs: [body.length > 400 ? `${body.slice(0, 400)}…` : body],
    button: { label: t("Read and reply"), url: `${env().APP_URL}/${fromBuyer ? "dashboard" : "account"}/messages/${conversationId}` },
  });
}

/** Only the two people in it can open a conversation. */
export async function getConversation(id: string, userId: string): Promise<ConversationDetails | null> {
  return db.conversation.findFirst({ where: { id, OR: [{ buyerId: userId }, { seller: { userId } }] }, include });
}

export async function markRead(conversation: { id: string; buyerId: string }, userId: string) {
  await db.conversation.update({ where: { id: conversation.id }, data: conversation.buyerId === userId ? { buyerReadAt: new Date() } : { sellerReadAt: new Date() } });
}

const listInclude = { ...include, messages: { orderBy: { createdAt: "desc" }, take: 1 } } satisfies Prisma.ConversationInclude;
export const listConversations = (who: { buyerId: string } | { sellerId: string }) =>
  db.conversation.findMany({ where: who, include: listInclude, orderBy: { lastMessageAt: "desc" }, take: 100 });

export const isUnread = (c: { lastMessageAt: Date; buyerReadAt: Date | null; sellerReadAt: Date | null }, side: "buyer" | "seller") => {
  const read = side === "buyer" ? c.buyerReadAt : c.sellerReadAt;
  return !read || read < c.lastMessageAt;
};

export async function unreadForSeller(sellerId: string): Promise<number> {
  const rows = await db.conversation.findMany({ where: { sellerId }, select: { lastMessageAt: true, buyerReadAt: true, sellerReadAt: true } });
  return rows.filter((c) => isUnread(c, "seller")).length;
}
