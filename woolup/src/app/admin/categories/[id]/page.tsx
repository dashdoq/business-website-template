import { notFound } from "next/navigation";
import { Link } from "@/components/link";
import { ConfirmButton } from "@/components/ui/action-button";
import { ActionForm, CheckboxField, SubmitButton, TextArea, TextField } from "@/components/ui/form";
import { PageHeader, Panel } from "@/components/ui/layout";
import { PhotoField } from "@/components/ui/photo-field";
import { db } from "@/server/db";
import { deleteCategory, saveCategory } from "../../actions";

export const metadata = { title: "Category" };

export default async function EditCategory({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const category = id === "new" ? null : await db.category.findUnique({ where: { id } });
  if (!category && id !== "new") notFound();
  return (
    <>
      <Link href="/admin/categories" className="link">All categories</Link>
      <PageHeader className="mt-5" title={category?.name ?? "New category"} />
      <ActionForm action={saveCategory} className="max-w-xl">
        <input type="hidden" name="id" value={category?.id ?? ""} />
        <TextField name="name" label="Name" defaultValue={category?.name} hint={category ? "The web address of the category stays the same." : undefined} />
        <TextArea name="description" label="Description" optional rows={2} defaultValue={category?.description ?? ""} hint="Shown at the top of the category and to search engines." />
        <TextField name="position" type="number" min={0} label="Position" defaultValue={category?.position ?? 100} hint="Lower numbers come first." />
        <PhotoField name="imageUrl" label="Picture" scope="site" defaultValue={category?.imageUrl} hint="Without one, the homepage shows a popular piece from this category." />
        <CheckboxField name="active" label="Show this category" defaultChecked={category?.active ?? true} />
        <SubmitButton>Save category</SubmitButton>
      </ActionForm>
      {category && (
        <Panel className="mt-11"><ConfirmButton action={deleteCategory} fields={{ id: category.id }} variant="danger" size="md" label="Delete category" title={`Delete ${category.name}?`} body="Only possible while no pieces use it." confirmLabel="Delete" /></Panel>
      )}
    </>
  );
}
