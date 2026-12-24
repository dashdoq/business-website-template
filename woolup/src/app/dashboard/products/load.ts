import { getT } from "@/i18n/server";
import { activeCategories } from "@/server/catalog";
import { db } from "@/server/db";
import { MAX_PHOTOS } from "@/server/products";

/** What the editor needs besides the piece itself. */
export async function editorOptions(sellerId: string) {
  const { t } = await getT();
  const [categories, profiles] = await Promise.all([activeCategories(), db.shippingProfile.findMany({ where: { sellerId }, orderBy: { createdAt: "asc" } })]);
  return {
    categories: categories.map((c) => ({ value: c.id, label: t(c.name) })),
    babyCategoryId: categories.find((c) => c.slug === "baby")?.id,
    shippingProfiles: profiles.map((p) => ({ value: p.id, label: p.name })),
    maxPhotos: MAX_PHOTOS,
  };
}
