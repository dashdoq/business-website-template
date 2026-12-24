import type { Metadata } from "next";
import { Link } from "@/components/link";
import { LegalPage } from "@/components/site/simple-page";
import { requireMarketplace } from "@/server/launch";

export const metadata: Metadata = { title: "Returns and withdrawal" };

export default async function WithdrawalPage() {
  await requireMarketplace();
  return (
    <LegalPage title="Returns and withdrawal" updated="Last updated December 2026">
      <h2>When you bought from a trader</h2>
      <p>You have 14 days from the day your order arrives to change your mind, without giving a reason. Open the order in <Link href="/account/orders">My orders</Link> and choose “Withdraw from contract”. We pass your notice on straight away and email you a confirmation with the date and time. You can also use any other clear statement.</p>
      <p>Send the piece back within 14 days of telling us. You get your money back, including standard delivery, within 14 days after your notice; the maker may wait until the piece or proof of sending has arrived. You pay for the return unless the maker offers to.</p>
      <p>There is no right of withdrawal for pieces made to your own specifications, such as your measurements or a name knitted in.</p>
      <h2>When you bought from a private seller</h2>
      <p>The legal right to change your mind does not apply. Ask the maker; many are happy to help. If the piece did not arrive, is damaged or is not as described, report a problem and we’ll look into it.</p>
      <h2>Model withdrawal form</h2>
      <p>You may copy this text, but you don’t have to:</p>
      <blockquote className="border-l-4 border-beige pl-5">
        <p>To [name, address and email of the trader]: I hereby give notice that I withdraw from my contract of sale of the following goods: [piece and order number]. Ordered on [date], received on [date]. Name and address of the consumer. Date. Signature (only on paper).</p>
      </blockquote>
    </LegalPage>
  );
}
