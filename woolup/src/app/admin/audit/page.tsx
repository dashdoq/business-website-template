import { EmptyState, PageHeader, Table } from "@/components/ui/layout";
import { Pagination, readPage } from "@/components/ui/pagination";
import { formatDate } from "@/lib/dates";
import { db } from "@/server/db";

export const metadata = { title: "Activity log" };
const SIZE = 50;

export default async function ActivityLog({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = readPage((await searchParams).page);
  const [rows, total] = await Promise.all([db.auditLog.findMany({ orderBy: { createdAt: "desc" }, skip: (page - 1) * SIZE, take: SIZE }), db.auditLog.count()]);
  const actors = await db.user.findMany({ where: { id: { in: rows.flatMap((r) => r.actorId ?? []) } }, select: { id: true, name: true } });
  return (
    <>
      <PageHeader title="Activity log" description="Decisions by administrators and other sensitive changes." />
      {rows.length ? (
        <Table head={["When", "Who", "What", "On", "Details"]}>
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="whitespace-nowrap">{formatDate(r.createdAt, "en", true)}</td>
              <td>{actors.find((a) => a.id === r.actorId)?.name ?? "System"}</td>
              <td>{r.action.replace(/[._]/g, " ")}</td>
              <td className="text-muted">{r.targetType}</td>
              <td className="max-w-80 text-sm break-words text-muted">{r.details ? JSON.stringify(r.details) : ""}</td>
            </tr>
          ))}
        </Table>
      ) : (
        <EmptyState title="Nothing logged yet" />
      )}
      <Pagination page={page} total={total} pageSize={SIZE} href={(p) => `/admin/audit?page=${p}`} />
    </>
  );
}
