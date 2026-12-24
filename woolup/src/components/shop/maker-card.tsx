import Image from "next/image";
import { MakerBadge } from "@/components/brand/badge";
import { Link } from "@/components/link";
import { getT } from "@/i18n/server";
import { sortBadges } from "@/lib/badges";
import { countryName } from "@/lib/countries";
import type { SellerCardData } from "@/server/catalog";
import { mediaUrl } from "@/server/storage";
import { Avatar } from "./avatar";

export async function MakerCard({ seller, heading: Heading = "h3" }: { seller: SellerCardData; heading?: "h2" | "h3" }) {
  const { t, locale } = await getT();
  const country = countryName(seller.country, locale);
  const badge = sortBadges(seller.badges.map((b) => b.type))[0];
  return (
    <article className="group relative">
      <div className="grid grid-cols-3 gap-1 overflow-hidden rounded-xs bg-cream">
        {seller.products.map((p) => (
          <div key={p.slug} className="relative aspect-3/4">
            {p.images[0] && <Image src={mediaUrl(p.images[0].key)} alt={p.images[0].alt || p.title} fill sizes="(min-width: 768px) 12vw, 33vw" className="object-cover" />}
          </div>
        ))}
      </div>
      <div className="mt-4 flex items-start gap-4">
        <Avatar name={seller.shopName} imageKey={seller.avatarKey} className="size-14" />
        <div className="min-w-0">
          <Heading className="text-heading">
            <Link href={`/maker/${seller.slug}`} className="after:absolute after:inset-0 group-hover:underline group-hover:underline-offset-4">
              {seller.shopName}
            </Link>
          </Heading>
          <p className="text-muted">{seller.city ? t("{city}, {country}", { city: seller.city, country }) : country}</p>
          {badge && <MakerBadge type={badge} className="z-10 mt-2" />}
        </div>
      </div>
      {(seller.tagline ?? seller.story) && <p className="mt-3 line-clamp-2 text-muted">{seller.tagline ?? seller.story}</p>}
    </article>
  );
}
