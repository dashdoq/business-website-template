import { Link } from "@/components/link";
import { cn } from "@/lib/cn";

export const PeriodPicker = ({ value, href, label, names }: { value: number; href: string; label: string; names: Record<number, string> }) => (
  <nav aria-label={label} className="mb-7 flex flex-wrap gap-2">
    {Object.entries(names).map(([days, name]) => {
      const active = Number(days) === value;
      return (
        <Link key={days} href={`${href}?days=${days}`} scroll={false} aria-current={active ? "true" : undefined} className={cn("flex min-h-10 items-center rounded-sm border px-4", active ? "border-moss bg-moss text-white" : "border-[#a4937a] bg-white hover:border-charcoal")}>
          {name}
        </Link>
      );
    })}
  </nav>
);
