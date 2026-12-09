/** Pure helpers for the writing section (no Astro imports, so they unit-test without a build). */

const WORDS_PER_MINUTE = 220;

/** Whole minutes to read `body`, never less than 1. Fenced code is skipped: it is skimmed, not read. */
export function readingMinutes(body: string): number {
  const prose = body
    .replace(/^---[\s\S]*?---/, '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<[^>]+>/g, ' ');
  const words = prose.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
}

export function tagSlug(tag: string): string {
  return tag
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
}

/** Newest first. */
export function byPublishedDesc<T extends { data: { published: Date } }>(a: T, b: T): number {
  return b.data.published.getTime() - a.data.published.getTime();
}

/** Groups an already-sorted list into `[year, items]` pairs, preserving order. */
export function groupByYear<T extends { data: { published: Date } }>(posts: T[]): [number, T[]][] {
  const groups = new Map<number, T[]>();
  for (const p of posts) {
    const year = p.data.published.getUTCFullYear();
    groups.set(year, [...(groups.get(year) ?? []), p]);
  }
  return [...groups];
}

/** Drafts are visible in `astro dev` only; production builds never emit them. */
export function isVisible(post: { data: { draft: boolean } }, dev: boolean): boolean {
  return dev || !post.data.draft;
}

/** "Dec 9, 2026" — UTC so a date-only front-matter value never shifts a day. */
export function formatPostDate(date: Date, style: 'long' | 'short' = 'long'): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    ...(style === 'long' ? { day: 'numeric', year: 'numeric' } : { day: '2-digit' }),
    timeZone: 'UTC',
  }).format(date);
}

/** ISO date (`YYYY-MM-DD`) for `<time datetime>`. */
export function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}
