import { Link } from "@/components/link";
import { Button, buttonClass } from "@/components/ui/button";
import { EmptyState, Notice, PageHeader, Status, Table } from "@/components/ui/layout";
import { formatMoney } from "@/lib/money";
import { dac7Report } from "@/server/dac7";

export const metadata = { title: "Tax reporting" };

export default async function TaxReport({ searchParams }: { searchParams: Promise<{ year?: string }> }) {
  const now = new Date().getUTCFullYear();
  const year = Math.min(Math.max(Number((await searchParams).year) || now, 2025), now);
  const rows = await dac7Report(year);
  const reportable = rows.filter((r) => r.reportable);
  const incomplete = reportable.filter((r) => r.missing.length);
  return (
    <>
      <PageHeader
        title="Tax reporting"
        description="EU platforms report what makers earned to the tax authority each January (DAC7). Makers with fewer than 30 sales and no more than €2,000 in a year are left out."
        actions={reportable.length > 0 && <a href={`/admin/tax-report/export?year=${year}`} download className={buttonClass()}>Export {year} as CSV</a>}
      />
      <form className="mb-7 flex items-end gap-3">
        <label><span className="mb-1 block font-semibold">Year</span><select name="year" defaultValue={year} className="field">{Array.from({ length: now - 2024 }, (_, i) => now - i).map((y) => <option key={y}>{y}</option>)}</select></label>
        <Button type="submit" variant="secondary">Show</Button>
      </form>
      {incomplete.length > 0 && <Notice tone="attention" title={`${incomplete.length} reportable ${incomplete.length === 1 ? "maker has" : "makers have"} missing details`} className="mb-7">Remind them to complete their account settings. The rules require you to close the account or hold payouts after two reminders and 60 days.</Notice>}
      {rows.length ? (
        <Table head={["Maker", "Sales", "Paid to maker", "Report", "Missing"]}>
          {rows.map((r) => (
            <tr key={r.seller.id}>
              <td><Link href={`/admin/makers/${r.seller.id}`} className="link font-semibold">{r.seller.shopName}</Link></td>
              <td>{r.sales}</td>
              <td className="tabular-nums">{formatMoney(r.cents)}</td>
              <td><Status tone={r.reportable ? "attention" : "neutral"}>{r.reportable ? "Yes" : "Below the limits"}</Status></td>
              <td className="text-muted">{r.missing.join(", ") || "Nothing"}</td>
            </tr>
          ))}
        </Table>
      ) : (
        <EmptyState title={`No sales in ${year}`}>Demo shops are never included.</EmptyState>
      )}
      <p className="mt-9 max-w-2xl text-muted">This export is a working file, not the official XML. Have a tax adviser confirm the registration, the format and the deadlines in your country.</p>
    </>
  );
}
