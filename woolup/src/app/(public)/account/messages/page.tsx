import { ConversationList } from "@/components/orders/conversation";
import { PageHeader } from "@/components/ui/layout";
import { getT } from "@/i18n/server";
import { requireUser } from "@/server/auth";
import { listConversations } from "@/server/messaging";

export const metadata = { title: "Messages" };

export default async function MessagesPage() {
  const user = await requireUser();
  const { t } = await getT();
  return (
    <>
      <PageHeader title={t("Messages")} />
      <ConversationList items={await listConversations({ buyerId: user.id })} side="buyer" />
    </>
  );
}
