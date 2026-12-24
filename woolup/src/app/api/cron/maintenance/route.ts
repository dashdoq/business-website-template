import { timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";
import { runMaintenance } from "@/server/maintenance";

export const maxDuration = 300;

/** Call every five to ten minutes with "Authorization: Bearer <CRON_SECRET>". */
async function handle(request: Request) {
  const secret = env().CRON_SECRET;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  if (!secret || given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  return Response.json(await runMaintenance());
}

export { handle as GET, handle as POST };
