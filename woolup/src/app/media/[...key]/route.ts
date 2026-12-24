import { getCurrentUser } from "@/server/auth";
import { getObject, isValidKey, keyOwner } from "@/server/storage";

/** Serves stored images. Private ones are for their owner and administrators only. */
export async function GET(_request: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const key = (await params).key.join("/");
  if (!isValidKey(key)) return new Response("Not found", { status: 404 });

  const isPrivate = key.startsWith("private/");
  if (isPrivate) {
    const user = await getCurrentUser();
    if (user?.role !== "ADMIN" && user?.seller?.id !== keyOwner(key)) return new Response("Not found", { status: 404 });
  }
  const body = await getObject(key);
  if (!body) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(body), {
    headers: {
      "content-type": "image/webp",
      // Keys contain a random id and are never reused, so public images can be cached forever.
      "cache-control": isPrivate ? "private, no-store" : "public, max-age=31536000, immutable",
      "content-security-policy": "default-src 'none'",
    },
  });
}
