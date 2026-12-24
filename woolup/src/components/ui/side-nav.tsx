"use client";

import { ChevronDown } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Link } from "@/components/link";
import { splitLocale } from "@/i18n/config";
import { cn } from "@/lib/cn";

export type NavItem = { href: string; label: string; count?: number; exact?: boolean };
export type NavGroup = { title?: string; items: NavItem[] };

/** Section navigation: a list beside the content, or a single menu above it on small screens. */
export function SideNav({ label, groups }: { label: string; groups: NavGroup[] }) {
  const { path } = splitLocale(usePathname());
  const details = useRef<HTMLDetailsElement>(null);
  useEffect(() => details.current?.removeAttribute("open"), [path]);

  const isActive = (i: NavItem) => path === i.href || (!i.exact && path.startsWith(`${i.href}/`));
  const current = groups.flatMap((g) => g.items).find(isActive);
  const list = (
    <div className="space-y-6">
      {groups.map((group, index) => (
        <div key={group.title ?? index}>
          {group.title && <p className="mb-1 px-3 text-sm text-muted">{group.title}</p>}
          <ul>
            {group.items.map((item) => {
              const active = isActive(item);
              return (
                <li key={item.href}>
                  <Link href={item.href} aria-current={active ? "page" : undefined} className={cn("flex min-h-10 items-center justify-between gap-3 rounded-sm px-3 py-1.5", active ? "bg-cream font-semibold" : "hover:bg-cream/60")}>
                    {item.label}
                    {!!item.count && <span className="grid h-5.5 min-w-5.5 place-items-center rounded-full bg-terracotta px-1.5 text-xs font-bold text-white">{item.count}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );

  return (
    <nav aria-label={label}>
      <details ref={details} className="rounded-sm border border-[#a4937a] bg-white lg:hidden">
        <summary className="flex min-h-12 list-none items-center justify-between px-4 font-semibold [&::-webkit-details-marker]:hidden">
          {current?.label ?? label}
          <ChevronDown className="size-5" aria-hidden />
        </summary>
        <div className="border-t border-line p-2">{list}</div>
      </details>
      <div className="-ml-3 hidden lg:block">{list}</div>
    </nav>
  );
}
