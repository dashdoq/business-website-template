import { WorkspaceSkeleton } from "@/components/ui/skeleton";
import { getT } from "@/i18n/server";

export default async function LoadingPage() {
  const { t } = await getT();
  return <WorkspaceSkeleton label={t("Loading…")} />;
}
