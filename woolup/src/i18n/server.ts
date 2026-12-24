import { headers } from "next/headers";
import { cache } from "react";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/dates";
import { catalogues } from "./catalogues";
import { DEFAULT_LOCALE, LOCALE_HEADER, PATH_HEADER, enabledLocales, withLocale, type Locale } from "./config";
import { createTranslator } from "./translate";

export const getLocale = cache(async (): Promise<Locale> => {
  const value = (await headers()).get(LOCALE_HEADER);
  return enabledLocales().find((l) => l === value) ?? DEFAULT_LOCALE;
});

/** Path of the current request without its language prefix. */
export const getRequestPath = cache(async () => (await headers()).get(PATH_HEADER) ?? "/");

export const translatorFor = (locale: string) => createTranslator(locale, catalogues[locale as Locale] ?? {});

export const getT = cache(async () => {
  const locale = await getLocale();
  return {
    ...translatorFor(locale),
    locale,
    money: (cents: number) => formatMoney(cents, locale),
    date: (value: Date, withTime = false) => formatDate(value, locale, withTime),
    path: (path: string) => withLocale(locale, path),
  };
});
