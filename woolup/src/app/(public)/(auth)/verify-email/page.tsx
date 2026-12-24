import { SimplePage } from "@/components/site/simple-page";
import { ActionButton } from "@/components/ui/action-button";
import { getT } from "@/i18n/server";
import { confirmEmail } from "../actions";

export const metadata = { title: "Confirm your email address", robots: { index: false }, referrer: "no-referrer" };

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { t } = await getT();
  return (
    <SimplePage title={t("Confirm your email address")} intro={<p>{t("One click and we know this address is yours.")}</p>}>
      <ActionButton action={confirmEmail} fields={{ token: String((await searchParams).token ?? "") }}>
        {t("Confirm my email address")}
      </ActionButton>
    </SimplePage>
  );
}
