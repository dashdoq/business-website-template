"use client";

import { UserRound } from "lucide-react";
import { useEffect, useRef } from "react";
import { logout } from "@/app/(public)/(auth)/actions";
import { Link } from "@/components/link";
import { ActionButton } from "@/components/ui/action-button";
import { useT } from "@/i18n/client";
import type { MenuItem } from "./mobile-menu";

export function AccountMenu({ items, name }: { items: MenuItem[]; name?: string }) {
  const { t } = useT();
  const details = useRef<HTMLDetailsElement>(null);
  const close = () => details.current?.removeAttribute("open");

  useEffect(() => {
    const onPointer = (event: PointerEvent) => {
      if (!details.current?.contains(event.target as Node)) close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <details ref={details} className="relative">
      <summary className="flex h-11 min-w-11 list-none items-center justify-center gap-2 rounded-sm px-2 hover:bg-cream [&::-webkit-details-marker]:hidden">
        <UserRound className="size-5.5" strokeWidth={1.6} />
        <span className="sr-only">{t("Your account")}</span>
        <span className="hidden max-w-32 truncate lg:block">{name ?? t("Log in")}</span>
      </summary>
      <div className="absolute right-0 z-50 mt-1 w-64 rounded-sm border border-line bg-white py-2 shadow-xl">
        {items.map((item) => (
          <Link key={item.href} href={item.href} onClick={close} className="block px-4 py-2.5 hover:bg-cream">
            {item.label}
          </Link>
        ))}
        {name && (
          <div className="mt-2 border-t border-line px-4 pt-2">
            <ActionButton action={logout} variant="quiet" size="sm">
              {t("Log out")}
            </ActionButton>
          </div>
        )}
      </div>
    </details>
  );
}
