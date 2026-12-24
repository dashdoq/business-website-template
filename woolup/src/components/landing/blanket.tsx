"use client";

import Image from "next/image";
import { useT } from "@/i18n/client";

export const COUNTRY_PICKED = "woolup:country";

/** Choosing a square fills in the country in the registration form below. */
export function Blanket({ countries }: { countries: { value: string; label: string }[] }) {
  const { t } = useT();
  return (
    <ul className="mt-12 grid grid-cols-3 rounded-xs bg-beige shadow-[0_30px_50px_-30px_#4a3a2499] sm:grid-cols-5 md:grid-cols-9">
      {countries.map((c) => (
        <li key={c.value} className="relative aspect-square last:sm:max-md:col-span-1">
          <a
            href="#join"
            onClick={() => window.dispatchEvent(new CustomEvent(COUNTRY_PICKED, { detail: c.value }))}
            aria-label={t("Register from {country}", { country: c.label })}
            className="group absolute inset-0 block transition-transform duration-200 hover:z-10 hover:scale-[1.07] focus-visible:z-10 focus-visible:scale-[1.07]"
          >
            <Image src={`/images/blanket/${c.value.toLowerCase()}.webp`} alt="" fill sizes="(min-width: 768px) 11vw, 33vw" className="object-cover" />
            <span className="absolute right-0 bottom-[9%] max-w-[92%] truncate rounded-l-xs bg-ivory px-2 py-1 text-[0.8125rem] leading-none font-semibold shadow-sm transition-colors group-hover:bg-terracotta group-hover:text-white group-focus-visible:bg-terracotta group-focus-visible:text-white">
              {c.label}
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
