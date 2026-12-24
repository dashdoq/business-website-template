import type { Metadata } from "next";
import { Link } from "@/components/link";
import { LegalPage } from "@/components/site/simple-page";
import { company } from "@/lib/company";
import { canSeeMarketplace } from "@/server/launch";

export const metadata: Metadata = { title: "Terms of use" };

export default async function TermsPage() {
  const c = company();
  if (!(await canSeeMarketplace())) {
    return (
      <LegalPage title="Terms of use" updated="Last updated December 2026">
        <p>These terms cover this website while we prepare for launch. It is run by {c.name}, {c.address}.</p>
        <h2>Registering as a maker</h2>
        <ul>
          <li>You can register if you are 18 or older and live in an EU member state.</li>
          <li>Registering is free. It creates no obligation to sell, and it is not yet a contract to use the marketplace.</li>
          <li>Use your own email address and give correct details.</li>
          <li>When your shop can open, we’ll show you the maker terms, including our commission. You decide then whether to accept them.</li>
          <li>Makers who confirm their registration before launch and open a shop receive the Founding Maker badge.</li>
        </ul>
        <h2>Our part</h2>
        <p>We don’t promise a launch date, and we may change our plans. If we stop, we’ll tell you and delete your registration.</p>
        <h2>Content</h2>
        <p>The texts, designs and images on this site belong to woolup. The knitted pieces shown are illustrations.</p>
        <h2>Law</h2>
        <p>Mandatory consumer protection in the country where you live always applies to you.</p>
      </LegalPage>
    );
  }
  return (
    <LegalPage title="Terms of use" updated="Last updated December 2026">
      <p>woolup is an online marketplace run by {c.name}, {c.address}. These terms apply when you use it to look around or buy. Makers also accept the <Link href="/seller-terms">maker terms</Link>.</p>
      <h2>Who you buy from</h2>
      <p>Your purchase contract is with the maker, not with woolup. We provide the marketplace, collect the payment on the maker’s behalf and help when something goes wrong.</p>
      <p>Every listing says whether the maker is a <strong>private seller</strong> or a <strong>professional trader</strong>, based on what they declared to us. This matters:</p>
      <ul>
        <li>Buying from a trader, you have your full EU consumer rights, including 14 days to change your mind (except for pieces made to your personal specifications) and the two-year legal guarantee.</li>
        <li>Buying from a private seller, EU consumer law does not apply to the sale. The piece must still match its description, and you can still report a problem to us.</li>
      </ul>
      <h2>Ordering and paying</h2>
      <p>The price shown includes any tax the maker owes. Delivery is shown separately before you pay. The contract is concluded when you pay and we confirm your order by email.</p>
      <h2>If something is wrong</h2>
      <p>Write to the maker first. If that doesn’t solve it, open a problem report from your order. We look at what both of you say and can refund you in full or in part. This is in addition to your legal rights, not instead of them.</p>
      <h2>Order of search results</h2>
      <p>Results are sorted by newest first unless you choose otherwise. “Most loved” sorts by how many people saved a piece. Makers can’t pay for a better position. Pieces marked as featured on the homepage are chosen by our team.</p>
      <h2>Reviews</h2>
      <p>Only people who bought a piece and received it can review it. We don’t change reviews. We remove one only if it breaks the law or these terms.</p>
      <h2>Reporting content</h2>
      <p>You can report any listing, shop or review with the “Report” link. We tell you what we decided. If you disagree with a decision, reply to our message within six months and a person will look at it again.</p>
      <h2>Fair use</h2>
      <p>Don’t misuse the site, arrange payment outside it to avoid fees, harass others or upload anything illegal. We can suspend accounts that do and we’ll say why.</p>
      <h2>Law and disputes</h2>
      <p>Mandatory consumer protection in the country where you live always applies to you. You can also turn to a <a href="https://consumer-redress.ec.europa.eu/dispute-resolution-bodies_en" rel="noreferrer">certified dispute resolution body</a> in your country.</p>
    </LegalPage>
  );
}
