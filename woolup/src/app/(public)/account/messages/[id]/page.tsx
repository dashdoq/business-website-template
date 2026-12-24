import { notFound, redirect } from "next/navigation";
import { ConversationThread } from "@/components/orders/conversation";
import { getT } from "@/i18n/server";
import { requireUser } from "@/server/auth";
import { getConversation, markRead } from "@/server/messaging";

export const metadata = { title: "Messages" };

export default async function MessagePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const conversation = await getConversation((await params).id, user.id);
  if (!conversation) notFound();
  if (conversation.buyerId !== user.id) redirect((await getT()).path(`/dashboard/messages/${conversation.id}`));
  await markRead(conversation, user.id);
  return <ConversationThread conversation={conversation} side="buyer" userId={user.id} />;
}
