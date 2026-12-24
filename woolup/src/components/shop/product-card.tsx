import Image from "next/image";
import { MakerBadge } from "@/components/brand/badge";
import { Link } from "@/components/link";
import { getT } from "@/i18n/server";
import { sortBadges } from "@/lib/badges";
import { cn } from "@/lib/cn";
import { countryName } from "@/lib/countries";
import { getCurrentUser } from "@/server/auth";
import { favoriteIds, type ProductCardData } from "@/server/catalog";
import { mediaUrl } from "@/server/storage";
import { FavoriteButton } from "./favorite-button";

export async function ProductCard({ product, sizes, priority, heading: Heading = "h3" }: { product: ProductCardData; sizes?: string; priority?: boolean; heading?: "h2" | "h3" }) {
  const { t, money, locale } = await getT();
  const user = await getCurrentUser();
  const saved = (await favoriteIds(user?.id)).has(product.id);
  const [main, detail] = product.images;
  const badge = sortBadges(product.seller.badges.map((b) => b.type))[0];
  const tag = !product.inStock ? t("Sold") : product.isUnique ? t("One of a kind") : product.madeToOrder ? t("Made to order") : null;

  return (
    <article className="group relative flex flex-col">
      <div className="relative aspect-4/5 overflow-hidden rounded-xs bg-cream">
        {main && <Image src={mediaUrl(main.key)} alt={main.alt || product.title} fill preload={priority} sizes={sizes ?? "(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"} className={cn("object-cover", !product.inStock && "opacity-60")} />}
        {detail && <Image src={mediaUrl(detail.key)} alt="" fill sizes={sizes ?? "(min-width: 1024px) 25vw, 50vw"} className="hidden object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100 md:block" />}
        {tag && <span className="absolute bottom-3 left-0 rounded-r-xs bg-ivory px-2.5 py-1 text-sm font-semibold">{tag}</span>}
      </div>
      <div className="mt-3 items-start justify-between gap-3 sm:flex">
        <Heading className="font-sans text-base leading-snug font-semibold">
          <Link href={`/product/${product.slug}`} className="after:absolute after:inset-0 after:z-10 group-hover:underline group-hover:underline-offset-4">
            {product.title}
          </Link>
        </Heading>
        <p className="mt-0.5 shrink-0 font-semibold sm:mt-0">{money(product.priceCents)}</p>
      </div>
      <div className="mt-1 flex items-center gap-2 text-[0.9375rem] leading-snug text-muted">
        {badge && <MakerBadge type={badge} compact className="z-20 shrink-0" />}
        <span className="min-w-0 sm:truncate">{t("{shop}, {country}", { shop: product.seller.shopName, country: countryName(product.seller.country, locale) })}</span>
      </div>
      <FavoriteButton productId={product.id} saved={saved} title={product.title} className="absolute top-2.5 right-2.5 z-20" />
    </article>
  );
}

export function ProductGrid({ products, className, priorityCount = 0, heading }: { products: ProductCardData[]; className?: string; priorityCount?: number; heading?: "h2" | "h3" }) {
  return (
    <ul className={cn("grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4", className)}>
      {products.map((p, i) => (
        <li key={p.id}>
          <ProductCard product={p} priority={i < priorityCount} heading={heading} />
        </li>
      ))}
    </ul>
  );
}
