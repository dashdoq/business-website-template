import type { Metadata } from "next";
import { MarketHome } from "@/components/home/market-home";
import { Landing } from "@/components/landing/landing";
import { alternates, getT } from "@/i18n/server";
import { canSeeMarketplace } from "@/server/launch";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  if (await canSeeMarketplace()) return { alternates: await alternates("/") };
  return {
    title: { absolute: t("Sell your hand-knitted work across Europe | woolup") },
    description: t("Register as a founding maker. woolup is a new marketplace for handmade knitwear from all 27 EU countries. Free to join."),
    alternates: await alternates("/"),
  };
}

export default async function HomePage() {
  return (await canSeeMarketplace()) ? <MarketHome /> : <Landing />;
}
