import { Star } from "lucide-react";
import { getT } from "@/i18n/server";
import { cn } from "@/lib/cn";

export async function Stars({ value, count, className }: { value: number; count?: number; className?: string }) {
  const { t, tn, locale } = await getT();
  const rounded = value.toLocaleString(locale, { maximumFractionDigits: 1 });
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span role="img" aria-label={t("{rating} out of 5", { rating: rounded })} className="inline-flex">
        {[1, 2, 3, 4, 5].map((n) => (
          <Star key={n} className={cn("size-4.5", n <= Math.round(value) ? "fill-ochre text-ochre" : "text-beige")} strokeWidth={1.5} />
        ))}
      </span>
      {count !== undefined && <span className="text-[0.9375rem]">{tn(count, { one: "{value} from {count} review", other: "{value} from {count} reviews" }, { value: rounded })}</span>}
    </span>
  );
}
