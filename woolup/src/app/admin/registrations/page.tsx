import { Download } from "lucide-react";
import { Link } from "@/components/link";
import { Figures, RankedBars } from "@/components/charts/figures";
import { ConfirmButton } from "@/components/ui/action-button";
import { buttonClass } from "@/components/ui/button";
import { FilterBar } from "@/components/ui/filter-bar";
import { ActionForm, SubmitButton } from "@/components/ui/form";
import { EmptyState, PageHeader, Status, Table } from "@/components/ui/layout";
import { Pagination, readPage } from "@/components/ui/pagination";
import { DEFAULT_CATEGORIES } from "@/lib/catalog";
import { countryName, countryOptions } from "@/lib/countries";
import { formatDate } from "@/lib/dates";
import { REGISTRATION_STATUS, statusProps } from "@/lib/labels";
import { query } from "@/lib/query";
import { db } from "@/server/db";
import { filterWhere } from "@/server/preregistration";
import { inviteMakers } from "../actions";

export const metadata = { title: "Maker registrations" };
const PAGE_SIZE = 50;

export default async function Registrations({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; country?: string; page?: string }> }) {
  const { q, status, country, page: rawPage } = await searchParams;
  const page = readPage(rawPage);
  const where = filterWhere({ q, status, country });
  const [rows, total, groups, countries] = await Promise.all([
    db.preRegistration.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    db.preRegistration.count({ where }),
    db.preRegistration.groupBy({ by: ["status"], _count: true }),
    db.preRegistration.groupBy({ by: ["country"], where: { status: { not: "PENDING" } }, _count: true, orderBy: { _count: { country: "desc" } }, take: 8 }),
  ]);
  const count = (s: string) => groups.find((g) => g.status === s)?._count ?? 0;
  const confirmed = count("CONFIRMED");

  return (
    <>
      <PageHeader
        title="Maker registrations"
        description="People who want to sell on woolup. Only confirmed addresses can be invited."
        actions={
          <>
            {/* A download, not a page: a plain link avoids client-side navigation. */}
            <a href={`/admin/registrations/export${query({ q, status, country })}`} download className={buttonClass({ variant: "secondary" })}>
              <Download className="size-4.5" aria-hidden /> Export CSV
            </a>
            {confirmed > 0 && (
              <ConfirmButton
                action={inviteMakers}
                fields={{ all: true }}
                variant="primary"
                size="md"
                confirmVariant="primary"
                label={`Invite all ${confirmed} confirmed`}
                title={`Invite ${confirmed} ${confirmed === 1 ? "maker" : "makers"}?`}
                body="Each gets a personal link to open their shop. It works for 30 days. Open maker access under Launch controls first, or the link won't work."
                confirmLabel="Send invitations"
              />
            )}
          </>
        }
      />
      <Figures items={[{ label: "Confirmed", value: confirmed }, { label: "Invited", value: count("INVITED") }, { label: "Shop opened", value: count("ACTIVATED") }, { label: "Email not confirmed", value: count("PENDING"), note: "Deleted after 7 days" }]} />
      {countries.length > 1 && (
        <div className="mt-9 max-w-2xl">
          <RankedBars title="Where they live" empty="" items={countries.map((c) => ({ label: countryName(c.country), value: c._count }))} />
        </div>
      )}
      <div className="mt-11">
        <FilterBar
          search={{ label: "Name or email", value: q }}
          clearHref="/admin/registrations"
          choices={[
            { name: "status", label: "Status", value: status, options: Object.entries(REGISTRATION_STATUS).map(([value, s]) => ({ value, label: s.label })) },
            { name: "country", label: "Country", value: country, options: countryOptions() },
          ]}
        />
        {rows.length ? (
          <ActionForm action={inviteMakers}>
            <Table head={["", "Name", "Country", "Knits", "Status", "Registered"]}>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="w-8">
                    <input type="checkbox" name="ids[]" value={r.id} disabled={!["CONFIRMED", "INVITED"].includes(r.status)} aria-label={`Select ${r.firstName}`} className="mt-1 size-5 accent-terracotta disabled:opacity-30" />
                  </td>
                  <td>
                    <Link href={`/admin/registrations/${r.id}`} className="link font-semibold">{r.firstName}</Link>
                    {r.isDemo && <span className="ml-2"><Status>Demo</Status></span>}
                    <br />
                    <span className="text-muted">{r.email}</span>
                  </td>
                  <td>{countryName(r.country)}</td>
                  <td className="max-w-64">{r.products.map((p) => DEFAULT_CATEGORIES.find((c) => c.slug === p)?.name ?? p).join(", ")}</td>
                  <td><Status tone={statusProps(REGISTRATION_STATUS, r.status).tone}>{statusProps(REGISTRATION_STATUS, r.status).label}</Status></td>
                  <td className="whitespace-nowrap">{formatDate(r.createdAt)}</td>
                </tr>
              ))}
            </Table>
            <SubmitButton variant="secondary">Invite selected</SubmitButton>
          </ActionForm>
        ) : (
          <EmptyState title={q || status || country ? "Nobody matches these filters" : "No registrations yet"}>
            {q || status || country ? "Clear the filters to see everyone." : "Registrations from the homepage appear here as soon as someone signs up."}
          </EmptyState>
        )}
        <Pagination page={page} total={total} pageSize={PAGE_SIZE} href={(p) => `/admin/registrations${query({ q, status, country, page: p })}`} />
      </div>
    </>
  );
}
