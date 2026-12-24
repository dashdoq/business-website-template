import { Link } from "@/components/link";
import { ConfirmButton } from "@/components/ui/action-button";
import { TextArea } from "@/components/ui/form";
import { EmptyState, PageHeader, Panel, Status } from "@/components/ui/layout";
import { countryName } from "@/lib/countries";
import { formatDate } from "@/lib/dates";
import { mediaUrl } from "@/lib/media";
import { db } from "@/server/db";
import { decideVerificationRequest } from "../actions";

export const metadata = { title: "Verification" };

export default async function Verification() {
  const [pending, decided] = await Promise.all([
    db.verificationRequest.findMany({ where: { status: "PENDING" }, orderBy: { createdAt: "asc" }, include: { seller: { include: { legal: true, user: true } } } }),
    db.verificationRequest.findMany({ where: { status: { not: "PENDING" } }, orderBy: { decidedAt: "desc" }, take: 20, include: { seller: true } }),
  ]);
  return (
    <>
      <PageHeader title="Verification" description="Stripe checks who the maker is. You check that they knit their own work: look for the same hands, yarn or home in the progress photos and the listings." />
      {pending.length === 0 && <EmptyState title="Nothing to review">New requests appear here and arrive in the support inbox.</EmptyState>}
      {pending.map((r) => (
        <Panel key={r.id} title={r.seller.shopName} description={<>{countryName(r.seller.country)}, asked on {formatDate(r.createdAt)}. Identity at Stripe: <Status tone={r.seller.stripeDetailsSubmitted ? "good" : "bad"}>{r.seller.stripeDetailsSubmitted ? "Submitted" : "Missing"}</Status></>}>
          <p className="max-w-2xl whitespace-pre-line">{r.statement}</p>
          <ul className="mt-5 flex flex-wrap gap-3">
            {r.evidenceKeys.map((key, i) => (
              <li key={key}>
                <a href={mediaUrl(key)} target="_blank" rel="noopener">
                  {/* Private files must not pass through the public image optimiser. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={mediaUrl(key)} alt={`Evidence ${i + 1}`} className="h-52 w-auto rounded-xs" />
                </a>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <ConfirmButton action={decideVerificationRequest} fields={{ id: r.id, approve: true }} variant="primary" confirmVariant="primary" size="md" label="Approve" title={`Verify ${r.seller.shopName}?`} body="The Verified Maker badge appears on their shop and pieces." confirmLabel="Approve">
              <TextArea name="reason" label="Message to the maker" optional />
            </ConfirmButton>
            <ConfirmButton action={decideVerificationRequest} fields={{ id: r.id, approve: false }} size="md" label="Decline" title="Decline this request?" body="Explain what is missing, so they can try again." confirmLabel="Decline">
              <TextArea name="reason" label="Message to the maker" />
            </ConfirmButton>
            <Link href={`/admin/makers/${r.sellerId}`} className="link self-center">Open maker</Link>
          </div>
        </Panel>
      ))}
      {decided.length > 0 && (
        <Panel title="Earlier decisions" className="mt-9">
          <ul className="space-y-3">
            {decided.map((r) => (
              <li key={r.id}>
                <Status tone={r.status === "APPROVED" ? "good" : "neutral"}>{r.status === "APPROVED" ? "Approved" : "Declined"}</Status>{" "}
                <Link href={`/admin/makers/${r.sellerId}`} className="link">{r.seller.shopName}</Link>, {r.decidedAt && formatDate(r.decidedAt)}
                {r.decisionNote && <span className="text-muted">. {r.decisionNote}</span>}
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </>
  );
}
