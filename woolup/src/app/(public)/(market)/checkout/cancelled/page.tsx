import { SimplePage } from "@/components/site/simple-page";
import { ButtonLink } from "@/components/ui/button";
import { getT } from "@/i18n/server";
import { requireUser } from "@/server/auth";
import { abandonOrder } from "@/server/checkout";
import { db } from "@/server/db";

export const metadata = { title: "Payment cancelled", robots: { index: false } };

export default async function CancelledPage({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const user = await requireUser();
  const { t } = await getT();
  // Gives the pieces back right away instead of holding them for the rest of the half hour.
  const order = await db.order.findFirst({ where: { number: (await searchParams).order ?? "", buyerId: user.id, status: "PENDING_PAYMENT" } });
  if (order) await abandonOrder(order).catch((error) => console.error("[checkout] release failed", error));
  return (
    <SimplePage title={t("You didn't pay, and nothing was charged")} intro={<p>{t("Your cart is as you left it. The pieces are no longer reserved.")}</p>}>
      <ButtonLink href="/cart">{t("Back to your cart")}</ButtonLink>
    </SimplePage>
  );
}
