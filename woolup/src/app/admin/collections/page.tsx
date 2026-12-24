import { Link } from "@/components/link";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState, PageHeader, Status, Table } from "@/components/ui/layout";
import { db } from "@/server/db";

export const metadata = { title: "Collections" };

export default async function Collections() {
  const collections = await db.collection.findMany({ orderBy: { position: "asc" }, include: { _count: { select: { products: true } } } });
  return (
    <>
      <PageHeader title="Collections" description="Hand-picked selections for a season or a theme. The first two visible ones appear on the homepage." actions={<ButtonLink href="/admin/collections/new">Add collection</ButtonLink>} />
      {collections.length ? (
        <Table head={["Title", "Pieces", "Position", "Visible"]}>
          {collections.map((c) => (
            <tr key={c.id}>
              <td><Link href={`/admin/collections/${c.id}`} className="link font-semibold">{c.title}</Link></td>
              <td>{c._count.products}</td>
              <td>{c.position}</td>
              <td><Status tone={c.active ? "good" : "neutral"}>{c.active ? "Yes" : "Hidden"}</Status></td>
            </tr>
          ))}
        </Table>
      ) : (
        <EmptyState title="No collections yet">Gather a few pieces that belong together, like gifts under €40 or everything for a first winter.</EmptyState>
      )}
    </>
  );
}
