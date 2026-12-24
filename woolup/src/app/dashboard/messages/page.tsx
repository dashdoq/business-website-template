import { ConversationList } from "@/components/orders/conversation";
import { PageHeader } from "@/components/ui/layout";
import { getT } from "@/i18n/server";
import { requireSeller } from "@/server/auth";
import { listConversations } from "@/server/messaging";

export const metadata = { title: "Messages" };

export default async function MessagesPage() {
  const { seller } = await requireSeller();
  const { t } = await getT();
  return (
    <>
      <PageHeader title={t("Messages")} />
      <ConversationList items={await listConversations({ sellerId: seller.id })} side="seller" />
    </>
  );
}
