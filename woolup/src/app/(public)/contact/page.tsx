import type { Metadata } from "next";
import { Honeypot } from "@/components/site/honeypot";
import { SimplePage } from "@/components/site/simple-page";
import { ActionForm, SubmitButton, TextArea, TextField } from "@/components/ui/form";
import { getT } from "@/i18n/server";
import { getCurrentUser } from "@/server/auth";
import { createFormToken } from "@/server/spam";
import { sendContactMessage } from "./actions";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Contact") };
}

export default async function ContactPage() {
  const { t } = await getT();
  const user = await getCurrentUser();
  return (
    <SimplePage title={t("Write to us")} intro={<p>{t("Questions, ideas or something that doesn't work: a person reads every message.")}</p>}>
      <ActionForm action={sendContactMessage} resetOnSuccess>
        <TextField name="name" label={t("Your name")} autoComplete="name" defaultValue={user?.name} required />
        <TextField name="email" type="email" label={t("Email address")} autoComplete="email" defaultValue={user?.email} required />
        <TextArea name="message" label={t("Message")} rows={7} maxLength={4000} required />
        <Honeypot token={createFormToken()} />
        <SubmitButton>{t("Send message")}</SubmitButton>
      </ActionForm>
    </SimplePage>
  );
}
