import { stripLocale } from './i18n';

export const SITE_URL = 'https://ahmedukamel.me';
export const SITE_NAME = 'Ahmed Kamel';
export const GITHUB_LOGIN = 'AhmedUKamel';
export const REPO_URL = 'https://github.com/AhmedUKamel/ahmedukamel.github.io';

/** Absolute URL on the production origin. */
export function absoluteUrl(path: string): string {
  // Pages are emitted as flat files, so `Astro.url.pathname` can end in `index.html` / `.html`.
  const clean = path.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '');
  return new URL(clean, SITE_URL).href.replace(/\/$/, '');
}

/** Path of the generated Open Graph image for a route (`/` → `/og/index.png`). */
export function ogImagePath(pathname: string): string {
  const clean = stripLocale(pathname.replace(/(^|\/)index\.html$/, '$1'))
    .replace(/^\/|\/$/g, '')
    .replace(/\.html$/, '');
  if (clean === '') return '/og/index.png';
  if (/^(projects|writing)\/[^/]+$/.test(clean) && !clean.startsWith('writing/tags/')) {
    return `/og/${clean}.png`;
  }
  return '/og/index.png';
}

/** Clips to a word boundary so meta descriptions stay within the ~160 char snippet limit. */
export function clip(text: string, max = 160): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1).replace(/\s+\S*$/, '');
  return `${cut.replace(/[,.;:\s]+$/, '')}…`;
}
