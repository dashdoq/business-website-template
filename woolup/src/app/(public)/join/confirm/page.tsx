import type { Metadata } from "next";
import { BadgePatch } from "@/components/brand/badge";
import { SimplePage } from "@/components/site/simple-page";
import { ActionButton } from "@/components/ui/action-button";
import { ButtonLink } from "@/components/ui/button";
import { getT } from "@/i18n/server";
import { hashToken } from "@/server/crypto";
import { db } from "@/server/db";
import { confirmRegistration } from "./actions";

export const metadata: Metadata = { title: "Confirm your registration", robots: { index: false }, referrer: "no-referrer" };

export default async function ConfirmPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { t } = await getT();
  const token = String((await searchParams).token ?? "");
  const registration = token ? await db.preRegistration.findUnique({ where: { confirmTokenHash: hashToken(token) } }) : null;

  if (!registration) {
    return (
      <SimplePage title={t("This link doesn't work anymore")} intro={<p>{t("It may have expired or been replaced by a newer one. Register again with the same address and we'll send you a fresh link.")}</p>}>
        <ButtonLink href="/#join">{t("Register again")}</ButtonLink>
      </SimplePage>
    );
  }

  if (registration.status !== "PENDING") {
    return (
      <SimplePage title={t("You're a founding maker, {name}", { name: registration.firstName })} intro={<p>{t("Your place is saved. We'll email you a personal invitation when it's time to set up your shop.")}</p>}>
        <BadgePatch type="FOUNDING_MAKER" className="-rotate-3" />
      </SimplePage>
    );
  }

  // A button rather than confirming on load: mail scanners open links on their own.
  return (
    <SimplePage title={t("One click and you're in, {name}", { name: registration.firstName })} intro={<p>{t("Confirm that you want to join woolup as a founding maker.")}</p>}>
      <ActionButton action={confirmRegistration} fields={{ token }} size="lg">
        {t("Confirm my registration")}
      </ActionButton>
    </SimplePage>
  );
}
