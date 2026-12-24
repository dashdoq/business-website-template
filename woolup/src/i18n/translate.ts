import type { Vars } from "@/lib/errors";

/**
 * Catalogues are keyed by the English source text, so English needs no catalogue and
 * a missing translation falls back to readable English instead of a key name.
 */
export type Catalogue = Record<string, string>;
export type Plural = { one: string; other: string; few?: string; many?: string; zero?: string; two?: string };

const fill = (text: string, vars?: Vars) =>
  vars ? text.replace(/\{(\w+)\}/g, (whole, name: string) => (name in vars ? String(vars[name]) : whole)) : text;

export function createTranslator(locale: string, catalogue: Catalogue) {
  const t = (source: string, vars?: Vars) => fill(catalogue[source] || source, vars);

  /** `tn(3, { one: "{count} piece", other: "{count} pieces" })` */
  const tn = (count: number, forms: Plural, vars?: Vars) => {
    const rule = new Intl.PluralRules(locale).select(count);
    // Languages with extra plural forms add them as "<other form>|few", "<other form>|many"…
    const translated = catalogue[`${forms.other}|${rule}`];
    return fill(translated || t(rule === "one" ? forms.one : forms.other), { count, ...vars });
  };

  return { t, tn };
}

export type Translator = ReturnType<typeof createTranslator>;
