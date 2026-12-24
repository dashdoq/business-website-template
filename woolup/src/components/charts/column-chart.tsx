"use client";

import { useState } from "react";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/cn";

export type Point = { label: string; value: number };
type Props = { title: string; unit?: "money" | "count"; points: Point[]; valueLabel: string; periodLabel: string };

/** 1, 2, 2.5 or 5 times a power of ten, so the axis reads in clean steps. */
function niceStep(max: number, steps = 4) {
  const raw = Math.max(max, steps) / steps;
  const power = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= raw && (power > 1 || Number.isInteger(s)))!;
}

/** One series over time. Every value is also in the table underneath. */
export function ColumnChart({ title, unit = "count", points, valueLabel, periodLabel }: Props) {
  const { t, money, locale } = useT();
  const [active, setActive] = useState<number | null>(null);
  const show = (v: number) => (unit === "money" ? money(v) : v.toLocaleString(locale));

  // Money arrives in cents; the axis should step in whole euros.
  const scale = unit === "money" ? 100 : 1;
  const step = niceStep(Math.max(...points.map((p) => p.value), 0) / scale) * scale;
  const top = step * 4;
  const tick = (v: number) =>
    unit === "money"
      ? new Intl.NumberFormat(locale, { style: "currency", currency: "EUR", maximumFractionDigits: 0, notation: v / 100 >= 10_000 ? "compact" : "standard" }).format(v / 100)
      : new Intl.NumberFormat(locale, { notation: v >= 10_000 ? "compact" : "standard" }).format(v);
  const every = Math.ceil(points.length / 6);

  return (
    <figure>
      <figcaption className="font-semibold">{title}</figcaption>
      <div className="mt-5 flex gap-3">
        <div aria-hidden className="relative h-52 w-12 shrink-0 text-right text-sm text-muted">
          {[4, 3, 2, 1, 0].map((n) => (
            <span key={n} className="absolute right-0 translate-y-1/2 leading-none" style={{ bottom: `${n * 25}%` }}>{tick(step * n)}</span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative h-52" onPointerLeave={() => setActive(null)}>
            {[1, 2, 3, 4].map((n) => <div key={n} aria-hidden className="absolute inset-x-0 h-px bg-line" style={{ bottom: `${n * 25}%` }} />)}
            <div className="absolute inset-0 flex border-b border-charcoal/60">
              {points.map((p, i) => (
                <button
                  key={p.label}
                  type="button"
                  aria-label={`${p.label}: ${show(p.value)}`}
                  onPointerEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  className="flex h-full min-w-0 flex-1 cursor-default items-end justify-center px-px focus-visible:outline-offset-0"
                >
                  <span className={cn("block w-full max-w-6 rounded-t-[4px] bg-terracotta transition-opacity", active !== null && active !== i && "opacity-55")} style={{ height: p.value ? `max(${(p.value / top) * 100}%, 3px)` : 0 }} />
                </button>
              ))}
            </div>
            {active !== null && points[active] && (
              <div role="presentation" className="pointer-events-none absolute -top-3 z-10 -translate-x-1/2 -translate-y-full rounded-sm bg-charcoal px-3 py-2 text-sm whitespace-nowrap text-ivory" style={{ left: `clamp(4.5rem, ${((active + 0.5) / points.length) * 100}%, calc(100% - 4.5rem))` }}>
                <strong className="block text-base">{show(points[active].value)}</strong>
                {points[active].label}
              </div>
            )}
          </div>
          <div aria-hidden className="mt-2 flex text-sm text-muted">
            {points.map((p, i) => (
              <span key={p.label} className="relative h-5 min-w-0 flex-1">
                {i % every === 0 && <span className={cn("absolute left-0 whitespace-nowrap", (i / every) % 2 === 1 && "max-sm:hidden")}>{p.label}</span>}
              </span>
            ))}
          </div>
        </div>
      </div>
      <details className="mt-3 text-[0.9375rem]">
        <summary className="link w-fit list-none">{t("Show as a table")}</summary>
        <table className="mt-3 w-full max-w-md text-left">
          <thead><tr className="border-b border-charcoal/60"><th scope="col" className="py-1.5">{periodLabel}</th><th scope="col" className="py-1.5 text-right">{valueLabel}</th></tr></thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.label} className="border-b border-line"><td className="py-1.5">{p.label}</td><td className="py-1.5 text-right tabular-nums">{show(p.value)}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
