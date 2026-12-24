import { getCurrentUser } from "@/server/auth";
import { exportPersonalData } from "@/server/privacy";
import { consume } from "@/server/rate-limit";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new Response("Log in first", { status: 401 });
  if (!(await consume(`export:${user.id}`, 5, 3600))) return new Response("Too many downloads. Try again in an hour.", { status: 429 });
  return new Response(JSON.stringify(await exportPersonalData(user.id), null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": 'attachment; filename="woolup-my-data.json"',
      "cache-control": "private, no-store",
    },
  });
}
