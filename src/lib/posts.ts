import { getCollection, type CollectionEntry } from 'astro:content';
import { byPublishedDesc, isVisible, readingMinutes, tagSlug } from './writing';

export type Post = CollectionEntry<'posts'>;

/** Visible posts, newest first. Drafts only appear under `astro dev`. */
export async function getPosts(): Promise<Post[]> {
  const all = await getCollection('posts', (p) => isVisible(p, import.meta.env.DEV));
  return all.sort(byPublishedDesc);
}

export const minutesFor = (post: Post) => readingMinutes(post.body ?? '');

/** Every tag in use, with its post count, most-used first. */
export async function getTags(): Promise<{ tag: string; slug: string; count: number }[]> {
  const counts = new Map<string, { tag: string; count: number }>();
  for (const p of await getPosts()) {
    for (const tag of p.data.tags) {
      const slug = tagSlug(tag);
      counts.set(slug, {
        tag: counts.get(slug)?.tag ?? tag,
        count: (counts.get(slug)?.count ?? 0) + 1,
      });
    }
  }
  return [...counts]
    .map(([slug, v]) => ({ slug, ...v }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}
