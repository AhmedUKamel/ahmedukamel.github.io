import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadPinnedRepos, parsePinned } from '../../src/lib/github';

const node = (name: string, extra = {}) => ({
  name,
  description: `${name} repo`,
  url: `https://github.com/AhmedUKamel/${name}`,
  stargazerCount: 3,
  pushedAt: '2026-11-01T10:00:00Z',
  primaryLanguage: { name: 'TypeScript', color: '#3178c6' },
  ...extra,
});
const body = (...nodes: unknown[]) => ({ data: { user: { pinnedItems: { nodes } } } });
const ok = (json: unknown) => new Response(JSON.stringify(json), { status: 200 });

describe('parsePinned', () => {
  it('maps GraphQL fields to the card model', () => {
    expect(parsePinned(body(node('a')))).toEqual([
      {
        name: 'a',
        description: 'a repo',
        url: 'https://github.com/AhmedUKamel/a',
        stars: 3,
        pushedAt: '2026-11-01T10:00:00Z',
        language: { name: 'TypeScript', color: '#3178c6' },
      },
    ]);
  });

  it('allows a missing description and language', () => {
    const [repo] = parsePinned(body(node('a', { description: null, primaryLanguage: null })));
    expect(repo.description).toBeNull();
    expect(repo.language).toBeNull();
  });

  it('skips pinned items that are not repositories (e.g. gists)', () => {
    expect(parsePinned(body({}, node('a')))).toHaveLength(1);
  });

  it('rejects a response with the wrong shape', () => {
    expect(() => parsePinned({ errors: [{ message: 'Bad credentials' }] })).toThrow();
  });
});

describe('loadPinnedRepos', () => {
  let dir: string;
  let cacheFile: string;
  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'gh-'));
    cacheFile = join(dir, 'github.json');
    vi.spyOn(console, 'info').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  it('returns [] without calling the API when there is no token', async () => {
    const fetchImpl = vi.fn();
    expect(await loadPinnedRepos({ token: '', cacheFile, fetchImpl })).toEqual([]);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('sends the token as a bearer header, then caches the result', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(ok(body(node('a'))));
    const repos = await loadPinnedRepos({ token: 't0ken', cacheFile, fetchImpl });
    expect(repos.map((r) => r.name)).toEqual(['a']);
    const init = fetchImpl.mock.calls[0][1] as RequestInit;
    expect((init.headers as Record<string, string>).authorization).toBe('bearer t0ken');
    expect(JSON.parse(await readFile(cacheFile, 'utf8')).repos).toHaveLength(1);
  });

  it('serves a fresh cache without hitting the network', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(ok(body(node('a'))));
    await loadPinnedRepos({ token: 't', cacheFile, fetchImpl, now: () => 1_000 });
    await loadPinnedRepos({ token: 't', cacheFile, fetchImpl, now: () => 2_000, ttlMs: 60_000 });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('refetches once the cache is stale', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(ok(body(node('a'))));
    await loadPinnedRepos({ token: 't', cacheFile, fetchImpl, now: () => 0, ttlMs: 10 });
    await loadPinnedRepos({ token: 't', cacheFile, fetchImpl, now: () => 100, ttlMs: 10 });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('hides the strip (never throws) when the API fails and nothing is cached', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response('nope', { status: 401 }));
    expect(await loadPinnedRepos({ token: 't', cacheFile, fetchImpl })).toEqual([]);
    expect(console.warn).toHaveBeenCalled();
  });

  it('falls back to a stale cache when the API fails', async () => {
    await writeFile(
      cacheFile,
      JSON.stringify({ fetchedAt: 0, login: 'AhmedUKamel', repos: parsePinned(body(node('old'))) }),
    );
    const fetchImpl = vi.fn().mockRejectedValue(new Error('network down'));
    const repos = await loadPinnedRepos({
      token: 't',
      cacheFile,
      fetchImpl,
      now: () => 10 ** 9,
      ttlMs: 1,
    });
    expect(repos.map((r) => r.name)).toEqual(['old']);
  });

  it('ignores a cache written for a different login', async () => {
    await writeFile(cacheFile, JSON.stringify({ fetchedAt: 0, login: 'someone-else', repos: [] }));
    const fetchImpl = vi.fn().mockResolvedValue(ok(body(node('a'))));
    const repos = await loadPinnedRepos({ token: 't', cacheFile, fetchImpl, now: () => 1 });
    expect(repos).toHaveLength(1);
  });
});
