import { Link } from "@/components/link";
import { ConfirmButton } from "@/components/ui/action-button";
import { TextArea } from "@/components/ui/form";
import { EmptyState, PageHeader, Panel, Status } from "@/components/ui/layout";
import { labelOf } from "@/lib/catalog";
import { formatDate } from "@/lib/dates";
import { REPORT_REASONS } from "@/lib/labels";
import { db } from "@/server/db";
import { decideOnReport } from "../actions";

export const metadata = { title: "Reported content" };

const CONSEQUENCE = { PRODUCT: "The listing is removed.", SELLER: "The shop is suspended.", REVIEW: "The review is hidden." };

export default async function Reports({ searchParams }: { searchParams: Promise<{ closed?: string }> }) {
  const closed = (await searchParams).closed === "1";
  const reports = await db.report.findMany({ where: { status: closed ? { not: "OPEN" } : "OPEN" }, orderBy: { createdAt: closed ? "desc" : "asc" }, take: 100 });
  const ids = (type: string) => reports.filter((r) => r.targetType === type).map((r) => r.targetId);
  const [products, sellers, reviews] = await Promise.all([
    db.product.findMany({ where: { id: { in: ids("PRODUCT") } }, select: { id: true, title: true, slug: true } }),
    db.sellerProfile.findMany({ where: { id: { in: ids("SELLER") } }, select: { id: true, shopName: true, slug: true } }),
    db.review.findMany({ where: { id: { in: ids("REVIEW") } }, select: { id: true, body: true, seller: { select: { slug: true } } } }),
  ]);
  const target = (type: string, id: string) => {
    const product = products.find((p) => p.id === id);
    const seller = sellers.find((s) => s.id === id);
    const review = reviews.find((r) => r.id === id);
    if (type === "PRODUCT" && product) return { name: product.title, href: `/product/${product.slug}` };
    if (type === "SELLER" && seller) return { name: seller.shopName, href: `/maker/${seller.slug}` };
    if (type === "REVIEW" && review) return { name: `Review: “${review.body.slice(0, 80)}”`, href: `/maker/${review.seller.slug}#reviews` };
    return { name: "No longer exists", href: null };
  };
  return (
    <>
      <PageHeader title="Reported content" description="Look at every report without delay and give a reason for each decision. The person who reported it, and the maker if you act, both receive your explanation." actions={<Link href={closed ? "/admin/reports" : "/admin/reports?closed=1"} className="link">{closed ? "Show open reports" : "Show handled reports"}</Link>} />
      {!reports.length && <EmptyState title={closed ? "Nothing handled yet" : "No open reports"} />}
      {reports.map((r) => {
        const { name, href } = target(r.targetType, r.targetId);
        return (
          <Panel key={r.id} title={labelOf(REPORT_REASONS, r.reason)} description={<>{href ? <Link href={href} className="link">{name}</Link> : name}, reported on {formatDate(r.createdAt, "en", true)}</>}>
            <p className="max-w-2xl whitespace-pre-line">{r.details}</p>
            {closed ? (
              <p className="mt-4"><Status tone={r.status === "ACTIONED" ? "good" : "neutral"}>{r.status === "ACTIONED" ? "Acted on" : "Dismissed"}</Status> {r.decisionNote}</p>
            ) : (
              <div className="mt-5 flex flex-wrap gap-3">
                <ConfirmButton action={decideOnReport} fields={{ id: r.id, action: "ACTIONED" }} variant="danger" size="md" label="Take action" title="Take action?" body={CONSEQUENCE[r.targetType]} confirmLabel="Take action" disabled={!href}><TextArea name="note" label="Reason" /></ConfirmButton>
                <ConfirmButton action={decideOnReport} fields={{ id: r.id, action: "DISMISSED" }} size="md" label="Dismiss" title="Dismiss this report?" confirmLabel="Dismiss" confirmVariant="primary"><TextArea name="note" label="Reason" /></ConfirmButton>
              </div>
            )}
          </Panel>
        );
      })}
    </>
  );
}
