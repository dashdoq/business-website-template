import type { ReactNode } from "react";
import { Link } from "@/components/link";

export function Figures({ items }: { items: { label: string; value: ReactNode; note?: ReactNode; href?: string }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-8 gap-y-7 border-y border-line py-7 md:grid-cols-4">
      {items.map((i) => (
        <div key={i.label} className="flex flex-col">
          <dt className="text-muted">{i.href ? <Link href={i.href} className="link">{i.label}</Link> : i.label}</dt>
          <dd className="mt-1 text-[1.75rem] leading-tight font-semibold">{i.value}</dd>
          {i.note && <dd className="mt-1 text-[0.9375rem] text-muted">{i.note}</dd>}
        </div>
      ))}
    </dl>
  );
}

/** Ranked amounts, largest first; the number is printed, so the bar only helps comparing. */
export function RankedBars({ title, items, empty }: { title: string; items: { label: string; value: number; shown?: string }[]; empty: string }) {
  const top = Math.max(...items.map((i) => i.value), 1);
  return (
    <figure>
      <figcaption className="font-semibold">{title}</figcaption>
      {items.length ? (
        <ul className="mt-4 space-y-2.5">
          {items.map((i) => (
            <li key={i.label} className="grid grid-cols-[minmax(7rem,11rem)_1fr] items-center gap-3">
              <span className="truncate" title={i.label}>{i.label}</span>
              <span className="flex items-center gap-2.5">
                <span aria-hidden className="h-4 min-w-0.5 rounded-r-[4px] bg-terracotta" style={{ width: `${(i.value / top) * 75}%` }} />
                <span className="tabular-nums">{i.shown ?? i.value}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-muted">{empty}</p>
      )}
    </figure>
  );
}
