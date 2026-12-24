import type { NextRequest } from "next/server";
import { audit } from "@/server/audit";
import { getCurrentUser } from "@/server/auth";
import { exportCsv } from "@/server/preregistration";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (user?.role !== "ADMIN") return new Response("Not found", { status: 404 });
  const { q, status, country } = Object.fromEntries(request.nextUrl.searchParams) as Record<string, string | undefined>;
  // Exports leave the system, so keep a record of who made one.
  await audit({ actorId: user.id, action: "preregistration.exported", details: { filtered: !!(q || status || country) } });
  return new Response(await exportCsv({ q, status, country }), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="woolup-registrations-${new Date().toISOString().slice(0, 10)}.csv"`,
      "cache-control": "private, no-store",
    },
  });
}
