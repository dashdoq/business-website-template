import { Link } from "@/components/link";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader, Status, Table } from "@/components/ui/layout";
import { db } from "@/server/db";

export const metadata = { title: "Categories" };

export default async function Categories() {
  const categories = await db.category.findMany({ orderBy: { position: "asc" }, include: { _count: { select: { products: { where: { status: "PUBLISHED" } } } } } });
  return (
    <>
      <PageHeader title="Categories" description="Shown in the menu and on the homepage, in this order." actions={<ButtonLink href="/admin/categories/new">Add category</ButtonLink>} />
      <Table head={["Name", "Position", "For sale", "Visible"]}>
        {categories.map((c) => (
          <tr key={c.id}>
            <td><Link href={`/admin/categories/${c.id}`} className="link font-semibold">{c.name}</Link></td>
            <td>{c.position}</td>
            <td>{c._count.products}</td>
            <td><Status tone={c.active ? "good" : "neutral"}>{c.active ? "Yes" : "Hidden"}</Status></td>
          </tr>
        ))}
      </Table>
    </>
  );
}
