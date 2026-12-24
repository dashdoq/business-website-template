import { redirect } from "next/navigation";
import { getT } from "@/i18n/server";
import { isLive } from "@/server/settings";

/** Short address for posters and social media. */
export default async function JoinPage() {
  const { path } = await getT();
  redirect(path((await isLive()) ? "/sell" : "/#join"));
}
