import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { catalogues } from "@/i18n/catalogues";
import { I18nProvider } from "@/i18n/client";
import { getT } from "@/i18n/server";
import { env } from "@/lib/env";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  const title = t("woolup: made by hand, loved across Europe");
  const description = t("The European marketplace for handmade knitwear, made by people who love to knit in all 27 EU countries.");
  return {
    metadataBase: new URL(env().APP_URL),
    title: { default: title, template: "%s | woolup" },
    description,
    applicationName: "woolup",
    openGraph: { type: "website", siteName: "woolup", title, description },
    twitter: { card: "summary_large_image" },
  };
}

export const viewport: Viewport = { themeColor: "#f9f4ea" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { locale, t } = await getT();
  return (
    <html lang={locale}>
      <body>
        <a href="#content" className="sr-only z-50 bg-charcoal px-4 py-3 text-ivory focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
          {t("Skip to content")}
        </a>
        <I18nProvider locale={locale} catalogue={catalogues[locale]}>
          {children}
        </I18nProvider>
      </body>
    </html>
  );
}
