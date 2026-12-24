import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Workspace } from "@/components/site/workspace";
import { Notice } from "@/components/ui/layout";
import { getT } from "@/i18n/server";
import { requireSeller } from "@/server/auth";
import { db } from "@/server/db";
import { canSeeMarketplace } from "@/server/launch";
import { unreadForSeller } from "@/server/messaging";

export const metadata: Metadata = { title: { default: "My shop", template: "%s | woolup" }, robots: { index: false } };

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const { seller } = await requireSeller();
  const { t } = await getT();
  const [market, unread, orders, disputes] = await Promise.all([
    canSeeMarketplace(),
    unreadForSeller(seller.id),
    db.sellerOrder.count({ where: { sellerId: seller.id, status: "NEW" } }),
    db.dispute.count({ where: { status: "OPEN", sellerOrder: { sellerId: seller.id } } }),
  ]);
  return (
    <Workspace
      name={seller.shopName}
      label={t("My shop")}
      link={market ? { href: `/maker/${seller.slug}`, label: t("View my shop") } : undefined}
      groups={[
        {
          items: [
            { href: "/dashboard", label: t("Overview"), exact: true },
            { href: "/dashboard/products", label: t("My products") },
            { href: "/dashboard/orders", label: t("Orders"), count: orders + disputes },
            { href: "/dashboard/messages", label: t("Messages"), count: unread },
          ],
        },
        {
          title: t("Results"),
          items: [
            { href: "/dashboard/earnings", label: t("Earnings and payouts") },
            { href: "/dashboard/statistics", label: t("Statistics") },
            { href: "/dashboard/reviews", label: t("Customer reviews") },
            { href: "/dashboard/badges", label: t("Badges") },
          ],
        },
        {
          title: t("Settings"),
          items: [
            { href: "/dashboard/shop", label: t("Shop page") },
            { href: "/dashboard/shipping", label: t("Shipping") },
            { href: "/dashboard/account", label: t("Seller details") },
            { href: "/account", label: t("Login and privacy") },
          ],
        },
      ]}
    >
      {seller.status === "SUSPENDED" && (
        <Notice tone="bad" title={t("Your shop is suspended")} className="mb-8">{t("Buyers can't see it. You can still finish open orders. We emailed you the reason and how to object.")}</Notice>
      )}
      {!market && (
        <Notice className="mb-8" title={t("woolup hasn't opened yet")}>{t("You can already set up your shop and add products. Buyers see them on opening day.")}</Notice>
      )}
      {children}
    </Workspace>
  );
}
