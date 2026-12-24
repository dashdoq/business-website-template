import { Link } from "@/components/link";
import { ConfirmButton } from "@/components/ui/action-button";
import { buttonClass } from "@/components/ui/button";
import { TextField } from "@/components/ui/form";
import { PageHeader, Panel } from "@/components/ui/layout";
import { getT } from "@/i18n/server";
import { eraseAccount } from "../actions";

export const metadata = { title: "Privacy and data" };

export default async function PrivacyPage() {
  const { t } = await getT();
  return (
    <>
      <PageHeader title={t("Privacy and data")} description={<>{t("What we store and why is in our")} <Link href="/privacy" className="link">{t("privacy policy")}</Link>.</>} />
      <Panel title={t("Download your data")} description={t("A file with everything we hold about you: your details, orders, messages, reviews and, if you sell, your shop.")}>
        <a href="/api/account/export" download className={buttonClass({ variant: "secondary" })}>{t("Download my data")}</a>
      </Panel>
      <Panel title={t("Delete your account")} description={t("Your profile, lists, messages and shop are erased. Orders stay in our books without your name in the account, because tax law requires it. This can't be undone.")}>
        <ConfirmButton action={eraseAccount} variant="danger" size="md" label={t("Delete my account")} title={t("Delete your account for good?")} body={t("Enter your password to confirm.")} confirmLabel={t("Delete my account")}>
          <TextField name="current" type="password" label={t("Your password")} autoComplete="current-password" />
        </ConfirmButton>
      </Panel>
    </>
  );
}
