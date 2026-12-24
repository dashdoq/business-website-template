import type { ReactNode } from "react";
import { CookieNotice } from "@/components/site/cookie-notice";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { canSeeMarketplace } from "@/server/launch";

export default async function PublicLayout({ children }: { children: ReactNode }) {
  const market = await canSeeMarketplace();
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main id="content" className="flex-1">
        {children}
      </main>
      <SiteFooter />
      {/* Before launch the site stores nothing optional, so there is nothing to ask. */}
      {market && <CookieNotice />}
    </div>
  );
}
