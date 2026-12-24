import { SimplePage } from "@/components/site/simple-page";
import { ActionForm, SubmitButton, TextField } from "@/components/ui/form";
import { getT } from "@/i18n/server";
import { chooseNewPassword } from "../actions";

export const metadata = { title: "Choose a new password", robots: { index: false }, referrer: "no-referrer" };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { t } = await getT();
  return (
    <SimplePage title={t("Choose a new password")} intro={<p>{t("You'll be logged out on your other devices.")}</p>} className="max-w-md">
      <ActionForm action={chooseNewPassword}>
        <input type="hidden" name="token" value={String((await searchParams).token ?? "")} />
        <TextField name="password" type="password" label={t("New password")} hint={t("At least 10 characters. A few unrelated words work well.")} autoComplete="new-password" required />
        <SubmitButton>{t("Save new password")}</SubmitButton>
      </ActionForm>
    </SimplePage>
  );
}
