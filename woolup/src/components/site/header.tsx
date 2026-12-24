import { Heart, Search, ShoppingBag } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Link } from "@/components/link";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/layout";
import { getT } from "@/i18n/server";
import { getCurrentUser } from "@/server/auth";
import { cartCount } from "@/server/cart";
import { activeCategories, hasDemoData } from "@/server/catalog";
import { canSeeMarketplace } from "@/server/launch";
import { getSettings } from "@/server/settings";
import { AccountMenu } from "./account-menu";
import { MobileMenu, type MenuItem } from "./mobile-menu";

export async function SiteHeader() {
  return (await canSeeMarketplace()) ? <MarketHeader /> : <PrelaunchHeader />;
}

async function PrelaunchHeader() {
  const { t } = await getT();
  const items: MenuItem[] = [
    { href: "/#how-it-works", label: t("How it works") },
    { href: "/#why-join", label: t("Why join") },
    { href: "/#faq", label: t("FAQ") },
  ];
  return (
    <header className="sticky top-0 z-40 bg-ivory/95 backdrop-blur-sm">
      <Container className="flex h-18 items-center justify-between gap-6">
        <Link href="/" className="text-[1.75rem]" aria-label="woolup">
          <Logo />
        </Link>
        <nav aria-label={t("Main")} className="hidden items-center gap-8 md:flex">
          {items.map((item) => (
            <Link key={item.href} href={item.href} className="py-2 font-medium underline-offset-6 hover:underline">
              {item.label}
            </Link>
          ))}
          <ButtonLink href="/#join">{t("Join as a maker")}</ButtonLink>
        </nav>
        <MobileMenu items={[...items, { href: "/#join", label: t("Join as a maker"), strong: true }]} className="md:hidden" />
      </Container>
    </header>
  );
}

async function MarketHeader() {
  const { t } = await getT();
  const [user, count, categories, settings, demo] = await Promise.all([getCurrentUser(), cartCount(), activeCategories(), getSettings(), hasDemoData()]);
  const nav: MenuItem[] = categories.map((c) => ({ href: `/shop?category=${c.slug}`, label: t(c.name) }));
  const accountItems: MenuItem[] = user
    ? [
        ...(user.role === "ADMIN" ? [{ href: "/admin", label: t("Administration") }] : []),
        user.seller ? { href: "/dashboard", label: t("My shop") } : { href: "/sell", label: t("Sell on woolup") },
        { href: "/account/orders", label: t("My orders") },
        { href: "/account/messages", label: t("Messages") },
        { href: "/account/favorites", label: t("Favourites and lists") },
        { href: "/account", label: t("Account settings") },
      ]
    : [
        { href: "/login", label: t("Log in") },
        { href: "/register", label: t("Create an account") },
        { href: "/sell", label: t("Sell on woolup") },
      ];

  return (
    <header className="sticky top-0 z-40 bg-ivory shadow-[0_1px_0_var(--color-line)]">
      {settings.launch.mode === "prelaunch" && (
        <p className="bg-charcoal px-4 py-1.5 text-center text-sm text-ivory">
          {t("Administrator preview. The public still sees the pre-launch page.")}
        </p>
      )}
      {demo && <p className="bg-ochre px-4 py-1.5 text-center text-sm">{t("Demonstration: the makers, products, orders and reviews here are examples.")}</p>}
      <Container className="flex h-18 items-center gap-4 lg:gap-8">
        <MobileMenu items={[...nav, ...accountItems.map((i) => ({ ...i, secondary: true }))]} className="lg:hidden" />
        <Link href="/" className="text-[1.6rem] sm:text-[1.75rem]" aria-label={t("woolup home")}>
          <Logo />
        </Link>
        <form action="/shop" role="search" aria-label={t("Search the whole shop")} className="ml-auto hidden max-w-xl flex-1 md:block lg:ml-0">
          <SearchInput label={t("Search handmade knitwear")} />
        </form>
        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <AccountMenu items={accountItems} name={user?.name} />
          <Link href="/account/favorites" className="hidden size-11 place-items-center rounded-sm hover:bg-cream sm:grid" aria-label={t("Favourites and lists")}>
            <Heart className="size-5.5" strokeWidth={1.6} />
          </Link>
          <Link href="/cart" className="relative grid size-11 place-items-center rounded-sm hover:bg-cream" aria-label={t("Cart, {count} items", { count })}>
            <ShoppingBag className="size-5.5" strokeWidth={1.6} />
            {count > 0 && (
              <span className="absolute top-1 right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-terracotta px-1 text-xs font-bold text-white">{count}</span>
            )}
          </Link>
        </div>
      </Container>
      <Container className="pb-3 md:hidden">
        <form action="/shop" role="search" aria-label={t("Search the whole shop")}>
          <SearchInput label={t("Search handmade knitwear")} />
        </form>
      </Container>
      <nav aria-label={t("Categories")} className="hidden lg:block">
        <Container className="flex min-h-11 flex-wrap items-center gap-x-6 gap-y-1 pb-2.5 text-[0.9375rem] whitespace-nowrap xl:gap-x-7 xl:text-[0.9688rem]">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} className="underline-offset-6 hover:underline">
              {item.label}
            </Link>
          ))}
        </Container>
      </nav>
    </header>
  );
}

const SearchInput = ({ label }: { label: string }) => (
  <div className="relative">
    <input name="q" type="search" aria-label={label} placeholder={label} maxLength={100} className="field pr-12" />
    <button type="submit" aria-label={label} className="absolute inset-y-0 right-0 grid w-12 place-items-center text-charcoal hover:text-terracotta">
      <Search className="size-5" strokeWidth={1.8} />
    </button>
  </div>
);
