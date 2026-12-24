import type { Review } from "@/generated/prisma/client";
import { Link } from "@/components/link";
import { getT } from "@/i18n/server";
import { Stars } from "./stars";

type Item = Review & { product?: { title: string; slug: string } | null };

export async function ReviewList({ reviews, shopName }: { reviews: Item[]; shopName: string }) {
  const { t, date } = await getT();
  return (
    <ul className="divide-y divide-line">
      {reviews.map((r) => (
        <li key={r.id} className="grid gap-x-8 gap-y-2 py-7 md:grid-cols-[13rem_1fr]">
          <div>
            <Stars value={r.rating} />
            <p className="mt-1 font-semibold">{r.authorName}</p>
            <p className="text-[0.9375rem] text-muted">{t("Bought on woolup, {date}", { date: date(r.createdAt) })}</p>
          </div>
          <div className="max-w-2xl">
            <p className="whitespace-pre-line">{r.body}</p>
            {r.product && <p className="mt-2 text-muted">{t("About")} <Link href={`/product/${r.product.slug}`} className="link">{r.product.title}</Link></p>}
            {r.sellerReply && (
              <div className="mt-4 border-l-4 border-beige pl-4">
                <p className="font-semibold">{t("{shop} replied", { shop: shopName })}</p>
                <p className="whitespace-pre-line">{r.sellerReply}</p>
              </div>
            )}
            <Link href={`/report?type=REVIEW&id=${r.id}`} rel="nofollow" className="mt-2 inline-block text-sm text-muted underline underline-offset-4">{t("Report this review")}</Link>
          </div>
        </li>
      ))}
    </ul>
  );
}
