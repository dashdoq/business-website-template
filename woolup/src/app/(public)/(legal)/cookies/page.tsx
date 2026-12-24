import type { Metadata } from "next";
import { CookieSettings } from "@/components/site/cookie-notice";
import { LegalPage } from "@/components/site/simple-page";
import { canSeeMarketplace } from "@/server/launch";

export const metadata: Metadata = { title: "Cookies" };

export default async function CookiesPage() {
  const market = await canSeeMarketplace();
  return (
    <LegalPage title="Cookies" updated="Last updated December 2026">
      <p>woolup uses as few cookies as possible. There are no advertising or tracking cookies, and no analytics from third parties.</p>
      {!market && <p>While we prepare for launch, visiting this site sets no cookies at all. Only our own team, when logged in, gets a session cookie.</p>}
      <h2>Essential</h2>
      <p>These are needed for the site to work, so we don’t ask permission for them.</p>
      <ul>
        <li><strong>woolup.session</strong> keeps you logged in. It lasts 14 days.</li>
        <li><strong>authjs.csrf-token</strong> and <strong>authjs.callback-url</strong> protect the login. They disappear when you close the browser.</li>
        {market && <li><strong>woolup.cart</strong> remembers your cart. It lasts 30 days.</li>}
        {market && <li><strong>woolup.consent</strong> (stored in the browser, not a cookie) remembers your choice on this page.</li>}
      </ul>
      {market && (
        <>
          <h2>With your permission</h2>
          <ul>
            <li><strong>woolup.recent</strong> (stored in the browser) keeps the last pieces you looked at, to show them on the homepage. It never leaves your device.</li>
          </ul>
          <CookieSettings />
        </>
      )}
    </LegalPage>
  );
}
