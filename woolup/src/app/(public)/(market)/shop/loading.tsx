import { Container } from "@/components/ui/layout";
import { Loading, Skeleton } from "@/components/ui/skeleton";
import { getT } from "@/i18n/server";

export default async function LoadingShop() {
  const { t } = await getT();
  return (
    <Container className="py-10 md:py-14">
      <Loading label={t("Loading…")}>
        <Skeleton className="h-13 w-80 max-w-full" />
        <div className="mt-9 grid gap-x-12 lg:grid-cols-[15rem_minmax(0,1fr)]">
          <Skeleton className="hidden h-120 lg:block" />
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3">{Array.from({ length: 9 }, (_, i) => <Skeleton key={i} className="aspect-4/5" />)}</div>
        </div>
      </Loading>
    </Container>
  );
}
