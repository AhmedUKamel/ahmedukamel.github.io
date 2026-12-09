import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { z } from 'astro/zod';
import { GITHUB_LOGIN } from './site';

/** Build-time only: the token and the GitHub API never reach the browser. */
export interface PinnedRepo {
  name: string;
  description: string | null;
  url: string;
  stars: number;
  pushedAt: string;
  language: { name: string; color: string | null } | null;
}

const QUERY = `
query ($login: String!) {
  user(login: $login) {
    pinnedItems(first: 6, types: REPOSITORY) {
      nodes {
        ... on Repository {
          name description url stargazerCount pushedAt
          primaryLanguage { name color }
        }
      }
    }
  }
}`;

const repoSchema = z.object({
  name: z.string(),
  description: z.string().nullable(),
  url: z.url(),
  stargazerCount: z.number(),
  pushedAt: z.string(),
  primaryLanguage: z.object({ name: z.string(), color: z.string().nullable() }).nullable(),
});

const responseSchema = z.object({
  data: z.object({
    user: z.object({ pinnedItems: z.object({ nodes: z.array(z.unknown()) }) }),
  }),
});

/** Validates a GraphQL response. Nodes that are not repositories (empty `{}` fragments) are skipped. */
export function parsePinned(json: unknown): PinnedRepo[] {
  const { data } = responseSchema.parse(json);
  return data.user.pinnedItems.nodes.flatMap((node) => {
    const parsed = repoSchema.safeParse(node);
    if (!parsed.success) return [];
    const r = parsed.data;
    return [
      {
        name: r.name,
        description: r.description,
        url: r.url,
        stars: r.stargazerCount,
        pushedAt: r.pushedAt,
        language: r.primaryLanguage,
      },
    ];
  });
}

interface Options {
  token?: string;
  login?: string;
  fetchImpl?: typeof fetch;
  cacheFile?: string;
  now?: () => number;
  ttlMs?: number;
}

const DEFAULT_CACHE = join(process.cwd(), 'node_modules/.cache/github.json');

async function readCache(file: string, login: string) {
  try {
    const cached = JSON.parse(await readFile(file, 'utf8')) as {
      fetchedAt: number;
      login: string;
      repos: PinnedRepo[];
    };
    return cached.login === login && Array.isArray(cached.repos) ? cached : null;
  } catch {
    return null;
  }
}

/**
 * Pinned repositories for the home page strip. Never throws: with no token, or when the API fails,
 * it falls back to the last cached response and finally to `[]` (the strip is then hidden).
 */
export async function loadPinnedRepos(options: Options = {}): Promise<PinnedRepo[]> {
  const {
    token = process.env.GH_READ_TOKEN,
    login = GITHUB_LOGIN,
    fetchImpl = fetch,
    cacheFile = DEFAULT_CACHE,
    now = Date.now,
    ttlMs = 60 * 60 * 1000,
  } = options;

  const cached = await readCache(cacheFile, login);
  if (cached && now() - cached.fetchedAt < ttlMs) return cached.repos;
  if (!token) {
    console.info('[github] GH_READ_TOKEN is not set; skipping the open-source strip.');
    return cached?.repos ?? [];
  }

  try {
    const res = await fetchImpl('https://api.github.com/graphql', {
      method: 'POST',
      headers: { authorization: `bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify({ query: QUERY, variables: { login } }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`GitHub API responded ${res.status}`);
    const repos = parsePinned(await res.json());
    await mkdir(dirname(cacheFile), { recursive: true });
    await writeFile(cacheFile, JSON.stringify({ fetchedAt: now(), login, repos }));
    return repos;
  } catch (error) {
    console.warn(`[github] could not load pinned repositories: ${(error as Error).message}`);
    return cached?.repos ?? [];
  }
}
