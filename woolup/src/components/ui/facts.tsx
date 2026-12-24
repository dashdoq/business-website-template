import type { ReactNode } from "react";

/** Label and value pairs; rows without a value are left out. */
export const Facts = ({ items }: { items: [label: string, value: ReactNode][] }) => (
  <dl className="grid gap-x-5 sm:gap-x-8 gap-y-3 grid-cols-[minmax(6.5rem,10rem)_1fr]">
    {items.filter(([, value]) => value !== null && value !== undefined && value !== "" && value !== false).map(([label, value]) => (
      <div key={label} className="contents">
        <dt className="text-muted">{label}</dt>
        <dd className="whitespace-pre-line">{value}</dd>
      </div>
    ))}
  </dl>
);
