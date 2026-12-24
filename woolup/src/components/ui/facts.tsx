import type { ReactNode } from "react";

/** Label and value pairs; rows without a value are left out. */
export const Facts = ({ items }: { items: [label: string, value: ReactNode][] }) => (
  <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-[12rem_1fr]">
    {items.filter(([, value]) => value !== null && value !== undefined && value !== "" && value !== false).map(([label, value]) => (
      <div key={label} className="contents">
        <dt className="text-muted">{label}</dt>
        <dd className="mb-2 whitespace-pre-line sm:mb-0">{value}</dd>
      </div>
    ))}
  </dl>
);
