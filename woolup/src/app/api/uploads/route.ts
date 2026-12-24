import { translatorFor } from "@/i18n/server";
import { UserError } from "@/lib/errors";
import { getCurrentUser } from "@/server/auth";
import { limitBy } from "@/server/rate-limit";
import { MAX_UPLOAD_BYTES, mediaUrl, storeImage } from "@/server/storage";

/** Receives one photo from a maker. Everything is re-encoded before it is stored. */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  const { t } = translatorFor(user?.locale ?? "en");
  const mayUpload = user && (user.role === "ADMIN" || user.seller?.status === "ACTIVE");
  if (!mayUpload) return Response.json({ error: t("Log in to your shop to add photos.") }, { status: 401 });
  // Without a length we'd have to read the whole body into memory to find out.
  if (!(Number(request.headers.get("content-length")) <= MAX_UPLOAD_BYTES + 100_000) || !request.headers.has("content-length")) {
    return Response.json({ error: t("This photo is larger than 12 MB. Choose a smaller one.") }, { status: 413 });
  }
  try {
    await limitBy("upload", user.id, { limit: 200, seconds: 3600 });
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) throw new UserError("Choose a photo first.");
    const visibility = form.get("visibility") === "private" ? "private" : "public";
    // Homepage and collection pictures belong to the site, not to anyone's shop.
    const ownerId = form.get("scope") === "site" && user.role === "ADMIN" ? "site" : user.seller?.id;
    if (!ownerId) throw new UserError("Log in to your shop to add photos.");
    const image = await storeImage(Buffer.from(await file.arrayBuffer()), { ownerId, visibility });
    return Response.json({ ...image, url: mediaUrl(image.key) });
  } catch (error) {
    if (error instanceof UserError) return Response.json({ error: t(error.message, error.vars) }, { status: 400 });
    console.error("[upload]", error);
    return Response.json({ error: t("The upload failed. Try again in a moment.") }, { status: 500 });
  }
}
