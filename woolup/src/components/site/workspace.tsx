import type { ReactNode } from "react";
import { logout } from "@/app/(public)/(auth)/actions";
import { Logo } from "@/components/brand/logo";
import { Link } from "@/components/link";
import { ActionButton } from "@/components/ui/action-button";
import { Container } from "@/components/ui/layout";
import { SideNav, type NavGroup } from "@/components/ui/side-nav";
import { getT } from "@/i18n/server";

/** The working side of the site: quieter header, navigation beside the content. */
export async function Workspace({ name, label, groups, link, children }: { name: string; label: string; groups: NavGroup[]; link?: { href: string; label: string }; children: ReactNode }) {
  const { t } = await getT();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-line">
        <Container className="flex min-h-16 flex-wrap items-center justify-between gap-x-6 py-2">
          <div className="flex items-baseline gap-4">
            <Link href="/" className="text-2xl" aria-label={t("woolup home")}>
              <Logo />
            </Link>
            <span className="hidden text-muted sm:inline">{name}</span>
          </div>
          <div className="flex items-center gap-5">
            {link && <Link href={link.href} className="link">{link.label}</Link>}
            <ActionButton action={logout} variant="quiet" size="sm">{t("Log out")}</ActionButton>
          </div>
        </Container>
      </header>
      <Container className="grid flex-1 content-start gap-x-14 gap-y-7 py-7 lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:py-11">
        <SideNav label={label} groups={groups} />
        <main id="content" className="min-w-0">{children}</main>
      </Container>
    </div>
  );
}
