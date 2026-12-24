import { Link } from "@/components/link";
import { Stars } from "@/components/shop/stars";
import { ActionForm, SubmitButton, TextArea } from "@/components/ui/form";
import { EmptyState, PageHeader } from "@/components/ui/layout";
import { Pagination, readPage } from "@/components/ui/pagination";
import { getT } from "@/i18n/server";
import { requireSeller } from "@/server/auth";
import { db } from "@/server/db";
import { answerReview } from "../actions";

export const metadata = { title: "Customer reviews" };
const SIZE = 20;

export default async function Reviews({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { seller } = await requireSeller();
  const { t, date } = await getT();
  const page = readPage((await searchParams).page);
  const where = { sellerId: seller.id, hiddenAt: null };
  const [profile, reviews, total] = await Promise.all([
    db.sellerProfile.findUniqueOrThrow({ where: { id: seller.id } }),
    db.review.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * SIZE, take: SIZE, include: { product: { select: { title: true, slug: true } } } }),
    db.review.count({ where }),
  ]);
  return (
    <>
      <PageHeader title={t("Customer reviews")} description={profile.ratingCount > 0 && <Stars value={profile.ratingAverage} count={profile.ratingCount} />} />
      {reviews.length ? (
        <ul className="divide-y divide-line border-y border-line">
          {reviews.map((r) => (
            <li key={r.id} className="max-w-2xl py-7">
              <Stars value={r.rating} />
              <p className="mt-1 text-muted">{r.authorName}, {date(r.createdAt)}{r.product && <>, <Link href={`/product/${r.product.slug}`} className="link">{r.product.title}</Link></>}</p>
              <p className="mt-3 whitespace-pre-line">{r.body}</p>
              {r.sellerReply ? (
                <div className="mt-4 border-l-4 border-beige pl-4"><p className="font-semibold">{t("Your reply")}</p><p className="whitespace-pre-line">{r.sellerReply}</p></div>
              ) : (
                <details className="mt-3">
                  <summary className="link w-fit list-none">{t("Reply in public")}</summary>
                  <ActionForm action={answerReview} className="mt-4 space-y-4">
                    <input type="hidden" name="id" value={r.id} />
                    <TextArea name="body" label={t("Your reply")} rows={3} maxLength={1000} />
                    <SubmitButton size="sm">{t("Publish reply")}</SubmitButton>
                  </ActionForm>
                </details>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title={t("No reviews yet")}>{t("Buyers can write one after they've received their order. A handwritten note in the parcel often helps.")}</EmptyState>
      )}
      <Pagination page={page} total={total} pageSize={SIZE} href={(p) => `/dashboard/reviews?page=${p}`} />
    </>
  );
}
