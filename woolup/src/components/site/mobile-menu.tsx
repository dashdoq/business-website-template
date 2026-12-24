"use client";

import { Menu, X } from "lucide-react";
import { useRef } from "react";
import { Link } from "@/components/link";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/cn";

export type MenuItem = { href: string; label: string; strong?: boolean; secondary?: boolean };

export function MobileMenu({ items, className }: { items: MenuItem[]; className?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { t } = useT();
  const close = () => dialog.current?.close();
  const main = items.filter((i) => !i.secondary);
  const secondary = items.filter((i) => i.secondary);
  return (
    <div className={className}>
      <button type="button" onClick={() => dialog.current?.showModal()} aria-label={t("Open menu")} className="-ml-2 grid size-11 place-items-center rounded-sm hover:bg-cream">
        <Menu className="size-6" strokeWidth={1.7} />
      </button>
      <dialog ref={dialog} aria-label={t("Menu")} className="m-0 h-dvh max-h-none w-full max-w-none bg-ivory text-charcoal">
        <div className="flex min-h-full flex-col px-5 py-4">
          <button type="button" onClick={close} aria-label={t("Close menu")} className="grid size-11 place-items-center self-end rounded-sm hover:bg-cream">
            <X className="size-6" strokeWidth={1.7} />
          </button>
          <ul className="mt-2">
            {main.map((item) => (
              <li key={item.href}>
                <Link href={item.href} onClick={close} className={cn("block py-2.5 font-serif text-3xl", item.strong && "text-terracotta")}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          {secondary.length > 0 && (
            <ul className="mt-6 border-t border-line pt-5">
              {secondary.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} onClick={close} className="block py-2.5 text-lg">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </dialog>
    </div>
  );
}
