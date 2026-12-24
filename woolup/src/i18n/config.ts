/**
 * Languages the site can be served in.
 * To launch a language: translate messages/<code>.json, have it reviewed, set `enabled: true`.
 * English lives at "/", every other language under its own prefix ("/nl/…").
 */
export const LOCALES = [
  { code: "en", name: "English", enabled: true },
  { code: "nl", name: "Nederlands", enabled: false },
  { code: "fr", name: "Français", enabled: false },
  { code: "de", name: "Deutsch", enabled: false },
  { code: "es", name: "Español", enabled: false },
  { code: "it", name: "Italiano", enabled: false },
  { code: "pl", name: "Polski", enabled: false },
] as const;

export type Locale = (typeof LOCALES)[number]["code"];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_HEADER = "x-woolup-locale";
export const PATH_HEADER = "x-woolup-path";

export const enabledLocales = (): Locale[] => LOCALES.filter((l) => l.enabled).map((l) => l.code);

export function splitLocale(pathname: string): { locale: Locale; path: string } {
  const [, first = ""] = pathname.split("/");
  const match = enabledLocales().find((l) => l === first && l !== DEFAULT_LOCALE);
  if (!match) return { locale: DEFAULT_LOCALE, path: pathname };
  return { locale: match, path: pathname.slice(match.length + 1) || "/" };
}

export const withLocale = (locale: Locale, path: string) =>
  locale === DEFAULT_LOCALE || !path.startsWith("/") ? path : `/${locale}${path === "/" ? "" : path}`;
