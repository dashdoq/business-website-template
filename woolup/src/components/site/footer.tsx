import { Logo } from "@/components/brand/logo";
import { Link } from "@/components/link";
import { NewsletterForm } from "@/components/site/newsletter-form";
import { Container } from "@/components/ui/layout";
import { LOCALES, enabledLocales, withLocale } from "@/i18n/config";
import { getRequestPath, getT } from "@/i18n/server";
import { canSeeMarketplace } from "@/server/launch";
import { createFormToken } from "@/server/spam";

export async function SiteFooter() {
  const { t, locale } = await getT();
  const market = await canSeeMarketplace();
  const path = (await getRequestPath()).split("?")[0]!;
  const locales = LOCALES.filter((l) => enabledLocales().includes(l.code));

  const groups: { title: string; links: [string, string][] }[] = [
    ...(market
      ? [
          { title: t("Buy"), links: [["/shop", t("All pieces")], ["/makers", t("Meet the makers")], ["/account/orders", t("Track an order")], ["/withdrawal", t("Returns and withdrawal")]] as [string, string][] },
          { title: t("Sell"), links: [["/sell", t("Open a shop")], ["/badges", t("Maker badges")], ["/seller-terms", t("Maker terms")]] as [string, string][] },
        ]
      : [{ title: t("For makers"), links: [["/#how-it-works", t("How it works")], ["/#why-join", t("Why join")], ["/#join", t("Join as a maker")]] as [string, string][] }]),
    { title: t("woolup"), links: [["/contact", t("Contact")], ["/legal-notice", t("Legal notice")], ["/terms", t("Terms of use")], ["/privacy", t("Privacy policy")], ["/cookies", t("Cookies")]] },
  ];

  return (
    <footer className="mt-24 bg-charcoal text-ivory">
      <div className="stitch-row text-terracotta" aria-hidden />
      <Container className="grid gap-12 py-16 md:grid-cols-12">
        <div className="md:col-span-5">
          <Logo className="text-4xl" />
          <p className="mt-4 max-w-xs font-serif text-xl leading-snug">{t("Made by hand. Loved across Europe.")}</p>
          {market && (
            <div className="mt-9 max-w-sm">
              <NewsletterForm formToken={createFormToken()} />
            </div>
          )}
        </div>
        {groups.map((group) => (
          <nav key={group.title} aria-label={group.title} className="md:col-span-2">
            <h2 className="font-sans text-base font-bold">{group.title}</h2>
            <ul className="mt-3 space-y-1">
              {group.links.map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="inline-block py-1 text-ivory/85 underline-offset-4 hover:text-white hover:underline">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </Container>
      <Container>
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-ivory/15 py-6 text-[0.9375rem] text-ivory/75">
        <p>© {new Date().getFullYear()} woolup</p>
        {locales.length > 1 && (
          <ul className="flex flex-wrap gap-x-4 gap-y-2" aria-label={t("Language")}>
            {locales.map((l) => (
              <li key={l.code}>
                <a href={withLocale(l.code, path)} hrefLang={l.code} lang={l.code} aria-current={l.code === locale || undefined} className="hover:underline aria-[current]:font-bold">
                  {l.name}
                </a>
              </li>
            ))}
          </ul>
        )}
        </div>
      </Container>
    </footer>
  );
}
