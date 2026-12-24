import { ProductGrid } from "@/components/shop/product-card";
import { MakerCard } from "@/components/shop/maker-card";
import { deleteList, removeFromList, shareList } from "../../(market)/actions";
import { Link } from "@/components/link";
import { ActionButton, ConfirmButton } from "@/components/ui/action-button";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState, PageHeader, Panel } from "@/components/ui/layout";
import { getT } from "@/i18n/server";
import { env } from "@/lib/env";
import { requireUser } from "@/server/auth";
import { VISIBLE, cardSelect, sellerCardSelect } from "@/server/catalog";
import { db } from "@/server/db";

export const metadata = { title: "Favourites and lists" };

export default async function FavoritesPage() {
  const user = await requireUser();
  const { t, tn, money } = await getT();
  const [favorites, lists, follows] = await Promise.all([
    db.favorite.findMany({ where: { userId: user.id, product: VISIBLE }, orderBy: { createdAt: "desc" }, take: 100, include: { product: { select: cardSelect } } }),
    db.wishlist.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, include: { items: { where: { product: VISIBLE }, orderBy: { createdAt: "desc" }, include: { product: { select: { id: true, slug: true, title: true, priceCents: true, inStock: true } } } } } }),
    db.follow.findMany({ where: { userId: user.id, seller: { status: "ACTIVE" } }, orderBy: { createdAt: "desc" }, include: { seller: { select: sellerCardSelect } } }),
  ]);
  return (
    <>
      <PageHeader title={t("Favourites and lists")} />
      {favorites.length ? (
        <ProductGrid heading="h2" products={favorites.map((f) => f.product)} className="lg:grid-cols-3" />
      ) : (
        <EmptyState title={t("Nothing saved yet")} action={<ButtonLink href="/shop">{t("Look around")}</ButtonLink>}>{t("Tap the heart on a piece you love and it waits for you here.")}</EmptyState>
      )}
      <Panel title={t("Wish lists")} description={t("Make a list from any product page, for yourself or to share with others.")} className="mt-16">
        {lists.length ? (
          <ul className="space-y-10">
            {lists.map((l) => (
              <li key={l.id}>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <h3 className="font-sans text-lg font-semibold">{l.name} <span className="font-normal text-muted">({tn(l.items.length, { one: "{count} piece", other: "{count} pieces" })})</span></h3>
                  <div className="flex flex-wrap items-center gap-5">
                    <ActionButton action={shareList} fields={{ wishlistId: l.id, share: !l.shareToken }} variant="quiet" size="sm">{l.shareToken ? t("Stop sharing") : t("Share this list")}</ActionButton>
                    <ConfirmButton action={deleteList} fields={{ wishlistId: l.id }} variant="quiet" label={t("Delete")} title={t("Delete “{name}”?", { name: l.name })} confirmLabel={t("Delete list")} />
                  </div>
                </div>
                {l.shareToken && (
                  <p className="mt-2 rounded-sm bg-cream px-4 py-3">{t("Anyone with this link can see the list:")} <Link href={`/list/${l.shareToken}`} className="link break-all">{`${env().APP_URL}/list/${l.shareToken}`}</Link></p>
                )}
                <ul className="mt-3 divide-y divide-line border-y border-line">
                  {l.items.map((i) => (
                    <li key={i.productId} className="flex flex-wrap items-center justify-between gap-x-5 py-2">
                      <Link href={`/product/${i.product.slug}`} className="link">{i.product.title}</Link>
                      <span className="flex items-center gap-5">
                        {i.product.inStock ? money(i.product.priceCents) : t("Sold")}
                        <ActionButton action={removeFromList} fields={{ wishlistId: l.id, productId: i.productId }} variant="quiet" size="sm" aria-label={t("Remove {title}", { title: i.product.title })}>{t("Remove")}</ActionButton>
                      </span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted">{t("You don't have a list yet.")}</p>
        )}
      </Panel>
      {follows.length > 0 && (
        <Panel title={t("Makers you follow")}>
          <ul className="grid gap-x-8 gap-y-12 sm:grid-cols-2 xl:grid-cols-3">{follows.map((f) => <li key={f.sellerId}><MakerCard seller={f.seller} /></li>)}</ul>
        </Panel>
      )}
    </>
  );
}
