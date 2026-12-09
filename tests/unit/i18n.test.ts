import { describe, expect, it } from 'vitest';
import {
  dirOf,
  getLocale,
  localePath,
  localeOfPath,
  stripLocale,
  translatedPath,
  useT,
} from '../../src/lib/i18n';
import { formatDuration, formatYears } from '../../src/lib/dates';
import en from '../../src/i18n/en.json';
import ar from '../../src/i18n/ar.json';

const flatten = (o: Record<string, unknown>, prefix = ''): string[] =>
  Object.entries(o).flatMap(([k, v]) =>
    typeof v === 'object' && v !== null
      ? flatten(v as Record<string, unknown>, `${prefix}${k}.`)
      : [`${prefix}${k}`],
  );

describe('locale paths', () => {
  it('prefixes only the non-default locale', () => {
    expect(localePath('/', 'en')).toBe('/');
    expect(localePath('/', 'ar')).toBe('/ar');
    expect(localePath('/uses', 'ar')).toBe('/ar/uses');
    expect(localePath('/#projects', 'ar')).toBe('/ar#projects');
    expect(localePath('/ar/uses', 'en')).toBe('/uses');
    expect(localePath('/ar/uses', 'ar')).toBe('/ar/uses');
  });

  it('strips a locale prefix without touching look-alike paths', () => {
    expect(stripLocale('/ar')).toBe('/');
    expect(stripLocale('/ar/')).toBe('/');
    expect(stripLocale('/ar/projects/lms')).toBe('/projects/lms');
    expect(stripLocale('/archive')).toBe('/archive');
  });

  it('detects the locale from a pathname', () => {
    expect(localeOfPath('/ar')).toBe('ar');
    expect(localeOfPath('/ar/now')).toBe('ar');
    expect(localeOfPath('/archive')).toBe('en');
    expect(getLocale({ currentLocale: 'ar' })).toBe('ar');
    expect(getLocale({})).toBe('en');
    expect(dirOf('ar')).toBe('rtl');
    expect(dirOf('en')).toBe('ltr');
  });
});

describe('translatedPath', () => {
  it('maps pages that exist in both locales', () => {
    expect(translatedPath('/', 'ar')).toBe('/ar');
    expect(translatedPath('/ar', 'en')).toBe('/');
    expect(translatedPath('/uses', 'ar')).toBe('/ar/uses');
    expect(translatedPath('/ar/now.html', 'en')).toBe('/now');
    expect(translatedPath('/ar/projects/lms', 'en')).toBe('/projects/lms');
    expect(translatedPath('/projects/lms/index.html', 'ar')).toBe('/ar/projects/lms');
  });

  it('returns null for English-only pages', () => {
    expect(translatedPath('/writing', 'ar')).toBeNull();
    expect(translatedPath('/writing/some-post', 'ar')).toBeNull();
    expect(translatedPath('/resume', 'ar')).toBeNull();
    expect(translatedPath('/404', 'ar')).toBeNull();
  });
});

describe('messages', () => {
  it('Arabic has exactly the keys English has', () => {
    expect(flatten(ar).sort()).toEqual(flatten(en).sort());
  });

  it('interpolates placeholders and keeps unknown ones visible', () => {
    const t = useT('ar');
    expect(t('contact.basedIn', { location: 'القاهرة' })).toBe('مقيم في القاهرة');
    expect(useT('en')('contact.thanksNamed', {})).toBe('Thanks, {name}!');
  });

  it('every placeholder in English exists in Arabic', () => {
    const ph = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
    const e = flatten(en);
    const get = (o: Record<string, unknown>, k: string) =>
      k.split('.').reduce<unknown>((x, p) => (x as Record<string, unknown>)[p], o) as string;
    for (const key of e) {
      expect(ph(get(ar, key)), key).toEqual(ph(get(en, key)));
    }
  });
});

describe('Arabic date helpers', () => {
  it('uses Arabic number agreement for durations', () => {
    expect(formatDuration('2024-01', '2024-01', undefined, 'ar')).toBe('شهر');
    expect(formatDuration('2024-01', '2024-02', undefined, 'ar')).toBe('شهران');
    expect(formatDuration('2024-01', '2024-05', undefined, 'ar')).toBe('5 أشهر');
    expect(formatDuration('2022-01', '2024-03', undefined, 'ar')).toBe('سنتان و3 أشهر');
    expect(formatDuration('2013-01', '2023-12', undefined, 'ar')).toBe('11 سنة');
  });

  it('localises the open end of a range', () => {
    expect(formatYears('2024-02', undefined, 'حتى الآن')).toBe('2024–حتى الآن');
  });
});
