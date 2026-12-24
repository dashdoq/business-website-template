import { Notice, PageHeader } from "@/components/ui/layout";
import { getT } from "@/i18n/server";
import { requireSeller } from "@/server/auth";
import { ProductEditor } from "../editor";
import { editorOptions } from "../load";

export const metadata = { title: "Add a product" };

export default async function NewProduct() {
  const { seller } = await requireSeller();
  const { t } = await getT();
  if (seller.status !== "ACTIVE") return <Notice tone="bad" title={t("You can't add pieces while your shop is suspended.")} />;
  return (
    <>
      <PageHeader title={t("Add a product")} description={t("You can save a draft at any moment. Only the name is needed for that.")} />
      <ProductEditor {...await editorOptions(seller.id)} />
    </>
  );
}
