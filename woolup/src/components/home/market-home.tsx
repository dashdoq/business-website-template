import { Search } from "lucide-react";
import Image from "next/image";
import { Link } from "@/components/link";
import { MakerCard } from "@/components/shop/maker-card";
import { ProductGrid } from "@/components/shop/product-card";
import { ButtonLink, buttonClass } from "@/components/ui/button";
import { Container, EmptyState } from "@/components/ui/layout";
import { getT } from "@/i18n/server";
import { cn } from "@/lib/cn";
import { countryName } from "@/lib/countries";
import { mediaUrl } from "@/lib/media";
import { getCurrentUser } from "@/server/auth";
import { VISIBLE, activeCategories, cardSelect, listProducts, sellerCardSelect } from "@/server/catalog";
import { db } from "@/server/db";
import { getSettings } from "@/server/settings";
import { RecentlyViewed } from "./recently-viewed";

export async function MarketHome() {
  const { t, locale } = await getT();
  const [{ home }, categories, recent, featured, popular, makers, collections, spotlight] = await Promise.all([
    getSettings(),
    activeCategories(),
    listProducts({ inStock: true }, [{ publishedAt: "desc" }], 8),
    listProducts({ featuredAt: { not: null }, inStock: true }, [{ featuredAt: "desc" }], 4),
    listProducts({ inStock: true }, [{ favoriteCount: "desc" }, { soldCount: "desc" }, { viewCount: "desc" }], 8),
    db.sellerProfile.findMany({ where: { status: "ACTIVE", featuredAt: { not: null }, products: { some: { status: "PUBLISHED" } } }, select: sellerCardSelect, orderBy: { featuredAt: "desc" }, take: 3 }),
    db.collection.findMany({ where: { active: true }, orderBy: { position: "asc" }, take: 2, include: { products: { where: { product: VISIBLE }, orderBy: { position: "asc" }, take: 4, include: { product: { select: cardSelect } } } } }),
    db.sellerProfile.findFirst({ where: { status: "ACTIVE", story: { not: null }, products: { some: { status: "PUBLISHED" } } }, orderBy: [{ featuredAt: { sort: "desc", nulls: "last" } }, { createdAt: "asc" }], select: sellerCardSelect }),
  ]);
  const user = await getCurrentUser();
  const followed = user ? await listProducts({ inStock: true, seller: { followers: { some: { userId: user.id } } } }, [{ publishedAt: "desc" }], 4) : [];
  const categoryImages = await db.product.findMany({
    where: { ...VISIBLE, categoryId: { in: categories.map((c) => c.id) } },
    distinct: ["categoryId"],
    orderBy: [{ categoryId: "asc" }, { favoriteCount: "desc" }],
    select: { categoryId: true, images: { orderBy: { position: "asc" }, take: 1, select: { key: true } } },
  });

  return (
    <>
      <section className="relative">
        <div className="relative h-[44svh] min-h-72 overflow-hidden md:h-[min(74svh,48rem)]">
          <Image src={home.heroImage} alt="" fill preload sizes="100vw" quality={85} className="object-cover object-[60%_45%]" />
        </div>
        <Container className="relative -mt-24 md:absolute md:inset-0 md:mt-0 md:flex md:items-center">
          <div className="sewn-label max-w-xl rounded-sm bg-ivory px-7 py-10 sm:px-11 md:py-13">
            <h1 className="text-title">{t(home.heroTitle)}</h1>
            <p className="mt-4 text-lg text-muted">{t(home.heroText)}</p>
            <form action="/shop" role="search" aria-label={t("Search")} className="mt-7 flex gap-2">
              <input name="q" type="search" maxLength={100} aria-label={t("Search handmade knitwear")} placeholder={t("A blue sweater, tiny mittens…")} className="field" />
              <button type="submit" className={buttonClass({}, "after:hidden")}>
                <Search className="size-5" aria-hidden />
                <span className="sr-only sm:not-sr-only">{t("Search")}</span>
              </button>
            </form>
          </div>
        </Container>
      </section>

      <Container className="space-y-24 pt-16 md:space-y-32 md:pt-24">
        <section aria-labelledby="categories-title">
          <h2 id="categories-title" className="text-title">{t("What are you looking for?")}</h2>
          <ul className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {categories.map((c) => {
              const image = c.imageUrl ?? categoryImages.find((i) => i.categoryId === c.id)?.images[0]?.key ?? "/images/texture-stockinette.webp";
              return (
                <li key={c.id}>
                  <Link href={`/shop?category=${c.slug}`} className="group block">
                    <span className="relative block aspect-square overflow-hidden rounded-xs bg-cream">
                      {image && <Image src={mediaUrl(image)} alt="" fill sizes="(min-width: 1024px) 18vw, 45vw" className="object-cover" />}
                    </span>
                    <span className="mt-2 block font-serif text-xl underline-offset-4 group-hover:underline">{t(c.name)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="new-title">
          <Heading id="new-title" title={t("Just off the needles")} href="/shop?sort=new" more={t("See everything new")} />
          {recent.length ? <ProductGrid products={recent} /> : <EmptyState title={t("The first pieces are on their way")}>{t("Makers are setting up their shops. Come back soon.")}</EmptyState>}
        </section>

        {followed.length > 0 && (
          <section aria-labelledby="followed-title">
            <Heading id="followed-title" title={t("New from makers you follow")} href="/account/favorites" more={t("Makers you follow")} />
            <ProductGrid products={followed} />
          </section>
        )}

        {featured.length > 0 && (
          <section aria-labelledby="featured-title">
            <Heading id="featured-title" title={t("Chosen by our team")} />
            <ProductGrid products={featured} />
          </section>
        )}
      </Container>

      {spotlight && (
        <section className="mt-24 bg-moss text-ivory md:mt-32">
          <Container className="grid items-center gap-10 py-16 md:grid-cols-12 md:py-24">
            <div className="md:col-span-5">
              <h2 className="text-title">{t(home.storyTitle)}</h2>
              <p className="mt-4 text-ivory/85">{t(home.storyText)}</p>
              <ButtonLink href="/makers" variant="secondary" className="mt-7 border-ivory/70 text-ivory hover:border-ivory hover:bg-ivory hover:text-moss">{t("Meet the makers")}</ButtonLink>
            </div>
            <figure className="md:col-span-6 md:col-start-7">
              <div className="grid grid-cols-3 gap-2">
                {spotlight.products.map((p, i) => (
                  <div key={p.slug} className={cn("relative aspect-3/4 overflow-hidden rounded-xs", i === 1 && "translate-y-6")}>
                    {p.images[0] && <Image src={mediaUrl(p.images[0].key)} alt={p.images[0].alt || p.title} fill sizes="(min-width: 768px) 16vw, 30vw" className="object-cover" />}
                  </div>
                ))}
              </div>
              <blockquote className="mt-14 line-clamp-4 font-serif text-2xl leading-snug">“{spotlight.story}”</blockquote>
              <figcaption className="mt-4">
                <Link href={`/maker/${spotlight.slug}`} className="font-semibold underline underline-offset-4">{spotlight.shopName}</Link>
                {`, ${spotlight.city ? `${spotlight.city}, ` : ""}${countryName(spotlight.country, locale)}`}
              </figcaption>
            </figure>
          </Container>
        </section>
      )}

      <Container className="space-y-24 pt-24 md:space-y-32 md:pt-32">
        {collections.filter((c) => c.products.length).map((c) => (
          <section key={c.id} aria-labelledby={`collection-${c.slug}`}>
            <Heading id={`collection-${c.slug}`} title={c.title} text={c.description} href={`/collection/${c.slug}`} more={t("See the whole collection")} />
            <ProductGrid products={c.products.map((p) => p.product)} />
          </section>
        ))}

        {makers.length > 0 && (
          <section aria-labelledby="makers-title">
            <Heading id="makers-title" title={t("Makers to get to know")} href="/makers" more={t("All makers")} />
            <ul className="grid gap-x-8 gap-y-12 md:grid-cols-3">
              {makers.map((m) => <li key={m.id}><MakerCard seller={m} /></li>)}
            </ul>
          </section>
        )}

        {popular.length > 0 && (
          <section aria-labelledby="popular-title">
            <Heading id="popular-title" title={t("Loved by many")} href="/shop?sort=popular" more={t("See more favourites")} />
            <ProductGrid products={popular} />
          </section>
        )}

        <RecentlyViewed />
      </Container>
    </>
  );
}

const Heading = ({ id, title, text, href, more }: { id: string; title: string; text?: string | null; href?: string; more?: string }) => (
  <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
    <div className="max-w-2xl">
      <h2 id={id} className="text-title">{title}</h2>
      {text && <p className="mt-2 text-muted">{text}</p>}
    </div>
    {href && <Link href={href} className="link font-semibold">{more}</Link>}
  </div>
);
