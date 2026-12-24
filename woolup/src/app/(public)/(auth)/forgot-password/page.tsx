import { SimplePage } from "@/components/site/simple-page";
import { ActionForm, SubmitButton, TextField } from "@/components/ui/form";
import { getT } from "@/i18n/server";
import { forgotPassword } from "../actions";

export const metadata = { title: "Forgot your password?", robots: { index: false } };

export default async function ForgotPasswordPage() {
  const { t } = await getT();
  return (
    <SimplePage title={t("Forgot your password?")} intro={<p>{t("Enter your email address and we'll send you a link to choose a new one.")}</p>} className="max-w-md">
      <ActionForm action={forgotPassword}>
        <TextField name="email" type="email" label={t("Email address")} autoComplete="email" required />
        <SubmitButton>{t("Send me a link")}</SubmitButton>
      </ActionForm>
    </SimplePage>
  );
}
