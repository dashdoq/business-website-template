import { SimplePage } from "@/components/site/simple-page";
import { getT } from "@/i18n/server";

export const metadata = { title: "Registration removed", robots: { index: false } };

export default async function RemovedPage() {
  const { t } = await getT();
  return <SimplePage title={t("Your registration is removed")} intro={<p>{t("Your details have been deleted. If you change your mind, you're welcome to register again.")}</p>} />;
}
