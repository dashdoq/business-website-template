import { Download } from "lucide-react";
import { Figures } from "@/components/charts/figures";
import { buttonClass } from "@/components/ui/button";
import { EmptyState, PageHeader, Table } from "@/components/ui/layout";
import { Pagination, readPage } from "@/components/ui/pagination";
import { formatDate } from "@/lib/dates";
import { newsletterAudience } from "@/server/newsletter";

export const metadata = { title: "Newsletter" };
const SIZE = 50;

export default async function Newsletter({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = readPage((await searchParams).page);
  const people = await newsletterAudience();
  const count = (source: string) => people.filter((p) => p.source === source).length;
  return (
    <>
      <PageHeader
        title="Newsletter"
        description="Everyone who agreed to receive news, each address once. Download the list right before you send a letter, so that nobody who left is on it, and put the personal unsubscribe link from the file in every letter."
        actions={people.length > 0 && <a href="/admin/newsletter/export" download className={buttonClass({ variant: "secondary" })}><Download className="size-4.5" aria-hidden /> Export CSV</a>}
      />
      <Figures items={[{ label: "Members", value: count("Member") }, { label: "Registered makers", value: count("Registered maker") }, { label: "Newsletter form", value: count("Newsletter form") }]} />
      <div className="mt-11">
        {people.length ? (
          <Table head={["Email", "Language", "Agreed through", "Agreed on"]}>
            {people.slice((page - 1) * SIZE, page * SIZE).map((p) => (
              <tr key={p.id}><td>{p.email}{p.name && <><br /><span className="text-muted">{p.name}</span></>}</td><td>{p.locale}</td><td>{p.source}</td><td className="whitespace-nowrap">{formatDate(p.since)}</td></tr>
            ))}
          </Table>
        ) : (
          <EmptyState title="Nobody yet">People appear here once they agree to news and confirm their address.</EmptyState>
        )}
        <Pagination page={page} total={people.length} pageSize={SIZE} href={(p) => `/admin/newsletter?page=${p}`} />
      </div>
    </>
  );
}
