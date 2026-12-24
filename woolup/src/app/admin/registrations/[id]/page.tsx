import { notFound } from "next/navigation";
import { Link } from "@/components/link";
import { ActionButton, ConfirmButton } from "@/components/ui/action-button";
import { ActionForm, SubmitButton, TextArea } from "@/components/ui/form";
import { PageHeader, Panel, Status } from "@/components/ui/layout";
import { Facts } from "@/components/ui/facts";
import { DEFAULT_CATEGORIES } from "@/lib/catalog";
import { countryName } from "@/lib/countries";
import { formatDate } from "@/lib/dates";
import { REGISTRATION_STATUS, statusProps } from "@/lib/labels";
import { db } from "@/server/db";
import { deleteRegistration, inviteMakers, saveRegistrationNote } from "../../actions";

export const metadata = { title: "Registration" };

export default async function Registration({ params }: { params: Promise<{ id: string }> }) {
  const r = await db.preRegistration.findUnique({ where: { id: (await params).id }, include: { activatedUser: { select: { seller: { select: { id: true, shopName: true } } } } } });
  if (!r) notFound();
  const status = statusProps(REGISTRATION_STATUS, r.status);
  const shop = r.activatedUser?.seller;
  return (
    <>
      <Link href="/admin/registrations" className="link">All registrations</Link>
      <PageHeader
        className="mt-5"
        title={r.firstName}
        description={<Status tone={status.tone}>{status.label}</Status>}
        actions={["CONFIRMED", "INVITED"].includes(r.status) && <ActionButton action={inviteMakers} fields={{ "ids[]": r.id }}>{r.status === "INVITED" ? "Send the invitation again" : "Invite"}</ActionButton>}
      />
      <Panel>
        <Facts
          items={[
            ["Email", r.email],
            ["Country", countryName(r.country)],
            ["Knits", r.products.map((p) => DEFAULT_CATEGORIES.find((c) => c.slug === p)?.name ?? p).join(", ")],
            ["Link", r.link && <a href={r.link} target="_blank" rel="noopener noreferrer nofollow" className="link break-all">{r.link}</a>],
            ["Introduction", r.introduction],
            ["Registered", formatDate(r.createdAt, "en", true)],
            ["Email confirmed", r.confirmedAt && formatDate(r.confirmedAt, "en", true)],
            ["Privacy policy accepted", `${formatDate(r.privacyAcceptedAt, "en", true)}, version ${r.privacyVersion}`],
            ["Marketing emails", r.marketingConsentAt ? `Yes, since ${formatDate(r.marketingConsentAt)}` : r.marketingConsentWithdrawnAt ? `Withdrawn on ${formatDate(r.marketingConsentWithdrawnAt)}` : "No"],
            ["Invited", r.invitedAt && `${formatDate(r.invitedAt)}, link valid until ${r.inviteExpiresAt ? formatDate(r.inviteExpiresAt) : "unknown"}`],
            ["Shop", shop && <Link href={`/admin/makers/${shop.id}`} className="link">{shop.shopName}</Link>],
          ]}
        />
      </Panel>
      <Panel title="Internal note" description="Only administrators see this. The person can still ask for a copy of what you write about them.">
        <ActionForm action={saveRegistrationNote} className="max-w-xl">
          <input type="hidden" name="id" value={r.id} />
          <TextArea name="note" label="Note" defaultValue={r.adminNote ?? ""} maxLength={2000} />
          <SubmitButton variant="secondary">Save note</SubmitButton>
        </ActionForm>
      </Panel>
      <Panel title="Delete">
        <ConfirmButton action={deleteRegistration} fields={{ id: r.id }} variant="danger" size="md" label="Delete this registration" title={`Delete ${r.firstName}'s registration?`} body="This can't be undone. Do this when someone asks for their data to be erased." confirmLabel="Delete" />
      </Panel>
    </>
  );
}
