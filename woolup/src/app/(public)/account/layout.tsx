import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Container } from "@/components/ui/layout";
import { SideNav } from "@/components/ui/side-nav";
import { getT } from "@/i18n/server";
import { requireUser } from "@/server/auth";
import { canSeeMarketplace } from "@/server/launch";
import { isUnread, listConversations } from "@/server/messaging";

export const metadata: Metadata = { robots: { index: false } };

export default async function AccountLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const { t } = await getT();
  const [market, conversations] = await Promise.all([canSeeMarketplace(), listConversations({ buyerId: user.id })]);
  return (
    <Container className="grid gap-x-14 gap-y-7 pt-9 pb-24 md:pt-13 lg:grid-cols-[13.5rem_minmax(0,1fr)]">
      <SideNav
        label={t("Your account")}
        groups={[
          {
            items: [
              ...(market
                ? [
                    { href: "/account/orders", label: t("My orders") },
                    { href: "/account/messages", label: t("Messages"), count: conversations.filter((c) => isUnread(c, "buyer")).length },
                    { href: "/account/favorites", label: t("Favourites and lists") },
                  ]
                : []),
              { href: "/account", label: t("Account settings"), exact: true },
              { href: "/account/privacy", label: t("Privacy and data") },
              ...(user.seller ? [{ href: "/dashboard", label: t("My shop") }] : []),
            ],
          },
        ]}
      />
      <div className="min-w-0">{children}</div>
    </Container>
  );
}
