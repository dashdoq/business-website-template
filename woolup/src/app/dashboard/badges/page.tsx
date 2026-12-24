import { BadgePatch } from "@/components/brand/badge";
import { Link } from "@/components/link";
import { ActionForm, SubmitButton, TextArea } from "@/components/ui/form";
import { Notice, PageHeader, Panel } from "@/components/ui/layout";
import { PhotosField } from "@/components/ui/photos-field";
import type { BadgeType } from "@/generated/prisma/client";
import { getT } from "@/i18n/server";
import { BADGES, BADGE_ORDER, ruleVars } from "@/lib/badges";
import { requireSeller } from "@/server/auth";
import { db } from "@/server/db";
import { getSettings } from "@/server/settings";
import { askVerification } from "../actions";

export const metadata = { title: "Badges" };

export default async function Badges() {
  const { seller } = await requireSeller();
  const { t, date } = await getT();
  const [s, { badges: rules }] = await Promise.all([
    db.sellerProfile.findUniqueOrThrow({ where: { id: seller.id }, include: { badges: { where: { revokedAt: null } }, verifications: { orderBy: { createdAt: "desc" }, take: 1 } } }),
    getSettings(),
  ]);
  const progress: Partial<Record<BadgeType, string>> = {
    TOP_RATED_MAKER: t("You have {reviews} reviews with an average of {average}.", { reviews: s.ratingCount, average: s.ratingAverage.toFixed(1) }),
    EXPERIENCED_MAKER: t("You have completed {sales} orders.", { sales: s.salesCount }),
  };
  const latest = s.verifications[0];
  const verified = s.badges.some((b) => b.type === "VERIFIED_MAKER");
  return (
    <>
      <PageHeader title={t("Badges")} description={t("Labels sewn onto your shop and your pieces. Each says something true about you, and they can't be bought.")} />
      <ul className="space-y-10">
        {[...BADGE_ORDER].reverse().map((type) => {
          const own = s.badges.find((b) => b.type === type);
          return (
            <li key={type} className="grid items-center gap-x-10 gap-y-4 sm:grid-cols-[9rem_1fr]">
              <BadgePatch type={type} muted={!own} className="w-36" />
              <div className="max-w-xl">
                <h2 className="text-heading">{t(BADGES[type].name)}</h2>
                <p className="mt-1">{t(BADGES[type].meaning)}</p>
                <p className="mt-1.5 text-muted">{own ? t("Yours since {date}.", { date: date(own.awardedAt) }) : <>{t(BADGES[type].rule, ruleVars(rules))} {progress[type]}</>}</p>
              </div>
            </li>
          );
        })}
      </ul>
      {!verified && (
        <Panel id="verification" title={t("Become a Verified Maker")} className="mt-14" description={t("Two things are checked: Stripe confirms your identity, and a person at woolup looks at photos of your work in progress.")}>
          {latest?.status === "PENDING" ? (
            <Notice title={t("We're looking at your request")}>{t("You sent it on {date}. You'll hear from us by email.", { date: date(latest.createdAt) })}</Notice>
          ) : !s.stripeDetailsSubmitted ? (
            <Notice tone="attention" title={t("First, the identity check")}>{t("Complete it with Stripe under")} <Link href="/dashboard/earnings" className="link">{t("Earnings and payouts")}</Link>. {t("Then come back here.")}</Notice>
          ) : (
            <>
              {latest?.status === "REJECTED" && <Notice tone="attention" title={t("Your last request wasn't approved")} className="mb-7 max-w-2xl">{latest.decisionNote}</Notice>}
              <ActionForm action={askVerification} className="max-w-2xl">
                <PhotosField name="evidence" visibility="private" ordered={false} max={6} label={t("Photos of your work in progress")} hint={t("At least two: pieces on the needles, your hands at work, the back of a piece. Only our team sees them.")} />
                <TextArea name="statement" label={t("How do you work?")} hint={t("Your needles or machine, where your yarn comes from, how long a piece takes.")} rows={5} maxLength={1500} />
                <SubmitButton>{t("Send request")}</SubmitButton>
              </ActionForm>
            </>
          )}
        </Panel>
      )}
    </>
  );
}
