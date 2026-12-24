import type { ReactNode } from "react";
import { Link } from "@/components/link";
import { Button } from "./button";

type Choice = { name: string; label: string; value?: string; options: { value: string; label: string }[] };

/** A plain GET form, so filtered lists can be bookmarked and shared. */
export function FilterBar({ search, choices = [], clearHref, apply = "Apply", clear = "Clear", children }: { search?: { label: string; value?: string }; choices?: Choice[]; clearHref: string; apply?: string; clear?: string; children?: ReactNode }) {
  const active = !!search?.value || choices.some((c) => c.value);
  return (
    <form className="mb-7 flex flex-wrap items-end gap-3">
      {search && (
        <label className="min-w-52 flex-1">
          <span className="mb-1 block text-[0.9375rem] font-semibold">{search.label}</span>
          <input type="search" name="q" defaultValue={search.value} className="field" />
        </label>
      )}
      {choices.map((c) => (
        <label key={c.name}>
          <span className="mb-1 block text-[0.9375rem] font-semibold">{c.label}</span>
          <select name={c.name} defaultValue={c.value ?? ""} className="field">
            <option value="">All</option>
            {c.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
      ))}
      <Button type="submit" variant="secondary">{apply}</Button>
      {active && <Link href={clearHref} className="link self-center">{clear}</Link>}
      {children}
    </form>
  );
}
