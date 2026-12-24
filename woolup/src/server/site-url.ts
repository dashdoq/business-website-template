import { enabledLocales, splitLocale, withLocale } from "@/i18n/config";
import { env } from "@/lib/env";

/** Full address of one of our pages in the reader's language, for links that leave the site. */
export function siteUrl(path: string, locale: string): string {
  const language = enabledLocales().find((l) => l === locale);
  return env().APP_URL + (language ? withLocale(language, path) : path);
}

/** Gives every link to our own site inside a text the reader's language. */
export function localizeLinks(text: string, locale: string): string {
  const [start = "", ...links] = text.split(`${env().APP_URL}/`);
  return links.reduce((done, rest) => {
    const link = `/${rest}`;
    const path = link.split(/[\s?#]/)[0]!;
    // Someone may have pasted a link that already has a language.
    return done + siteUrl(link, splitLocale(path).path === path ? locale : "");
  }, start);
}
