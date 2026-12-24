import { Link } from "@/components/link";
import { getT } from "@/i18n/server";
import { buttonClass } from "./button";

export const PAGE_SIZE = 24;
export const readPage = (value: unknown) => Math.min(Math.max(1, Number.parseInt(String(value ?? "1"), 10) || 1), 1000);

export async function Pagination({ page, total, pageSize = PAGE_SIZE, href }: { page: number; total: number; pageSize?: number; href: (page: number) => string }) {
  const { t } = await getT();
  const pages = Math.ceil(total / pageSize);
  if (pages <= 1) return null;
  return (
    <nav aria-label={t("Pages")} className="mt-12 flex items-center justify-center gap-5">
      {page > 1 && (
        <Link href={href(page - 1)} rel="prev" className={buttonClass({ variant: "secondary" })}>
          {t("Previous")}
        </Link>
      )}
      <span className="text-muted">{t("Page {page} of {pages}", { page, pages })}</span>
      {page < pages && (
        <Link href={href(page + 1)} rel="next" className={buttonClass({ variant: "secondary" })}>
          {t("Next")}
        </Link>
      )}
    </nav>
  );
}
