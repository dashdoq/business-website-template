import Image from "next/image";
import { Link } from "@/components/link";
import { ActionButton } from "@/components/ui/action-button";
import { ButtonLink } from "@/components/ui/button";
import { Container, EmptyState } from "@/components/ui/layout";
import { getT } from "@/i18n/server";
import { countryName } from "@/lib/countries";
import { mediaUrl } from "@/lib/media";
import { getCurrentUser } from "@/server/auth";
import { MAX_PER_LINE, getCart, groupBySeller, lineProblem } from "@/server/cart";
import { updateCartLine } from "../actions";
import { QuantitySelect } from "./quantity";

export const metadata = { title: "Your cart", robots: { index: false } };

export default async function CartPage() {
  const { t, tn, money, locale } = await getT();
  const [cart, user] = await Promise.all([getCart(), getCurrentUser()]);
  const lines = cart?.items ?? [];
  if (!lines.length) {
    return (
      <Container className="pt-9 pb-24 md:pt-13">
        <h1 className="mb-9 text-title">{t("Your cart")}</h1>
        <EmptyState title={t("Nothing here yet")} action={<ButtonLink href="/shop">{t("Look around")}</ButtonLink>}>{t("Pieces you add wait here. They aren't reserved until you order, and many exist only once.")}</EmptyState>
      </Container>
    );
  }
  const country = user?.country ?? "";
  const groups = groupBySeller(lines, country);
  const items = groups.reduce((sum, g) => sum + g.itemsCents, 0);
  const delivery = groups.every((g) => g.shipping) ? groups.reduce((sum, g) => sum + g.shipping!.cents, 0) : null;
  const blocked = lines.some((l) => lineProblem(l));

  return (
    <Container className="pt-9 pb-24 md:pt-13">
      <h1 className="text-title">{t("Your cart")}</h1>
      <div className="mt-9 grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1.7fr)_minmax(17rem,1fr)]">
        <div className="space-y-11">
          {groups.map((g) => (
            <section key={g.seller.id} aria-label={g.seller.shopName}>
              <h2 className="border-b border-charcoal/60 pb-3 font-sans text-base">
                {t("From")} <Link href={`/maker/${g.seller.slug}`} className="link font-semibold">{g.seller.shopName}</Link>, {countryName(g.seller.country, locale)}
              </h2>
              <ul>
                {g.lines.map((l) => {
                  const p = l.variant.product;
                  const problem = lineProblem(l);
                  return (
                    <li key={l.id} className="grid grid-cols-[5.5rem_1fr] gap-5 border-b border-line py-5 sm:grid-cols-[7rem_1fr]">
                      <Link href={`/product/${p.slug}`} tabIndex={-1} aria-hidden className="relative aspect-4/5 overflow-hidden rounded-xs bg-cream">
                        {p.images[0] && <Image src={mediaUrl(p.images[0].key)} alt="" fill sizes="7rem" className="object-cover" />}
                      </Link>
                      <div className="flex flex-col">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <h3 className="font-sans text-base font-semibold"><Link href={`/product/${p.slug}`} className="hover:underline">{p.title}</Link></h3>
                            <p className="text-muted">{t(l.variant.size)}</p>
                          </div>
                          <p className="font-semibold">{money(p.priceCents * l.quantity)}</p>
                        </div>
                        {problem && <p className="mt-2 font-medium text-danger">{t(problem.text, problem.vars)}</p>}
                        <div className="mt-auto flex items-center gap-5 pt-3">
                          {!p.isUnique && l.variant.quantity > 1 && <QuantitySelect itemId={l.id} quantity={l.quantity} max={Math.min(l.variant.quantity, MAX_PER_LINE)} label={t("Quantity of {title}", { title: p.title })} />}
                          <ActionButton action={updateCartLine} fields={{ itemId: l.id, quantity: 0 }} variant="quiet" size="sm" aria-label={t("Remove {title}", { title: p.title })}>{t("Remove")}</ActionButton>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
              {country && (
                <p className="mt-3 text-muted">
                  {g.shipping
                    ? t("Delivery to {country}: {price}, about {min} to {max} working days", { country: countryName(country, locale), price: money(g.shipping.cents), min: g.shipping.minDays, max: g.shipping.maxDays })
                    : t("This maker doesn't send to {country}.", { country: countryName(country, locale) })}
                </p>
              )}
            </section>
          ))}
        </div>
        <aside aria-label={t("Summary")} className="self-start rounded-sm bg-cream p-7 lg:sticky lg:top-36">
          <dl className="space-y-2.5">
            <div className="flex justify-between"><dt>{tn(lines.reduce((s, l) => s + l.quantity, 0), { one: "{count} piece", other: "{count} pieces" })}</dt><dd>{money(items)}</dd></div>
            <div className="flex justify-between gap-6"><dt>{t("Delivery")}</dt><dd className="text-right">{country && delivery !== null ? money(delivery) : t("Calculated at checkout")}</dd></div>
            <div className="flex justify-between border-t border-charcoal/25 pt-3 text-xl font-semibold"><dt>{t("Total")}</dt><dd>{money(items + (country ? (delivery ?? 0) : 0))}</dd></div>
          </dl>
          {blocked ? (
            <p className="mt-6 font-medium text-danger">{t("Remove or change the marked pieces to continue.")}</p>
          ) : (
            <ButtonLink href="/checkout" size="lg" className="mt-6 w-full">{t("Go to checkout")}</ButtonLink>
          )}
          {groups.length > 1 && <p className="mt-4 text-[0.9375rem] text-muted">{t("You pay once. Each maker sends their own parcel.")}</p>}
        </aside>
      </div>
    </Container>
  );
}
