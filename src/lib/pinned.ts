import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { z } from 'astro/zod';

/**
 * Pinned posts: a hand-curated list of posts from this site and elsewhere (LinkedIn, X, DEV, YouTube,
 * any other link), rendered as static cards. No third-party embed scripts reach the browser: DEV and
 * YouTube entries are filled in at build time from their public APIs, the rest are written by hand.
 */

export const PLATFORMS = {
  site: { label: 'Blog', icon: 'lucide:pen-line', social: null },
  linkedin: { label: 'LinkedIn', icon: 'simple-icons:linkedin', social: 'linkedin' },
  x: { label: 'X', icon: 'simple-icons:x', social: 'x' },
  devto: { label: 'DEV', icon: 'simple-icons:devdotto', social: 'devto' },
  youtube: { label: 'YouTube', icon: 'simple-icons:youtube', social: 'youtube' },
  link: { label: 'Article', icon: 'lucide:link', social: null },
} as const;
export type Platform = keyof typeof PLATFORMS;

/** Platforms whose title (and more) can be fetched at build time, so only `url` is required. */
const ENRICHED: Platform[] = ['devto', 'youtube'];

const isoDay = z.coerce.date();

export const pinnedSchema = z
  .object({
    id: z.string(),
    platform: z.enum(Object.keys(PLATFORMS) as [Platform, ...Platform[]]),
    /** `site` only: slug of a post in `src/content/posts`. */
    post: z.string().optional(),
    url: z.url().optional(),
    title: z.string().max(120).optional(),
    /** The post text (LinkedIn/X) or a one-line summary. Clamped to four lines on the card. */
    excerpt: z.string().max(400).optional(),
    published: isoDay.optional(),
    /** Language of the post itself, so Arabic posts read right-to-left on the English page. */
    lang: z.enum(['en', 'ar']).default('en'),
    /** For a generic `link`: the site name shown on the card, e.g. "Medium". */
    source: z.string().optional(),
    order: z.number().default(999),
  })
  .refine((p) => (p.platform === 'site') === Boolean(p.post), {
    message: '`post` is required for platform "site" and not allowed otherwise',
  })
  .refine((p) => p.platform === 'site' || p.url, { message: '`url` is required' })
  .refine((p) => p.platform === 'site' || ENRICHED.includes(p.platform) || p.excerpt || p.title, {
    message: 'Hand-written entries need an `excerpt` or a `title`',
  });
export type PinnedEntry = z.infer<typeof pinnedSchema>;

/** What a card renders. */
export interface PinnedCard {
  id: string;
  platform: Platform;
  /** Label shown on the card: the platform, or `source` for a generic link. */
  label: string;
  icon: string;
  href: string;
  external: boolean;
  title?: string;
  excerpt?: string;
  published?: Date;
  lang: 'en' | 'ar';
  /** Short facts such as "6 min read" or "12 reactions". */
  meta: string[];
}

export interface SitePost {
  id: string;
  title: string;
  description: string;
  published: Date;
  minutes: number;
}

export interface Remote {
  title?: string;
  excerpt?: string;
  published?: Date;
  meta: string[];
}

// ---- remote enrichment -------------------------------------------------------------------------

const devtoSchema = z.object({
  title: z.string(),
  description: z.string().nullish(),
  published_at: z.string().nullish(),
  reading_time_minutes: z.number().nullish(),
  public_reactions_count: z.number().nullish(),
  comments_count: z.number().nullish(),
});

export function parseDevto(json: unknown): Remote {
  const a = devtoSchema.parse(json);
  const meta: string[] = [];
  if (a.reading_time_minutes) meta.push(`${a.reading_time_minutes} min read`);
  if (a.public_reactions_count) meta.push(plural(a.public_reactions_count, 'reaction'));
  if (a.comments_count) meta.push(plural(a.comments_count, 'comment'));
  return {
    title: a.title,
    excerpt: a.description || undefined,
    published: a.published_at ? new Date(a.published_at) : undefined,
    meta,
  };
}

const oembedSchema = z.object({ title: z.string(), author_name: z.string().nullish() });

export function parseYoutube(json: unknown): Remote {
  const v = oembedSchema.parse(json);
  return { title: v.title, meta: [] };
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** `https://dev.to/user/slug-123` → API URL for that article, or `null` for a non-article URL. */
export function devtoApiUrl(url: string): string | null {
  const { hostname, pathname } = new URL(url);
  const m = pathname.match(/^\/([^/]+)\/([^/]+)\/?$/);
  return hostname === 'dev.to' && m ? `https://dev.to/api/articles/${m[1]}/${m[2]}` : null;
}

export const youtubeApiUrl = (url: string) =>
  `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`;

interface FetchOptions {
  fetchImpl?: typeof fetch;
  cacheFile?: string;
  now?: () => number;
  ttlMs?: number;
}

const DEFAULT_CACHE = join(process.cwd(), 'node_modules/.cache/pinned.json');
type Cache = Record<string, { fetchedAt: number; json: unknown }>;

async function readCache(file: string): Promise<Cache> {
  try {
    const parsed: unknown = JSON.parse(await readFile(file, 'utf8'));
    return parsed && typeof parsed === 'object' ? (parsed as Cache) : {};
  } catch {
    return {};
  }
}

/**
 * Fetches build-time metadata for DEV / YouTube entries. Never throws: on failure it falls back to
 * a stale cached response, then to nothing (the card uses its hand-written fields).
 */
export async function fetchRemote(
  entries: PinnedEntry[],
  options: FetchOptions = {},
): Promise<Map<string, Remote>> {
  const {
    fetchImpl = fetch,
    cacheFile = DEFAULT_CACHE,
    now = Date.now,
    ttlMs = 6 * 60 * 60 * 1000,
  } = options;
  const cache = await readCache(cacheFile);
  const out = new Map<string, Remote>();
  let dirty = false;

  for (const e of entries) {
    if (!e.url) continue;
    const api =
      e.platform === 'devto'
        ? devtoApiUrl(e.url)
        : e.platform === 'youtube'
          ? youtubeApiUrl(e.url)
          : null;
    if (!api) continue;
    const parse = e.platform === 'devto' ? parseDevto : parseYoutube;

    const hit = cache[api];
    let json = hit && now() - hit.fetchedAt < ttlMs ? hit.json : undefined;
    if (json === undefined) {
      try {
        const res = await fetchImpl(api, {
          headers: { accept: 'application/json' },
          signal: AbortSignal.timeout(8_000),
        });
        if (!res.ok) throw new Error(`responded ${res.status}`);
        json = await res.json();
        cache[api] = { fetchedAt: now(), json };
        dirty = true;
      } catch (error) {
        console.warn(`[pinned] could not load ${e.url}: ${(error as Error).message}`);
        json = hit?.json;
      }
    }
    if (json === undefined) continue;
    try {
      out.set(e.id, parse(json));
    } catch {
      console.warn(`[pinned] unexpected response for ${e.url}; using the hand-written fields.`);
    }
  }

  if (dirty) {
    await mkdir(dirname(cacheFile), { recursive: true });
    await writeFile(cacheFile, JSON.stringify(cache));
  }
  return out;
}

// ---- resolution --------------------------------------------------------------------------------

/**
 * Turns entries into cards, in `order` then newest-first. Hand-written fields win over fetched ones,
 * so a title can be shortened without losing the live reaction count. A `site` entry that points at
 * a missing (or draft) post throws, so a typo fails the build instead of silently dropping the card.
 */
export function resolvePinned(
  entries: PinnedEntry[],
  posts: Map<string, SitePost>,
  remote: Map<string, Remote> = new Map(),
): PinnedCard[] {
  const cards = entries.flatMap((e): PinnedCard[] => {
    const platform = PLATFORMS[e.platform];
    const base = {
      id: e.id,
      platform: e.platform,
      label: e.platform === 'link' && e.source ? e.source : platform.label,
      icon: platform.icon,
      lang: e.lang,
    };

    if (e.platform === 'site') {
      const post = posts.get(e.post!);
      if (!post) throw new Error(`[pinned] "${e.id}" points at unknown or draft post "${e.post}"`);
      return [
        {
          ...base,
          href: `/writing/${post.id}`,
          external: false,
          title: e.title ?? post.title,
          excerpt: e.excerpt ?? post.description,
          published: e.published ?? post.published,
          meta: [`${post.minutes} min read`],
        },
      ];
    }

    const r = remote.get(e.id);
    const card: PinnedCard = {
      ...base,
      href: e.url!,
      external: true,
      title: e.title ?? r?.title,
      excerpt: e.excerpt ?? r?.excerpt,
      published: e.published ?? r?.published,
      meta: r?.meta ?? [],
    };
    if (!card.title && !card.excerpt) {
      console.warn(`[pinned] "${e.id}" has no title or excerpt (fetch failed?); skipping it.`);
      return [];
    }
    return [card];
  });

  const order = new Map(entries.map((e) => [e.id, e.order]));
  return cards.sort(
    (a, b) =>
      order.get(a.id)! - order.get(b.id)! ||
      (b.published?.getTime() ?? 0) - (a.published?.getTime() ?? 0),
  );
}

/** Short accessible context for a card's link when the post has no title. */
export function linkContext(card: Pick<PinnedCard, 'title' | 'excerpt'>, max = 60): string {
  const text = (card.title ?? card.excerpt ?? '').replace(/\s+/g, ' ').trim();
  return text.length <= max ? text : `${text.slice(0, max - 1).replace(/\s+\S*$/, '')}…`;
}
