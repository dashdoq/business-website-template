import { Logo } from "@/components/brand/logo";
import { Link } from "@/components/link";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/layout";
import { getT } from "@/i18n/server";

export const metadata = { title: "Page not found", robots: { index: false } };

export default async function NotFound() {
  const { t } = await getT();
  return (
    <main id="content">
      <Container className="py-8">
        <Link href="/" className="text-[1.75rem]" aria-label="woolup">
          <Logo />
        </Link>
        <div className="max-w-xl py-24">
          <h1 className="text-title">{t("We dropped a stitch")}</h1>
          <p className="mt-4 text-lg text-muted">{t("This page doesn't exist, or it isn't available anymore. The piece may have been sold or the link may be mistyped.")}</p>
          <ButtonLink href="/" className="mt-8">{t("Go to the homepage")}</ButtonLink>
        </div>
      </Container>
    </main>
  );
}
