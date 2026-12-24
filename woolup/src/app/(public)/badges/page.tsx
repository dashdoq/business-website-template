import type { Metadata } from "next";
import { BadgePatch } from "@/components/brand/badge";
import { Container } from "@/components/ui/layout";
import { alternates, getT } from "@/i18n/server";
import { BADGES, BADGE_ORDER, ruleVars } from "@/lib/badges";
import { getSettings } from "@/server/settings";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("What the badges mean"), alternates: await alternates("/badges") };
}

export default async function BadgesPage() {
  const { t } = await getT();
  const { badges } = await getSettings();
  return (
    <Container className="pt-9 pb-24 md:pt-13">
      <h1 className="text-title">{t("What the badges mean")}</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted">{t("Badges tell you something true about a maker. Nobody can buy one, and each has a clear rule.")}</p>
      <ul className="mt-14 space-y-14">
        {[...BADGE_ORDER].reverse().map((type) => (
          <li key={type} className="grid items-center gap-x-12 gap-y-5 sm:grid-cols-[11rem_1fr]">
            <BadgePatch type={type} />
            <div className="max-w-xl">
              <h2 className="text-heading">{t(BADGES[type].name)}</h2>
              <p className="mt-2">{t(BADGES[type].meaning)}</p>
              <p className="mt-2 text-muted">{t("How to get it")}: {t(BADGES[type].rule, ruleVars(badges))}</p>
            </div>
          </li>
        ))}
      </ul>
    </Container>
  );
}
