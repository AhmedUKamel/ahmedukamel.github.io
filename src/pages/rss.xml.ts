import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getPosts } from '../lib/posts';
import { SITE_NAME, absoluteUrl } from '../lib/site';

export async function GET(context: APIContext) {
  const posts = await getPosts();
  return rss({
    title: `${SITE_NAME} — Writing`,
    description: 'Notes on backend engineering, distributed systems and building this site.',
    site: context.site!,
    trailingSlash: false,
    customData: '<language>en</language>',
    items: posts.map((p) => ({
      title: p.data.title,
      description: p.data.description,
      pubDate: p.data.published,
      link: absoluteUrl(`/writing/${p.id}`),
      categories: p.data.tags,
    })),
  });
}
