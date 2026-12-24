import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { cache } from "react";
import { MakerBadge } from "@/components/brand/badge";
import { Link } from "@/components/link";
import { Avatar } from "@/components/shop/avatar";
import { ProductGrid } from "@/components/shop/product-card";
import { ReviewList } from "@/components/shop/reviews";
import { Stars } from "@/components/shop/stars";
import { ActionButton } from "@/components/ui/action-button";
import { ButtonLink } from "@/components/ui/button";
import { Facts } from "@/components/ui/facts";
import { Container, EmptyState, Notice } from "@/components/ui/layout";
import { Pagination, readPage } from "@/components/ui/pagination";
import { alternates, getT } from "@/i18n/server";
import { sortBadges } from "@/lib/badges";
import { countryName } from "@/lib/countries";
import { mediaUrl } from "@/lib/media";
import { getCurrentUser } from "@/server/auth";
import { cardSelect } from "@/server/catalog";
import { db } from "@/server/db";
import { toggleFollow } from "../../actions";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ page?: string }> };
const SIZE = 24;

const load = cache(async (slug: string) => {
  const seller = await db.sellerProfile.findUnique({ where: { slug }, include: { badges: { where: { revokedAt: null } }, legal: true, user: { select: { suspendedAt: true, deletedAt: true } }, _count: { select: { followers: true } } } });
  if (!seller) notFound();
  const open = seller.status === "ACTIVE" && !seller.user.suspendedAt && !seller.user.deletedAt;
  const user = await getCurrentUser();
  if (!open && user?.role !== "ADMIN" && user?.seller?.id !== seller.id) notFound();
  return { seller, open };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { seller, open } = await load((await params).slug);
  const { t, locale } = await getT();
  return {
    title: t("{shop}, handmade knitwear from {country}", { shop: seller.shopName, country: countryName(seller.country, locale) }),
    description: (seller.tagline ?? seller.story ?? "").slice(0, 155) || undefined,
    alternates: await alternates(`/maker/${seller.slug}`),
    robots: open ? undefined : { index: false },
  };
}

export default async function MakerPage({ params, searchParams }: Props) {
  const { seller, open } = await load((await params).slug);
  const page = readPage((await searchParams).page);
  const { t, tn, locale, date } = await getT();
  const user = await getCurrentUser();
  const own = user?.seller?.id === seller.id;
  const [products, total, reviews, following] = await Promise.all([
    db.product.findMany({ where: { sellerId: seller.id, status: "PUBLISHED" }, select: cardSelect, orderBy: [{ inStock: "desc" }, { publishedAt: "desc" }], skip: (page - 1) * SIZE, take: SIZE }),
    db.product.count({ where: { sellerId: seller.id, status: "PUBLISHED" } }),
    db.review.findMany({ where: { sellerId: seller.id, hiddenAt: null }, orderBy: { createdAt: "desc" }, take: 20, include: { product: { select: { title: true, slug: true } } } }),
    user ? db.follow.count({ where: { userId: user.id, sellerId: seller.id } }) : 0,
  ]);
  const country = countryName(seller.country, locale);
  const badges = sortBadges(seller.badges.map((b) => b.type));

  return (
    <div className="pb-24">
      <div className="relative h-48 overflow-hidden bg-cream md:h-80">
        <Image src={mediaUrl(seller.coverKey ?? "/images/texture-stockinette.webp")} alt="" fill preload sizes="100vw" className="object-cover" />
      </div>
      <Container>
        <header className="relative grid gap-x-14 gap-y-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <div>
            <Avatar name={seller.shopName} imageKey={seller.avatarKey} className="-mt-16 size-32 border-4 border-ivory text-5xl" />
            <h1 className="mt-4 text-title">{seller.shopName}</h1>
            <p className="mt-1 text-lg text-muted">{seller.city ? t("{city}, {country}", { city: seller.city, country }) : country}</p>
            {seller.tagline && <p className="mt-3 font-serif text-2xl">{seller.tagline}</p>}
            <div className="mt-4 flex flex-wrap gap-2">{badges.map((b) => <MakerBadge key={b} type={b} />)}</div>
            <Link href="/badges" className="link mt-2 inline-block text-[0.9375rem] text-muted">{t("What the badges mean")}</Link>
          </div>
          <div className="self-end lg:pt-8">
            <Facts
              items={[
                [t("Rating"), seller.ratingCount ? <a key="r" href="#reviews" className="hover:underline"><Stars value={seller.ratingAverage} count={seller.ratingCount} /></a> : t("No reviews yet")],
                [t("Sold"), seller.salesCount ? tn(seller.salesCount, { one: "{count} order completed", other: "{count} orders completed" }) : t("No completed orders yet")],
                [t("Experience"), seller.experienceYears ? tn(seller.experienceYears, { one: "{count} year of knitting", other: "{count} years of knitting" }) : null],
                [t("On woolup since"), date(seller.createdAt)],
                [t("Followers"), seller._count.followers || null],
                [t("Sells as"), seller.sellerType === "TRADER" ? t("Professional trader") : t("Private person")],
              ]}
            />
            {!own && open && (
              <div className="mt-6 flex flex-wrap items-start gap-3">
                <ActionButton action={toggleFollow} fields={{ sellerId: seller.id }} variant={following ? "secondary" : "primary"}>{following ? t("Following") : t("Follow")}</ActionButton>
                <ButtonLink href={`/maker/${seller.slug}/contact`} variant="secondary" rel="nofollow">{t("Contact")}</ButtonLink>
              </div>
            )}
            {own && <ButtonLink href="/dashboard/shop" variant="secondary" className="mt-6">{t("Edit my shop")}</ButtonLink>}
          </div>
        </header>
        {!open && <Notice tone="attention" className="mt-8" title={t("This shop isn't visible to others")} />}
        {seller.onVacation && <Notice className="mt-8" title={t("{name} is taking a break", { name: seller.shopName })}>{t("You can look around and send messages, but not order at the moment.")}</Notice>}

        {seller.story && (
          <section aria-labelledby="story" className="mt-16 border-t border-line pt-12">
            <h2 id="story" className="sr-only">{t("Story")}</h2>
            <p className="max-w-[34em] font-serif text-[1.4rem] leading-[1.55] whitespace-pre-line">{seller.story}</p>
          </section>
        )}

        <section aria-labelledby="pieces" className="mt-16 md:mt-24">
          <h2 id="pieces" className="mb-8 text-title">{tn(total, { one: "{count} piece", other: "{count} pieces" })}</h2>
          {products.length ? <ProductGrid products={products} /> : <EmptyState title={t("Nothing for sale right now")}>{t("Follow this maker, so you can find them again.")}</EmptyState>}
          <Pagination page={page} total={total} pageSize={SIZE} href={(p) => `/maker/${seller.slug}?page=${p}`} />
        </section>

        <section id="reviews" aria-labelledby="reviews-title" className="mt-16 md:mt-24">
          <h2 id="reviews-title" className="text-title">{t("What buyers say")}</h2>
          {reviews.length ? <ReviewList reviews={reviews} shopName={seller.shopName} /> : <p className="mt-4 text-muted">{t("No reviews yet. Only people who bought from this maker can write one.")}</p>}
        </section>

        {seller.sellerType === "TRADER" && seller.legal && (
          <section aria-labelledby="trader" className="mt-16 border-t border-line pt-8">
            <h2 id="trader" className="text-heading">{t("Details of the trader")}</h2>
            <div className="mt-5">
              <Facts items={[[t("Name"), seller.legal.legalName], [t("Address"), [seller.legal.addressLine1, seller.legal.addressLine2, `${seller.legal.postalCode} ${seller.legal.city}`, countryName(seller.legal.country, locale)].filter(Boolean).join("\n")], [t("Contact"), [seller.legal.contactEmail, seller.legal.contactPhone].filter(Boolean).join("\n")], [t("Registration number"), seller.legal.registrationNumber], [t("VAT number"), seller.legal.vatId]]} />
            </div>
          </section>
        )}
        {!own && <Link href={`/report?type=SELLER&id=${seller.id}`} rel="nofollow" className="mt-14 inline-block text-[0.9375rem] text-muted underline underline-offset-4">{t("Report this shop")}</Link>}
      </Container>
    </div>
  );
}
