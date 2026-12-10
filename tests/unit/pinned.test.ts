import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  devtoApiUrl,
  fetchRemote,
  linkContext,
  parseDevto,
  pinnedSchema,
  resolvePinned,
  type PinnedEntry,
  type SitePost,
} from '../../src/lib/pinned';

const entry = (raw: Record<string, unknown>): PinnedEntry => pinnedSchema.parse(raw);
const ok = (json: unknown) => new Response(JSON.stringify(json), { status: 200 });

const sitePost: SitePost = {
  id: 'hello',
  title: 'Hello',
  description: 'First post',
  published: new Date('2026-12-09'),
  minutes: 4,
};
const posts = new Map([[sitePost.id, sitePost]]);

const devtoJson = {
  title: 'From DEV',
  description: 'Summary',
  published_at: '2026-10-01T12:00:00Z',
  reading_time_minutes: 6,
  public_reactions_count: 1,
  comments_count: 3,
};

describe('pinnedSchema', () => {
  it('requires `post` for site entries and forbids it elsewhere', () => {
    expect(pinnedSchema.safeParse({ id: 'a', platform: 'site' }).success).toBe(false);
    expect(
      pinnedSchema.safeParse({
        id: 'a',
        platform: 'linkedin',
        post: 'x',
        url: 'https://linkedin.com/p/1',
        excerpt: 'hi',
      }).success,
    ).toBe(false);
  });

  it('requires a url and some text for hand-written entries', () => {
    expect(pinnedSchema.safeParse({ id: 'a', platform: 'x', excerpt: 'hi' }).success).toBe(false);
    expect(
      pinnedSchema.safeParse({ id: 'a', platform: 'x', url: 'https://x.com/a/status/1' }).success,
    ).toBe(false);
    expect(
      pinnedSchema.safeParse({
        id: 'a',
        platform: 'x',
        url: 'https://x.com/a/status/1',
        excerpt: 'hi',
      }).success,
    ).toBe(true);
  });

  it('accepts a bare url for platforms filled in at build time', () => {
    expect(
      pinnedSchema.safeParse({ id: 'a', platform: 'devto', url: 'https://dev.to/u/post-1' })
        .success,
    ).toBe(true);
  });
});

describe('devto', () => {
  it('maps article URLs to the API and ignores other pages', () => {
    expect(devtoApiUrl('https://dev.to/ahmed/my-post-12ab')).toBe(
      'https://dev.to/api/articles/ahmed/my-post-12ab',
    );
    expect(devtoApiUrl('https://dev.to/ahmed')).toBeNull();
    expect(devtoApiUrl('https://example.com/a/b')).toBeNull();
  });

  it('parses an article into title, excerpt, date and stats', () => {
    expect(parseDevto(devtoJson)).toEqual({
      title: 'From DEV',
      excerpt: 'Summary',
      published: new Date('2026-10-01T12:00:00Z'),
      meta: ['6 min read', '1 reaction', '3 comments'],
    });
  });
});

describe('resolvePinned', () => {
  it('fills site entries from the post and links internally', () => {
    const [card] = resolvePinned([entry({ id: 's', platform: 'site', post: 'hello' })], posts);
    expect(card).toMatchObject({
      href: '/writing/hello',
      external: false,
      title: 'Hello',
      meta: ['4 min read'],
    });
  });

  it('fails the build when a site entry points at a missing post', () => {
    expect(() =>
      resolvePinned([entry({ id: 's', platform: 'site', post: 'nope' })], posts),
    ).toThrow(/nope/);
  });

  it('prefers hand-written fields over fetched ones', () => {
    const e = entry({ id: 'd', platform: 'devto', url: 'https://dev.to/u/p', title: 'Shorter' });
    const [card] = resolvePinned([e], posts, new Map([['d', parseDevto(devtoJson)]]));
    expect(card.title).toBe('Shorter');
    expect(card.excerpt).toBe('Summary');
    expect(card.meta).toContain('6 min read');
  });

  it('drops an enriched entry with nothing to show when the fetch failed', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(
      resolvePinned([entry({ id: 'd', platform: 'devto', url: 'https://dev.to/u/p' })], posts),
    ).toEqual([]);
    vi.restoreAllMocks();
  });

  it('sorts by `order`, then newest first', () => {
    const li = (id: string, published: string, order?: number) =>
      entry({
        id,
        platform: 'linkedin',
        url: `https://linkedin.com/${id}`,
        excerpt: id,
        published,
        order,
      });
    const cards = resolvePinned(
      [li('old', '2025-01-01'), li('new', '2026-01-01'), li('first', '2020-01-01', 1)],
      posts,
    );
    expect(cards.map((c) => c.id)).toEqual(['first', 'new', 'old']);
  });

  it('uses `source` as the label of a generic link', () => {
    const [card] = resolvePinned(
      [
        entry({
          id: 'm',
          platform: 'link',
          url: 'https://medium.com/p',
          title: 'T',
          source: 'Medium',
        }),
      ],
      posts,
    );
    expect(card.label).toBe('Medium');
  });
});

describe('linkContext', () => {
  it('uses the title, or a word-boundary clip of the excerpt', () => {
    expect(linkContext({ title: 'Title' })).toBe('Title');
    expect(linkContext({ excerpt: 'one two three four' }, 10)).toBe('one two…');
  });
});

describe('fetchRemote', () => {
  let cacheFile: string;
  beforeEach(async () => {
    cacheFile = join(await mkdtemp(join(tmpdir(), 'pinned-')), 'pinned.json');
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  const devto = entry({ id: 'd', platform: 'devto', url: 'https://dev.to/u/p' });

  it('fetches, parses and caches; skips hand-written platforms', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(ok(devtoJson));
    const li = entry({
      id: 'l',
      platform: 'linkedin',
      url: 'https://linkedin.com/1',
      excerpt: 'x',
    });
    const remote = await fetchRemote([devto, li], { fetchImpl, cacheFile });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(remote.get('d')?.title).toBe('From DEV');
    expect(remote.has('l')).toBe(false);
    expect(Object.keys(JSON.parse(await readFile(cacheFile, 'utf8')))).toEqual([
      'https://dev.to/api/articles/u/p',
    ]);
  });

  it('serves a fresh cache without the network', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(ok(devtoJson));
    await fetchRemote([devto], { fetchImpl, cacheFile, now: () => 0 });
    await fetchRemote([devto], { fetchImpl, cacheFile, now: () => 10, ttlMs: 100 });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('falls back to a stale cache, then to nothing, without throwing', async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new Error('offline'));
    expect((await fetchRemote([devto], { fetchImpl, cacheFile })).size).toBe(0);
    await writeFile(
      cacheFile,
      JSON.stringify({ 'https://dev.to/api/articles/u/p': { fetchedAt: 0, json: devtoJson } }),
    );
    const remote = await fetchRemote([devto], {
      fetchImpl,
      cacheFile,
      now: () => 10 ** 9,
      ttlMs: 1,
    });
    expect(remote.get('d')?.title).toBe('From DEV');
  });
});
