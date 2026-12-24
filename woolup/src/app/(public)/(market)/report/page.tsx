import { notFound } from "next/navigation";
import { SimplePage } from "@/components/site/simple-page";
import { ActionForm, SelectField, SubmitButton, TextArea, TextField } from "@/components/ui/form";
import { getT } from "@/i18n/server";
import { REPORT_REASONS } from "@/lib/labels";
import { getCurrentUser } from "@/server/auth";
import { db } from "@/server/db";
import { reportContent } from "../actions";

export const metadata = { title: "Report something", robots: { index: false } };

async function describe(type: string | undefined, id: string) {
  if (type === "PRODUCT") return (await db.product.findUnique({ where: { id }, select: { title: true } }))?.title;
  if (type === "SELLER") return (await db.sellerProfile.findUnique({ where: { id }, select: { shopName: true } }))?.shopName;
  if (type === "REVIEW") return (await db.review.findUnique({ where: { id }, select: { body: true } }))?.body.slice(0, 120);
}

export default async function ReportPage({ searchParams }: { searchParams: Promise<{ type?: string; id?: string }> }) {
  const { t } = await getT();
  const { type, id = "" } = await searchParams;
  const subject = await describe(type, id);
  if (!subject || !type) notFound();
  const user = await getCurrentUser();
  return (
    <SimplePage title={t("Report something")} intro={<p>{t("You're reporting “{subject}”. A person on our team looks at every report and tells you what we decided. The maker doesn't see who reported it.", { subject })}</p>}>
      <ActionForm action={reportContent} resetOnSuccess>
        <input type="hidden" name="targetType" value={type} />
        <input type="hidden" name="targetId" value={id} />
        <SelectField name="reason" label={t("What is wrong?")} placeholder={t("Choose a reason")} options={REPORT_REASONS.map((r) => ({ value: r.value, label: t(r.label) }))} />
        <TextArea name="details" label={t("Explain it in a few sentences")} hint={t("If you believe it is illegal, say why and mention the law if you know it.")} maxLength={3000} />
        <TextField name="email" type="email" label={t("Your email address")} defaultValue={user?.email} autoComplete="email" />
        <SubmitButton>{t("Send report")}</SubmitButton>
      </ActionForm>
    </SimplePage>
  );
}
