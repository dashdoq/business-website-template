import type { Metadata } from "next";
import { Link } from "@/components/link";
import { LegalPage } from "@/components/site/simple-page";
import { company } from "@/lib/company";
import { canSeeMarketplace } from "@/server/launch";
import { PRIVACY_VERSION } from "@/server/preregistration";

export const metadata: Metadata = { title: "Privacy policy" };

export default async function PrivacyPage() {
  const c = company();
  const market = await canSeeMarketplace();
  return (
    <LegalPage title="Privacy policy" updated={`Version ${PRIVACY_VERSION}`}>
      <p>This page explains which personal details woolup uses, why, and what you can do about it. {c.name}, {c.address}, is responsible for them (the “controller”). Write to {c.email} with any question.</p>

      <h2>When you register as a maker before launch</h2>
      <p>We store your first name, email address, country, what you knit and, if you give them, a link and an introduction. We also store when you agreed to this policy and whether you want our news.</p>
      <ul>
        <li><strong>Why:</strong> to confirm your address, understand which makers are joining and invite you to open a shop. The legal basis is taking steps at your request before a contract (GDPR article 6(1)(b)).</li>
        <li><strong>News for makers:</strong> only if you tick the separate box. The legal basis is your consent (article 6(1)(a)), and you can withdraw it at any time.</li>
        <li><strong>How long:</strong> unconfirmed registrations are deleted after 7 days. Confirmed registrations stay until you open a shop or remove them, and at most 24 months.</li>
      </ul>

      <h2>When you ask for our newsletter</h2>
      <p>We store your email address and when you confirmed it, on the basis of your consent. Every letter has a link to stop. We then delete your address from the list. Addresses that are never confirmed are deleted after 7 days.</p>

      {market && (
        <>
          <h2>When you buy</h2>
          <p>We store your account details, delivery address, orders, messages, reviews and reported problems. The maker you buy from receives your name, delivery address and order, because they need them to send it. The legal basis is the contract with you. We keep order and payment records for as long as tax and accounting law requires.</p>
          <h2>When you sell</h2>
          <p>We store your shop, your products and your sales. We also ask for legal and tax details: your legal name, address, tax number and, for private individuals, your date of birth. EU law obliges marketplaces to collect these (Directive (EU) 2021/514, “DAC7”) and to report sellers above certain thresholds to the tax authorities. Tax numbers and birth dates are stored encrypted.</p>
          <p>If you register as a trader, your business name, address and contact details are shown to buyers, as EU consumer law requires.</p>
        </>
      )}

      <h2>Who else handles your details</h2>
      <p>We use service providers who work on our instructions: hosting and database, image storage, and Resend for sending email.{market && " Stripe processes payments, checks the identity of sellers and pays them out; for those checks Stripe is responsible in its own right."} Where a provider handles data outside the European Economic Area, this happens under an adequacy decision or the EU standard contractual clauses.</p>
      <p>We don’t sell your details and we don’t use them for advertising by others.</p>

      <h2>Security logs</h2>
      <p>To stop abuse we count form submissions and login attempts per visitor. For this we use a scrambled form of the IP address that can’t be read back, and we delete it within a day.</p>

      <h2>Your rights</h2>
      <p>You can ask to see, correct, delete or receive a copy of your details, to limit or object to their use, and to withdraw consent. You can do most of it yourself:</p>
      <ul>
        <li>Registered before launch: use the “Manage my registration” link in any email from us.</li>
        {market && <li>With an account: download or delete your data under <Link href="/account/privacy">Privacy in your account</Link>.</li>}
        <li>Anything else: write to {c.email}. We answer within one month.</li>
      </ul>
      <p>You can also complain to the data protection authority in your country. The <a href="https://www.edpb.europa.eu/about-edpb/about-edpb/members_en" rel="noreferrer">European Data Protection Board lists them all</a>.</p>

      <h2>Cookies</h2>
      <p>See our <Link href="/cookies">page about cookies</Link>.</p>
    </LegalPage>
  );
}
