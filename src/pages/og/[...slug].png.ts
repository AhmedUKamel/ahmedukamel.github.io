import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection } from 'astro:content';
import { renderOg, type OgCard } from '../../lib/og';
import { profile } from '../../lib/profile';
import { clip } from '../../lib/site';

export const getStaticPaths = (async () => {
  const projects = await getCollection('projects', (p) => !p.data.draft);
  const home: OgCard = {
    title: profile.name,
    subtitle: profile.headline,
    highlight: profile.role,
    footer: profile.keywords.slice(1, 5).join(' · '),
  };
  return [
    { params: { slug: 'index' }, props: { card: home } },
    ...projects.map((p) => ({
      params: { slug: `projects/${p.id}` },
      props: {
        card: {
          title: p.data.title,
          subtitle: clip(p.data.tagline, 110),
          highlight:
            p.data.impact ??
            (p.data.metrics[0] && `${p.data.metrics[0].value} ${p.data.metrics[0].label}`),
          footer: p.data.stack.slice(0, 4).join(' · '),
          titleSize: p.data.title.length > 24 ? 60 : 72,
        } satisfies OgCard,
      },
    })),
  ];
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const png = await renderOg(props.card as OgCard);
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
