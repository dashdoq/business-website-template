import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Workspace } from "@/components/site/workspace";
import { requireAdmin } from "@/server/auth";
import { db } from "@/server/db";

export const metadata: Metadata = { title: { default: "Administration", template: "%s | woolup administration" }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  const [verification, reports, disputes] = await Promise.all([
    db.verificationRequest.count({ where: { status: "PENDING" } }),
    db.report.count({ where: { status: "OPEN" } }),
    db.dispute.count({ where: { status: "ESCALATED" } }),
  ]);
  return (
    <Workspace
      name="Administration"
      label="Administration"
      link={{ href: "/shop", label: "View the marketplace" }}
      groups={[
        { items: [{ href: "/admin", label: "Overview", exact: true }, { href: "/admin/registrations", label: "Maker registrations" }, { href: "/admin/launch", label: "Launch controls" }] },
        {
          title: "People",
          items: [{ href: "/admin/users", label: "Users" }, { href: "/admin/makers", label: "Makers" }, { href: "/admin/verification", label: "Verification", count: verification }, { href: "/admin/badges", label: "Badge rules" }, { href: "/admin/newsletter", label: "Newsletter" }],
        },
        {
          title: "Trade",
          items: [{ href: "/admin/products", label: "Products" }, { href: "/admin/orders", label: "Orders and payouts" }, { href: "/admin/disputes", label: "Disputes", count: disputes }, { href: "/admin/reports", label: "Reported content", count: reports }, { href: "/admin/commission", label: "Commission" }],
        },
        { title: "Shop window", items: [{ href: "/admin/homepage", label: "Homepage" }, { href: "/admin/collections", label: "Collections" }, { href: "/admin/categories", label: "Categories" }] },
        { title: "Records", items: [{ href: "/admin/statistics", label: "Statistics" }, { href: "/admin/tax-report", label: "Tax reporting" }, { href: "/admin/audit", label: "Activity log" }] },
      ]}
    >
      {children}
    </Workspace>
  );
}
