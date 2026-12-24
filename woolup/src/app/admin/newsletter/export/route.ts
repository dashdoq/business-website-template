import { audit } from "@/server/audit";
import { getCurrentUser } from "@/server/auth";
import { newsletterCsv } from "@/server/newsletter";

export async function GET() {
  const user = await getCurrentUser();
  if (user?.role !== "ADMIN") return new Response("Not found", { status: 404 });
  await audit({ actorId: user.id, action: "newsletter.exported" });
  return new Response(await newsletterCsv(), {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="woolup-newsletter-${new Date().toISOString().slice(0, 10)}.csv"`, "cache-control": "private, no-store" },
  });
}
