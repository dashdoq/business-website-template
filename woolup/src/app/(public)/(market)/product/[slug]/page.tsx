import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { RememberProduct } from "@/components/home/recently-viewed";
import { FavoriteButton } from "@/components/shop/favorite-button";
import { ProductGrid } from "@/components/shop/product-card";
import { ProductView } from "@/components/shop/product-view";
import { ReviewList } from "@/components/shop/reviews";
import { SaveToList } from "@/components/shop/save-to-list";
import { Link } from "@/components/link";
import { Container, Notice } from "@/components/ui/layout";
import { getT } from "@/i18n/server";
import { FIBRES, labelOf, readMaterials } from "@/lib/catalog";
import { env } from "@/lib/env";
import { mediaUrl } from "@/lib/media";
import { getCurrentUser } from "@/server/auth";
import { countView, favoriteIds, findProductBySlug, listProducts, type ProductDetails } from "@/server/catalog";
import { db } from "@/server/db";

type Props = { params: Promise<{ slug: string }> };

const isPublic = (p: ProductDetails) => p.status === "PUBLISHED" && p.seller.status === "ACTIVE" && !p.seller.user.suspendedAt && !p.seller.user.deletedAt;

/** Makers can open their own unpublished pieces, administrators can open everything. */
async function load(slug: string) {
  const product = await findProductBySlug(slug);
  if (!product) notFound();
  if (isPublic(product)) return { product, hidden: false };
  const user = await getCurrentUser();
  if (user?.role !== "ADMIN" && user?.seller?.id !== product.sellerId) notFound();
  return { product, hidden: true };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { product: p, hidden } = await load((await params).slug);
  const { t } = await getT();
  const description = p.description.replace(/\s+/g, " ").slice(0, 155);
  return {
    title: t("{title} by {shop}", { title: p.title, shop: p.seller.shopName }),
    description,
    alternates: { canonical: `/product/${p.slug}` },
    robots: hidden ? { index: false } : undefined,
    openGraph: { title: p.title, description, images: p.images.slice(0, 1).map((i) => ({ url: mediaUrl(i.key), width: i.width, height: i.height, alt: i.alt || p.title })) },
  };
}

export default async function ProductPage({ params }: Props) {
  const { product, hidden } = await load((await params).slug);
  const { t } = await getT();
  const user = await getCurrentUser();
  const [reviews, more, related, lists, saved] = await Promise.all([
    db.review.findMany({ where: { sellerId: product.sellerId, hiddenAt: null }, orderBy: [{ createdAt: "desc" }], take: 30, include: { product: { select: { title: true, slug: true } } } }),
    listProducts({ sellerId: product.sellerId, id: { not: product.id }, inStock: true }, [{ publishedAt: "desc" }], 4),
    listProducts({ categoryId: product.categoryId, sellerId: { not: product.sellerId }, inStock: true }, [{ favoriteCount: "desc" }, { publishedAt: "desc" }], 4),
    user ? db.wishlist.findMany({ where: { userId: user.id }, select: { id: true, name: true }, orderBy: { createdAt: "desc" } }) : [],
    favoriteIds(user?.id),
  ]);
  // Reviews of this very piece come first; the rest say something about the same hands.
  const sorted = [...reviews.filter((r) => r.productId === product.id), ...reviews.filter((r) => r.productId !== product.id)].slice(0, 6);

  const agent = (await headers()).get("user-agent") ?? "";
  if (!hidden && user?.seller?.id !== product.sellerId && user?.role !== "ADMIN" && !/bot|crawl|spider|preview/i.test(agent)) {
    after(() => countView(product.id).catch((error) => console.error("[views]", error)));
  }

  return (
    <>
      {hidden && <Container className="pt-6"><Notice tone="attention" title={t("Only you can see this page")}>{t("The piece isn't for sale at the moment.")}</Notice></Container>}
      {!hidden && <JsonLd product={product} />}
      {!hidden && product.images[0] && <RememberProduct slug={product.slug} title={product.title} image={mediaUrl(product.images[0].key)} priceCents={product.priceCents} />}
      <ProductView
        product={product}
        country={user?.country}
        favorite={<FavoriteButton productId={product.id} saved={saved.has(product.id)} title={product.title} withLabel />}
        lists={user && <SaveToList productId={product.id} lists={lists} />}
      >
        <Container className="space-y-20 pt-20 md:space-y-28 md:pt-28">
          <section id="reviews" aria-labelledby="reviews-title">
            <h2 id="reviews-title" className="text-title">{t("What buyers say")}</h2>
            {sorted.length ? (
              <>
                <ReviewList reviews={sorted} shopName={product.seller.shopName} />
                {reviews.length > sorted.length && <Link href={`/maker/${product.seller.slug}#reviews`} className="link font-semibold">{t("All reviews of {name}", { name: product.seller.shopName })}</Link>}
              </>
            ) : (
              <p className="mt-4 text-muted">{t("No reviews yet. Only people who bought from this maker can write one.")}</p>
            )}
          </section>
          {more.length > 0 && (
            <section aria-labelledby="more-title">
              <h2 id="more-title" className="mb-8 text-title">{t("More from {name}", { name: product.seller.shopName })}</h2>
              <ProductGrid products={more} />
            </section>
          )}
          {related.length > 0 && (
            <section aria-labelledby="related-title">
              <h2 id="related-title" className="mb-8 text-title">{t("Similar pieces by other makers")}</h2>
              <ProductGrid products={related} />
            </section>
          )}
        </Container>
      </ProductView>
    </>
  );
}

function JsonLd({ product: p }: { product: ProductDetails }) {
  const base = env().APP_URL;
  const absolute = (url: string) => (url.startsWith("/") ? base + url : url);
  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.title,
    description: p.description,
    image: p.images.map((i) => absolute(mediaUrl(i.key))),
    sku: p.id,
    material: readMaterials(p.materials).map((m) => labelOf(FIBRES, m.fibre)).join(", "),
    brand: { "@type": "Brand", name: p.seller.shopName },
    offers: {
      "@type": "Offer",
      url: `${base}/product/${p.slug}`,
      priceCurrency: "EUR",
      price: (p.priceCents / 100).toFixed(2),
      itemCondition: "https://schema.org/NewCondition",
      availability: `https://schema.org/${p.inStock ? (p.madeToOrder ? "MadeToOrder" : "InStock") : "SoldOut"}`,
      seller: { "@type": p.seller.sellerType === "TRADER" ? "Organization" : "Person", name: p.seller.shopName },
      shippingDetails: (p.shippingProfile?.rates ?? []).map((r) => ({
        "@type": "OfferShippingDetails",
        shippingRate: { "@type": "MonetaryAmount", value: (r.firstItemCents / 100).toFixed(2), currency: "EUR" },
        shippingDestination: { "@type": "DefinedRegion", addressCountry: r.country },
      })),
    },
  };
  // Makers write this text: "<" is escaped so it can never close the script element.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
