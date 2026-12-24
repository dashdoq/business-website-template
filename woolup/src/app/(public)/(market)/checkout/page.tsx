import { redirect } from "next/navigation";
import { Container, Notice } from "@/components/ui/layout";
import { ButtonLink } from "@/components/ui/button";
import { getT } from "@/i18n/server";
import { EU_COUNTRIES, countryOptions } from "@/lib/countries";
import { requireUser } from "@/server/auth";
import { getCart, groupBySeller, lineProblem } from "@/server/cart";
import { db } from "@/server/db";
import { paymentProvider } from "@/server/payments";
import { CheckoutForm, type Quote } from "./checkout-form";

export const metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage() {
  const user = await requireUser();
  const { t, path, locale } = await getT();
  const cart = await getCart();
  if (!cart?.items.length || cart.items.some((l) => lineProblem(l))) redirect(path("/cart"));

  // The prices for all 27 countries are known up front, so changing the country is instant.
  const quotes = Object.fromEntries(
    EU_COUNTRIES.map((country) => [country, groupBySeller(cart.items, country).map((g): Quote => (g.shipping ? { cents: g.shipping.cents, minDays: g.shipping.minDays, maxDays: g.shipping.maxDays } : null))]),
  );
  const groups = groupBySeller(cart.items, "").map((g) => ({
    shop: g.seller.shopName,
    trader: g.seller.sellerType === "TRADER",
    itemsCents: g.itemsCents,
    lines: g.lines.map((l) => ({ id: l.id, title: l.variant.product.title, size: l.variant.size, quantity: l.quantity, cents: l.quantity * l.variant.product.priceCents })),
  }));
  const last = await db.order.findFirst({ where: { buyerId: user.id }, orderBy: { createdAt: "desc" }, select: { shipName: true, shipLine1: true, shipLine2: true, shipPostalCode: true, shipCity: true, shipCountry: true } });

  return (
    <Container className="pt-9 pb-24 md:pt-13">
      <h1 className="text-title">{t("Checkout")}</h1>
      {!user.emailVerifiedAt && (
        <Notice tone="attention" className="mt-7 max-w-2xl" title={t("Confirm your email address first")}>
          <p>{t("We send order updates to {email}. Click the link we sent there, then come back.", { email: user.email })}</p>
          <ButtonLink href="/account" variant="quiet" size="sm">{t("Send the link again")}</ButtonLink>
        </Notice>
      )}
      <CheckoutForm
        groups={groups}
        quotes={quotes}
        countries={countryOptions(locale)}
        simulated={paymentProvider() === "SIMULATED"}
        address={{ name: last?.shipName ?? user.name, line1: last?.shipLine1 ?? "", line2: last?.shipLine2 ?? "", postalCode: last?.shipPostalCode ?? "", city: last?.shipCity ?? "", country: last?.shipCountry ?? user.country ?? "" }}
      />
    </Container>
  );
}
