"use client";

import { createContext, use, useMemo, type ReactNode } from "react";
import { formatDate } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { DEFAULT_LOCALE, withLocale, type Locale } from "./config";
import { createTranslator, type Catalogue } from "./translate";

const I18nContext = createContext<{ locale: Locale; catalogue: Catalogue }>({ locale: DEFAULT_LOCALE, catalogue: {} });

export function I18nProvider(props: { locale: Locale; catalogue: Catalogue; children: ReactNode }) {
  const value = useMemo(() => ({ locale: props.locale, catalogue: props.catalogue }), [props.locale, props.catalogue]);
  return <I18nContext value={value}>{props.children}</I18nContext>;
}

export function useT() {
  const { locale, catalogue } = use(I18nContext);
  return useMemo(
    () => ({
      ...createTranslator(locale, catalogue),
      locale,
      money: (cents: number) => formatMoney(cents, locale),
      date: (value: Date, withTime = false) => formatDate(value, locale, withTime),
      path: (path: string) => withLocale(locale, path),
    }),
    [locale, catalogue],
  );
}
