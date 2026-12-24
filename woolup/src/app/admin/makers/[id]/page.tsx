import { notFound } from "next/navigation";
import { Link } from "@/components/link";
import { BadgePatch } from "@/components/brand/badge";
import { ActionButton, ConfirmButton } from "@/components/ui/action-button";
import { ButtonLink } from "@/components/ui/button";
import { Facts } from "@/components/ui/facts";
import { TextArea } from "@/components/ui/form";
import { PageHeader, Panel, Status, Table } from "@/components/ui/layout";
import { BADGES, BADGE_ORDER, ruleVars } from "@/lib/badges";
import { countryName } from "@/lib/countries";
import { formatDate } from "@/lib/dates";
import { SELLER_STATUS } from "@/lib/labels";
import { formatMoney } from "@/lib/money";
import { audit } from "@/server/audit";
import { requireAdmin } from "@/server/auth";
import { db } from "@/server/db";
import { readSecret } from "@/server/sellers";
import { getSettings } from "@/server/settings";
import { translatorFor } from "@/i18n/server";
import { changeBadge, setReviewHidden, setSellerSuspended } from "../../actions";

export const metadata = { title: "Maker" };

export default async function Maker({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ reveal?: string }> }) {
  const admin = await requireAdmin();
  const m = await db.sellerProfile.findUnique({
    where: { id: (await params).id },
    include: { user: true, legal: true, badges: true, reviews: { orderBy: { createdAt: "desc" }, take: 20 }, _count: { select: { products: true, sellerOrders: true, followers: true } } },
  });
  if (!m) notFound();
  const { badges: rules } = await getSettings();
  const { t } = translatorFor("en");
  const gross = await db.sellerOrder.aggregate({ where: { sellerId: m.id, order: { status: "PAID" } }, _sum: { itemsCents: true, shippingCents: true, refundedCents: true } });
  const revenue = (gross._sum.itemsCents ?? 0) + (gross._sum.shippingCents ?? 0) - (gross._sum.refundedCents ?? 0);

  // Tax numbers are only decrypted on request, and every look leaves a trace.
  const reveal = (await searchParams).reveal === "tax";
  if (reveal) await audit({ actorId: admin.id, action: "seller.tax_details_viewed", target: ["seller", m.id] });

  return (
    <>
      <Link href="/admin/makers" className="link">All makers</Link>
      <PageHeader
        className="mt-5"
        title={m.shopName}
        description={<><Status tone={SELLER_STATUS[m.status].tone}>{SELLER_STATUS[m.status].label}</Status> {m.user.isDemo && <Status>Demo</Status>}</>}
        actions={
          <>
            <ButtonLink href={`/maker/${m.slug}`} variant="secondary">View shop</ButtonLink>
            {m.status === "SUSPENDED" ? (
              <ConfirmButton action={setSellerSuspended} fields={{ id: m.id, suspend: false }} size="md" label="Reinstate" title="Reinstate this shop?" confirmLabel="Reinstate" confirmVariant="primary" />
            ) : m.status === "ACTIVE" && (
              <ConfirmButton action={setSellerSuspended} fields={{ id: m.id, suspend: true }} size="md" variant="danger" label="Suspend shop" title={`Suspend ${m.shopName}?`} body="The shop and its pieces disappear from the marketplace. Open orders stay, and the maker can still finish them. They receive your reason and how to object." confirmLabel="Suspend shop">
                <TextArea name="reason" label="Reason, sent to the maker" />
              </ConfirmButton>
            )}
          </>
        }
      />
      <Panel title="Activity">
        <Facts items={[["Account", `${m.user.name}, ${m.user.email}`], ["Joined", formatDate(m.createdAt)], ["Listings", m._count.products], ["Orders", m._count.sellerOrders], ["Revenue", formatMoney(revenue)], ["Followers", m._count.followers], ["Rating", m.ratingCount ? `${m.ratingAverage.toFixed(1)} from ${m.ratingCount}` : "No reviews yet"], ["Payment setup", m.stripePayoutsEnabled ? "Ready to receive payouts" : m.stripeDetailsSubmitted ? "Details sent, waiting for Stripe" : "Not finished"]]} />
      </Panel>
      <Panel title="Legal details" description={`Sells as ${m.sellerType === "TRADER" ? "a professional trader" : "a private person"}${m.sellerTypeDeclaredAt ? `, declared on ${formatDate(m.sellerTypeDeclaredAt)}` : ""}.`}>
        {m.legal ? (
          <>
            <Facts
              items={[
                ["Legal name", m.legal.legalName],
                ["Address", [m.legal.addressLine1, m.legal.addressLine2, `${m.legal.postalCode} ${m.legal.city}`, countryName(m.legal.country)].filter(Boolean).join("\n")],
                ["Contact", [m.legal.contactEmail, m.legal.contactPhone].filter(Boolean).join("\n")],
                ["Registration number", m.legal.registrationNumber],
                ["VAT number", m.legal.vatId],
                ["Tax number", m.legal.tinEnc ? (reveal ? readSecret(m.legal.tinEnc) : "Stored, hidden") : "Not given"],
                ["Birth date", m.legal.birthDateEnc ? (reveal ? readSecret(m.legal.birthDateEnc) : "Stored, hidden") : "Not given"],
              ]}
            />
            {!reveal && (m.legal.tinEnc || m.legal.birthDateEnc) && <ButtonLink href={`/admin/makers/${m.id}?reveal=tax`} prefetch={false} variant="secondary" size="sm" className="mt-5">Show tax details (logged)</ButtonLink>}
          </>
        ) : (
          <p className="text-muted">Not filled in yet.</p>
        )}
      </Panel>
      <Panel title="Badges" description="Badges normally follow the rules. Changes you make here stay until you hand the badge back to the rules.">
        <ul className="grid gap-x-8 gap-y-9 sm:grid-cols-2 xl:grid-cols-3">
          {BADGE_ORDER.map((type) => {
            const badge = m.badges.find((b) => b.type === type);
            const has = badge && !badge.revokedAt;
            const byHand = badge?.source === "ADMIN";
            const fields = { sellerId: m.id, type };
            return (
              <li key={type} className="flex gap-4">
                <BadgePatch type={type} muted={!has} className="w-24 shrink-0 gap-2 self-start p-2 [&_figcaption]:text-xs" />
                <div>
                  <p className="text-[0.9375rem] text-muted">{t(BADGES[type].rule, ruleVars(rules))}</p>
                  <p className="mt-1 text-sm">{has ? (byHand ? "Given by hand" : "Earned") : badge?.revokedAt ? "Taken away" : "Not earned"}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {has && type !== "WOOLUP_MAKER" && <ActionButton action={changeBadge} fields={{ ...fields, change: "revoke" }} variant="secondary" size="sm">Take away</ActionButton>}
                    {!has && type !== "VERIFIED_MAKER" && <ActionButton action={changeBadge} fields={{ ...fields, change: "grant" }} variant="secondary" size="sm">Give</ActionButton>}
                    {byHand && <ActionButton action={changeBadge} fields={{ ...fields, change: "reset" }} variant="quiet" size="sm">Follow the rules</ActionButton>}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </Panel>
      {m.reviews.length > 0 && (
        <Panel title="Latest reviews" description="Hidden reviews don't count towards the rating. Hide only what breaks the rules, never honest criticism.">
          <Table head={["Rating", "Review", "By", ""]}>
            {m.reviews.map((r) => (
              <tr key={r.id}>
                <td>{r.rating} of 5</td>
                <td className="max-w-lg whitespace-pre-line">{r.body} {r.hiddenAt && <Status tone="bad">Hidden</Status>}</td>
                <td>{r.authorName}<br /><span className="text-muted">{formatDate(r.createdAt)}</span></td>
                <td><ActionButton action={setReviewHidden} fields={{ id: r.id, hide: !r.hiddenAt }} variant="secondary" size="sm">{r.hiddenAt ? "Show again" : "Hide"}</ActionButton></td>
              </tr>
            ))}
          </Table>
        </Panel>
      )}
    </>
  );
}
