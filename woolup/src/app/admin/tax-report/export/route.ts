import type { NextRequest } from "next/server";
import { audit } from "@/server/audit";
import { getCurrentUser } from "@/server/auth";
import { dac7Csv } from "@/server/dac7";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (user?.role !== "ADMIN") return new Response("Not found", { status: 404 });
  const year = Number(request.nextUrl.searchParams.get("year"));
  if (!Number.isInteger(year) || year < 2023 || year > 2100) return new Response("Choose a year", { status: 400 });
  await audit({ actorId: user.id, action: "tax_report.exported", details: { year } });
  return new Response(await dac7Csv(year), {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="woolup-dac7-${year}.csv"`, "cache-control": "private, no-store" },
  });
}
