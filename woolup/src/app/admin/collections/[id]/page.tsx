import { notFound } from "next/navigation";
import { Link } from "@/components/link";
import { ActionButton, ConfirmButton } from "@/components/ui/action-button";
import { ActionForm, CheckboxField, SubmitButton, TextArea, TextField } from "@/components/ui/form";
import { PageHeader, Panel, Table } from "@/components/ui/layout";
import { PRODUCT_STATUS } from "@/lib/labels";
import { db } from "@/server/db";
import { addToCollection, deleteCollection, removeFromCollection, saveCollection } from "../../actions";

export const metadata = { title: "Collection" };

export default async function EditCollection({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const collection = id === "new" ? null : await db.collection.findUnique({ where: { id }, include: { products: { orderBy: { position: "asc" }, include: { product: { include: { seller: true } } } } } });
  if (!collection && id !== "new") notFound();
  return (
    <>
      <Link href="/admin/collections" className="link">All collections</Link>
      <PageHeader className="mt-5" title={collection?.title ?? "New collection"} />
      <ActionForm action={saveCollection} className="max-w-xl">
        <input type="hidden" name="id" value={collection?.id ?? ""} />
        <TextField name="title" label="Title" defaultValue={collection?.title} />
        <TextArea name="description" label="Description" optional rows={2} defaultValue={collection?.description ?? ""} />
        <TextField name="position" type="number" min={0} label="Position" defaultValue={collection?.position ?? 10} hint="Lower numbers come first." />
        <CheckboxField name="active" label="Show this collection" defaultChecked={collection?.active ?? false} />
        <SubmitButton>Save collection</SubmitButton>
      </ActionForm>
      {collection && (
        <>
          <Panel title="Pieces" className="mt-11">
            <ActionForm action={addToCollection} resetOnSuccess className="max-w-xl space-y-4">
              <input type="hidden" name="id" value={collection.id} />
              <TextField name="product" label="Add a piece" hint="Open the piece on the marketplace, copy its web address and paste it here." />
              <SubmitButton variant="secondary">Add piece</SubmitButton>
            </ActionForm>
            {collection.products.length > 0 && (
              <Table className="mt-7" head={["Piece", "Status", ""]}>
                {collection.products.map(({ product: p }) => (
                  <tr key={p.id}>
                    <td><Link href={`/product/${p.slug}`} className="link">{p.title}</Link>, {p.seller.shopName}</td>
                    <td>{PRODUCT_STATUS[p.status]!.label}{!p.inStock && ", sold out"}</td>
                    <td className="text-right"><ActionButton action={removeFromCollection} fields={{ collectionId: collection.id, productId: p.id }} variant="secondary" size="sm">Take out</ActionButton></td>
                  </tr>
                ))}
              </Table>
            )}
          </Panel>
          <Panel><ConfirmButton action={deleteCollection} fields={{ id: collection.id }} variant="danger" size="md" label="Delete collection" title={`Delete “${collection.title}”?`} body="The pieces themselves stay for sale." confirmLabel="Delete" /></Panel>
        </>
      )}
    </>
  );
}
