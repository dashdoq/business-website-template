import type { Metadata } from "next";
import { Link } from "@/components/link";
import { LegalPage } from "@/components/site/simple-page";
import { getSettings } from "@/server/settings";

export const metadata: Metadata = { title: "Maker terms" };

export default async function SellerTermsPage() {
  const { commerce } = await getSettings();
  return (
    <LegalPage title="Maker terms" updated="Last updated December 2026">
      <p>These terms apply when you sell on woolup, together with the <Link href="/terms">terms of use</Link>.</p>
      <h2>What you can sell</h2>
      <p>Knitted pieces you made yourself, by hand. No factory goods, no resale, and no pieces made by others. You need the right to sell what you make, including permission from the pattern designer where that is required.</p>
      <h2>Private seller or trader</h2>
      <p>You must tell us truthfully whether you sell privately or as a trader. You are likely a trader if you sell regularly to make a profit, whatever you call it. If your situation changes, update it straight away. Traders must also give the business details the law requires, and buyers can see them.</p>
      <h2>Commission</h2>
      <p>Listing is free. We keep <strong>{commerce.commissionBps / 100}%</strong> of each sale, calculated on the price including delivery. The percentage at the time of the sale applies. We announce changes at least 30 days ahead.</p>
      <h2>Getting paid</h2>
      <p>Our payment provider, Stripe, checks your identity and pays you out. Money for an order becomes available when the buyer confirms it arrived, or automatically {commerce.autoCompleteDays} days after you sent it if no problem was reported.</p>
      <p>If a buyer gets money back after you were paid, we take back your share of that amount. The same applies when the buyer’s bank reverses the payment. We pass your proof on to the bank first, and your payout waits until it has decided.</p>
      <h2>Your listings</h2>
      <ul>
        <li>Describe the piece honestly and show your own photos of it.</li>
        <li>State the fibre composition with percentages. EU textile labelling rules require this.</li>
        <li>Only sell safe products. Children’s clothing has extra rules, for instance about cords and small parts.</li>
        <li>Send within the production time you stated, or tell the buyer.</li>
      </ul>
      <h2>Tax</h2>
      <p>You are responsible for your own taxes, including VAT where it applies. EU rules oblige us to collect your tax details and to report sellers with 30 or more sales, or more than €2,000 in a year, to the tax authorities. We send you a copy of what we report.</p>
      <h2>Order of search results</h2>
      <p>Results are sorted by newest first unless the visitor chooses otherwise. You can’t pay for a better position.</p>
      <h2>Restrictions and closing your shop</h2>
      <p>We can hide a listing or suspend a shop that breaks these terms. We always give the reason, and you can object by replying to our message. You can close your shop at any time; open orders must be finished first.</p>
    </LegalPage>
  );
}
