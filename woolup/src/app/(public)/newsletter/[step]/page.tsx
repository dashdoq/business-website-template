import { notFound } from "next/navigation";
import { SimplePage } from "@/components/site/simple-page";
import { ActionButton } from "@/components/ui/action-button";
import { getT } from "@/i18n/server";
import { findPending } from "@/server/newsletter";
import { confirmNewsletter, unsubscribeNewsletter } from "../actions";

export const metadata = { title: "Newsletter", robots: { index: false }, referrer: "no-referrer" };

type Props = { params: Promise<{ step: string }>; searchParams: Promise<Record<string, string | undefined>> };

export default async function NewsletterPage({ params, searchParams }: Props) {
  const { t } = await getT();
  const { step } = await params;
  const { token = "", id = "", key = "" } = await searchParams;

  if (step === "confirm") {
    if (!token || !(await findPending(token))) {
      return <SimplePage title={t("This link doesn't work anymore")} intro={<p>{t("You may have confirmed already. If not, subscribe again at the bottom of any page.")}</p>} />;
    }
    return (
      <SimplePage title={t("Confirm your subscription")} intro={<p>{t("About one letter a month with new pieces and the people who made them.")}</p>}>
        <ActionButton action={confirmNewsletter} fields={{ token }}>{t("Yes, subscribe me")}</ActionButton>
      </SimplePage>
    );
  }
  if (step === "done") return <SimplePage title={t("You're subscribed")} intro={<p>{t("The next letter will find its way to you.")}</p>} />;
  if (step === "unsubscribe") {
    return (
      <SimplePage title={t("Unsubscribe")} intro={<p>{t("We'll take your address off our newsletter list. If you have an account or a registration, that stays.")}</p>}>
        <ActionButton action={unsubscribeNewsletter} fields={{ id, key }}>{t("Unsubscribe")}</ActionButton>
      </SimplePage>
    );
  }
  notFound();
}
