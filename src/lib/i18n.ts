import en from '../i18n/en.json';
import ar from '../i18n/ar.json';

export const LOCALES = ['en', 'ar'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';

type Dict = typeof en;
// `ar.json` must have exactly the keys of `en.json`; the assignment fails to type-check otherwise.
const dictionaries: Record<Locale, Dict> = { en, ar };

/** BCP 47 tags: `lang` attribute and `Intl` (Latin digits are kept for Arabic, see `INTL`). */
export const INTL: Record<Locale, string> = { en: 'en-US', ar: 'ar-EG-u-nu-latn' };
export const OG_LOCALE: Record<Locale, string> = { en: 'en_US', ar: 'ar_EG' };

export const dirOf = (locale: Locale): 'ltr' | 'rtl' => (locale === 'ar' ? 'rtl' : 'ltr');

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

/** Locale of the current request; Astro derives it from the first path segment. */
export function getLocale(astro: { currentLocale?: string }): Locale {
  return isLocale(astro.currentLocale) ? astro.currentLocale : DEFAULT_LOCALE;
}

type Paths<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : Paths<T[K], `${P}${K}.`>;
}[keyof T & string];
export type MessageKey = Paths<Dict>;

/** Typed translation lookup with `{placeholder}` interpolation. */
export function useT(locale: Locale) {
  const dict = dictionaries[locale];
  return (key: MessageKey, vars: Record<string, string | number> = {}): string => {
    const value = key
      .split('.')
      .reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], dict);
    if (typeof value !== 'string') throw new Error(`Missing i18n key: ${key}`);
    return value.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`));
  };
}
export type T = ReturnType<typeof useT>;

/** Messages a client script needs, serialised into the page so no runtime fetch is required. */
export function clientMessages(locale: Locale, keys: MessageKey[]): Record<string, string> {
  const t = useT(locale);
  return Object.fromEntries(keys.map((k) => [k, t(k)]));
}

/** `/uses` → `/ar/uses` for Arabic; the default locale has no prefix. */
export function localePath(path: string, locale: Locale): string {
  const bare = stripLocale(path);
  if (locale === DEFAULT_LOCALE) return bare;
  if (bare === '/') return `/${locale}`;
  // `/#projects` → `/ar#projects`
  if (bare.startsWith('/#')) return `/${locale}${bare.slice(1)}`;
  return `/${locale}${bare}`;
}

/** Removes a leading locale segment: `/ar/uses` → `/uses`, `/ar` → `/`. */
export function stripLocale(path: string): string {
  const m = path.match(/^\/(ar)(?=\/|#|\?|$)(.*)$/);
  if (!m) return path;
  const rest = m[2];
  return rest === '' || rest.startsWith('#') || rest.startsWith('?') ? `/${rest}` : rest;
}

/** Pages that exist in every locale. Everything else (writing, résumé, 404, …) is English only. */
const TRANSLATED = /^\/(uses|now|projects\/[^/]+)?$/;

/** The same page in another locale, or `null` when it has no translation. */
export function translatedPath(pathname: string, target: Locale): string | null {
  const clean = stripLocale(pathname.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, ''));
  const normal = clean.length > 1 ? clean.replace(/\/$/, '') : clean;
  return TRANSLATED.test(normal) ? localePath(normal, target) : null;
}

export function localeOfPath(pathname: string): Locale {
  return /^\/ar(\/|$)/.test(pathname) ? 'ar' : 'en';
}
