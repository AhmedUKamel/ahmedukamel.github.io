import { describe, expect, it } from 'vitest';
import {
  byPublishedDesc,
  formatPostDate,
  groupByYear,
  isVisible,
  isoDate,
  readingMinutes,
  tagSlug,
} from '../../src/lib/writing';

const post = (published: string, draft = false) => ({
  data: { published: new Date(published), draft },
});

describe('readingMinutes', () => {
  it('is never below one minute', () => {
    expect(readingMinutes('')).toBe(1);
    expect(readingMinutes('three little words')).toBe(1);
  });

  it('rounds up at ~220 words per minute', () => {
    const words = (n: number) => Array.from({ length: n }, () => 'word').join(' ');
    expect(readingMinutes(words(220))).toBe(1);
    expect(readingMinutes(words(221))).toBe(2);
    expect(readingMinutes(words(1100))).toBe(5);
  });

  it('skips fenced code, front matter and markup', () => {
    const words = Array.from({ length: 220 }, () => 'word').join(' ');
    const body = `---\ntitle: x\n---\n${words}\n\n\`\`\`ts\n${words} ${words}\n\`\`\`\n<Callout>\n`;
    expect(readingMinutes(body)).toBe(1);
  });

  it('ignores punctuation-only tokens', () => {
    expect(readingMinutes('— — — ### ---')).toBe(1);
  });
});

describe('tagSlug', () => {
  it.each([
    ['Astro', 'astro'],
    ['Node.js', 'node-js'],
    ['  Distributed Systems ', 'distributed-systems'],
    ['C++ / Rust', 'c-rust'],
  ])('%s → %s', (input, out) => expect(tagSlug(input)).toBe(out));
});

describe('ordering and grouping', () => {
  const posts = [post('2024-03-01'), post('2025-06-10'), post('2025-01-02'), post('2023-12-31')];

  it('sorts newest first', () => {
    expect([...posts].sort(byPublishedDesc).map((p) => isoDate(p.data.published))).toEqual([
      '2025-06-10',
      '2025-01-02',
      '2024-03-01',
      '2023-12-31',
    ]);
  });

  it('groups sorted posts by year, preserving order', () => {
    const groups = groupByYear([...posts].sort(byPublishedDesc));
    expect(groups.map(([y, items]) => [y, items.length])).toEqual([
      [2025, 2],
      [2024, 1],
      [2023, 1],
    ]);
  });

  it('uses UTC so a date on Jan 1 never lands in the previous year', () => {
    expect(groupByYear([post('2025-01-01')]).map(([y]) => y)).toEqual([2025]);
  });
});

describe('drafts', () => {
  it('are hidden in production builds', () => {
    expect(isVisible(post('2025-01-01', true), false)).toBe(false);
    expect(isVisible(post('2025-01-01', false), false)).toBe(true);
  });

  it('are visible in dev', () => {
    expect(isVisible(post('2025-01-01', true), true)).toBe(true);
  });
});

describe('date formatting', () => {
  it('formats in UTC', () => {
    expect(formatPostDate(new Date('2026-12-09'))).toBe('Dec 9, 2026');
    expect(formatPostDate(new Date('2026-01-01'))).toBe('Jan 1, 2026');
    expect(formatPostDate(new Date('2026-12-09'), 'short')).toBe('Dec 09');
  });

  it('produces an ISO date for <time datetime>', () => {
    expect(isoDate(new Date('2026-12-09T23:59:59Z'))).toBe('2026-12-09');
  });
});
