import { notFound } from "next/navigation";
import { ConversationThread } from "@/components/orders/conversation";
import { requireSeller } from "@/server/auth";
import { getConversation, markRead } from "@/server/messaging";

export const metadata = { title: "Messages" };

export default async function MessagePage({ params }: { params: Promise<{ id: string }> }) {
  const { user, seller } = await requireSeller();
  const conversation = await getConversation((await params).id, user.id);
  if (!conversation || conversation.sellerId !== seller.id) notFound();
  await markRead(conversation, user.id);
  return <ConversationThread conversation={conversation} side="seller" userId={user.id} />;
}
