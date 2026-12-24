"use client";

import { Heart } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { toggleFavorite } from "@/app/(public)/(market)/actions";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/cn";

export function FavoriteButton({ productId, saved, title, className, withLabel }: { productId: string; saved: boolean; title: string; className?: string; withLabel?: boolean }) {
  const { t, path } = useT();
  const router = useRouter();
  const pathname = usePathname();
  const [optimistic, setOptimistic] = useOptimistic(saved);
  const [, startTransition] = useTransition();

  const toggle = () =>
    startTransition(async () => {
      setOptimistic(!optimistic);
      const result = await toggleFavorite(productId, !optimistic);
      if (result === "login") router.push(path(`/login?next=${encodeURIComponent(pathname)}`));
    });

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={optimistic}
      aria-label={withLabel ? undefined : t("Save {title}", { title })}
      className={cn(
        withLabel
          ? "inline-flex min-h-11 items-center gap-2 font-semibold underline-offset-4 hover:underline"
          : "grid size-11 place-items-center rounded-full bg-ivory/90 transition-colors hover:bg-white",
        className,
      )}
    >
      <Heart className={cn("size-5", optimistic && "fill-terracotta text-terracotta")} strokeWidth={1.7} />
      {withLabel && (optimistic ? t("Saved") : t("Save to favourites"))}
    </button>
  );
}
