import { notFound } from "next/navigation";
import { cache } from "react";
import { UserError } from "@/lib/errors";
import { getCurrentUser } from "./auth";
import { getSettings } from "./settings";

/** True when this visitor may use the marketplace: it is live, or they are an administrator previewing it. */
export const canSeeMarketplace = cache(async (): Promise<boolean> => {
  if ((await getSettings()).launch.mode === "live") return true;
  return (await getCurrentUser())?.role === "ADMIN";
});

/** Second lock on marketplace pages, behind the proxy. */
export async function requireMarketplace(): Promise<void> {
  if (!(await canSeeMarketplace())) notFound();
}

/** Server actions can be posted to any open URL, so each marketplace action checks for itself. */
export async function assertMarketplaceOpen(): Promise<void> {
  if (!(await canSeeMarketplace())) throw new UserError("The marketplace isn't open yet.");
}
