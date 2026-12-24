"use client";

import Image from "next/image";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { Link } from "@/components/link";
import { useConsent } from "@/components/site/cookie-notice";
import { useT } from "@/i18n/client";

const KEY = "woolup.recent";
const LIMIT = 8;
export type RecentItem = { slug: string; title: string; image: string; priceCents: number };

const subscribe = (notify: () => void) => {
  window.addEventListener("storage", notify);
  return () => window.removeEventListener("storage", notify);
};

function parse(text: string | null): RecentItem[] {
  try {
    const list: unknown = JSON.parse(text ?? "[]");
    return Array.isArray(list) ? list.filter((i): i is RecentItem => typeof i?.slug === "string" && /^\/(images|media)\//.test(i.image) && typeof i.priceCents === "number") : [];
  } catch {
    return [];
  }
}

/** Remembers a visit, only with permission and only in this browser. */
export function RememberProduct(item: RecentItem) {
  const consent = useConsent();
  const { slug, title, image, priceCents } = item;
  useEffect(() => {
    if (consent !== "all") return;
    const others = parse(localStorage.getItem(KEY)).filter((i) => i.slug !== slug);
    localStorage.setItem(KEY, JSON.stringify([{ slug, title, image, priceCents }, ...others].slice(0, LIMIT)));
  }, [consent, slug, title, image, priceCents]);
  return null;
}

export function RecentlyViewed() {
  const { t, money } = useT();
  const consent = useConsent();
  const stored = useSyncExternalStore(subscribe, () => localStorage.getItem(KEY), () => null);
  const items = useMemo(() => parse(stored), [stored]);
  if (consent !== "all" || !items.length) return null;
  return (
    <section aria-labelledby="recent-title">
      <h2 id="recent-title" className="text-title">{t("Seen earlier")}</h2>
      <ul className="mt-8 flex gap-5 overflow-x-auto pb-3">
        {items.map((i) => (
          <li key={i.slug} className="w-40 shrink-0">
            <Link href={`/product/${i.slug}`} className="group block">
              <span className="relative block aspect-4/5 overflow-hidden rounded-xs bg-cream">
                <Image src={i.image} alt="" fill sizes="10rem" className="object-cover" />
              </span>
              <span className="mt-2 block truncate font-semibold group-hover:underline">{i.title}</span>
              <span className="text-muted">{money(i.priceCents)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
