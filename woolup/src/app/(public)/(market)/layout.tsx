import type { ReactNode } from "react";
import { requireMarketplace } from "@/server/launch";

export default async function MarketLayout({ children }: { children: ReactNode }) {
  await requireMarketplace();
  return children;
}
