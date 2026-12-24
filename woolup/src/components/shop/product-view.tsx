import { Flag, MessageCircle } from "lucide-react";
import type { ReactNode } from "react";
import { MakerBadge } from "@/components/brand/badge";
import { Link } from "@/components/link";
import { ButtonLink } from "@/components/ui/button";
import { Facts } from "@/components/ui/facts";
import { Container, Notice } from "@/components/ui/layout";
import { getT } from "@/i18n/server";
import { sortBadges } from "@/lib/badges";
import { CARE, COLORS, FIBRES, PRODUCTION_TIMES, labelOf, readMaterials } from "@/lib/catalog";
import { countryName } from "@/lib/countries";
import { mediaUrl } from "@/lib/media";
import type { ProductDetails } from "@/server/catalog";
import { Avatar } from "./avatar";
import { BuyBox } from "./buy-box";
import { DeliveryEstimate } from "./delivery-estimate";
import { Gallery } from "./gallery";
import { Stars } from "./stars";

type Props = { product: ProductDetails; country?: string | null; favorite?: ReactNode; lists?: ReactNode; preview?: boolean; children?: ReactNode };

/** The product page itself. The dashboard shows the same thing as a preview before publishing. */
export async function ProductView({ product: p, country, favorite, lists, preview, children }: Props) {
  const { t, money, locale } = await getT();
  const { seller } = p;
  const badges = sortBadges(seller.badges.map((b) => b.type));
  const materials = readMaterials(p.materials);
  const from = countryName(seller.country, locale);
  const place = seller.city ? t("{city}, {country}", { city: seller.city, country: from }) : from;
  const trader = seller.sellerType === "TRADER";
  const contact = (kind?: "custom") => `/maker/${seller.slug}/contact?product=${p.id}${kind ? "&kind=custom" : ""}`;

  return (
    <article className="pb-24">
      <Container className="pt-6 md:pt-9">
        {p.category && (
          <nav aria-label={t("Breadcrumb")} className="mb-5 text-[0.9375rem]">
            <Link href="/shop" className="link">{t("Handmade knitwear")}</Link>
            <span aria-hidden className="mx-2 text-muted">/</span>
            <Link href={`/shop?category=${p.category.slug}`} className="link">{t(p.category.name)}</Link>
          </nav>
        )}
        <div className="grid gap-x-14 gap-y-9 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <Gallery images={p.images.map((i) => ({ url: mediaUrl(i.key), alt: i.alt }))} title={p.title} />
          <div className="lg:sticky lg:top-36 lg:self-start">
            <h1 className="text-title">{p.title}</h1>
            <p className="mt-3 text-2xl font-semibold">{money(p.priceCents)}</p>
            <div className="mt-6 flex items-center gap-4">
              <Avatar name={seller.shopName} imageKey={seller.avatarKey} className="size-14" />
              <div>
                <Link href={`/maker/${seller.slug}`} className="link font-semibold">{t("Made by {name}", { name: seller.shopName })}</Link>
                <p className="text-muted">{place}</p>
              </div>
            </div>
            <div className="mt-3.5 flex flex-wrap items-center gap-2">
              {badges.map((b) => <MakerBadge key={b} type={b} />)}
            </div>
            {seller.ratingCount > 0 && <a href="#reviews" className="mt-3 inline-block hover:underline"><Stars value={seller.ratingAverage} count={seller.ratingCount} /></a>}

            <div className="mt-7 border-t border-line pt-6">
              {seller.onVacation ? (
                <Notice title={t("{name} is taking a break", { name: seller.shopName })}>{t("Save this piece and come back soon, or send a message to ask when the shop opens again.")}</Notice>
              ) : p.inStock ? (
                <BuyBox variants={p.variants} isUnique={p.isUnique} disabled={preview} />
              ) : (
                <Notice title={t("This piece found a home")}>{p.acceptsCustom ? t("It's sold, but the maker takes requests. Ask for one like it.") : t("It's sold. Have a look at what else this maker has made.")}</Notice>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1">
                {favorite}
                {!preview && <Link href={contact()} rel="nofollow" className="inline-flex min-h-11 items-center gap-2 font-semibold underline-offset-4 hover:underline"><MessageCircle className="size-5" strokeWidth={1.7} aria-hidden />{t("Ask the maker")}</Link>}
              </div>
              {lists}
            </div>

            <div className="mt-6 border-t border-line pt-6">
              <DeliveryEstimate rates={(p.shippingProfile?.rates ?? []).map(({ country, firstItemCents, extraItemCents, minDays, maxDays }) => ({ country, firstItemCents, extraItemCents, minDays, maxDays }))} productionDays={p.productionDays} country={country} from={seller.country} />
              <p className="mt-3 text-[0.9375rem] text-muted">
                {trader
                  ? t("Sold by a professional trader. You can change your mind within 14 days of delivery, unless it was made to your specifications.")
                  : t("Sold by a private person. EU consumer rights, such as the 14-day right of withdrawal, don't apply. You can still report a problem if it isn't as described.")}{" "}
                <Link href="/withdrawal" className="link">{t("What this means")}</Link>
              </p>
            </div>
          </div>
        </div>
      </Container>

      {(p.story || seller.story) && (
        <section aria-labelledby="story-title" className="mt-20 bg-cream py-16 md:mt-28 md:py-24">
          <Container className="grid gap-x-14 gap-y-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <div>
              <h2 id="story-title" className="text-title">{p.story ? t("The story of this piece") : t("The person who made it")}</h2>
              <p className="mt-6 max-w-[34em] font-serif text-[1.375rem] leading-[1.55] whitespace-pre-line">{p.story ?? seller.story}</p>
            </div>
            <div className="self-end lg:border-l lg:border-beige lg:pl-10">
              <Avatar name={seller.shopName} imageKey={seller.avatarKey} className="size-20" />
              <p className="mt-4 font-serif text-2xl">{seller.shopName}</p>
              <p className="text-muted">{place}{seller.experienceYears ? `. ${t("Knitting for {years} years", { years: seller.experienceYears })}` : ""}</p>
              {p.story && seller.story && <p className="mt-3 line-clamp-4">{seller.story}</p>}
              <ButtonLink href={`/maker/${seller.slug}`} variant="secondary" className="mt-5">{t("Visit the shop")}</ButtonLink>
            </div>
          </Container>
        </section>
      )}

      <Container className="mt-20 grid gap-x-14 gap-y-12 md:mt-28 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <section aria-labelledby="about-title">
          <h2 id="about-title" className="text-heading">{t("About this piece")}</h2>
          <p className="mt-4 max-w-[62ch] whitespace-pre-line">{p.description}</p>
          {p.acceptsCustom && !preview && (
            <div className="mt-8 border-l-4 border-terracotta pl-5">
              <p className="font-semibold">{t("Want it in another size or colour?")}</p>
              <p className="text-muted">{t("This maker takes custom requests.")}</p>
              <ButtonLink href={contact("custom")} variant="secondary" size="sm" className="mt-3" rel="nofollow">{t("Send a request")}</ButtonLink>
            </div>
          )}
        </section>
        <section aria-labelledby="details-title">
          <h2 id="details-title" className="text-heading">{t("Details")}</h2>
          <div className="mt-5">
            <Facts
              items={[
                [t("Made of"), materials.map((m) => t("{percent}% {fibre}", { percent: m.percent, fibre: t(labelOf(FIBRES, m.fibre)).toLowerCase() })).join(", ")],
                [t("Yarn"), p.woolType],
                [t("Colour"), p.colors.map((c) => t(labelOf(COLORS, c))).join(", ")],
                [t("Sizes"), p.variants.map((v) => `${t(v.size)}${v.measurements ? `: ${v.measurements}` : ""}`).join("\n")],
                [t("Time to make"), p.madeToOrder ? t("Knitted after you order. {time}", { time: t(labelOf(PRODUCTION_TIMES, String(p.productionDays))) }) : t(labelOf(PRODUCTION_TIMES, String(p.productionDays)))],
                [t("Care"), [...p.care.map((c) => t(labelOf(CARE, c))), p.careNotes].filter(Boolean).join("\n")],
                [t("Safety"), p.safetyInfo],
                [t("Made in"), from],
                [t("Reference"), p.id.slice(-8).toUpperCase()],
              ]}
            />
          </div>
          {trader && seller.legal && (
            <details className="mt-7 border-t border-line pt-4">
              <summary className="link w-fit list-none font-semibold">{t("Details of the trader and producer")}</summary>
              <div className="mt-4">
                <Facts
                  items={[
                    [t("Name"), seller.legal.legalName],
                    [t("Address"), [seller.legal.addressLine1, seller.legal.addressLine2, `${seller.legal.postalCode} ${seller.legal.city}`, countryName(seller.legal.country, locale)].filter(Boolean).join("\n")],
                    [t("Contact"), [seller.legal.contactEmail, seller.legal.contactPhone].filter(Boolean).join("\n")],
                    [t("Registration number"), seller.legal.registrationNumber],
                    [t("VAT number"), seller.legal.vatId],
                    [t("Statement"), seller.legal.selfCertifiedAt && t("The trader confirms that they only offer products that follow EU law.")],
                  ]}
                />
              </div>
            </details>
          )}
          {!preview && (
            <Link href={`/report?type=PRODUCT&id=${p.id}`} rel="nofollow" className="mt-7 inline-flex items-center gap-2 text-[0.9375rem] text-muted underline underline-offset-4 hover:text-charcoal">
              <Flag className="size-4" aria-hidden />{t("Report this piece")}
            </Link>
          )}
        </section>
      </Container>
      {children}
    </article>
  );
}
