import { getCollection } from 'astro:content';
import raw from '../data/socials.json';
import { sortSocials } from './socials';

/** Every social link, grouped by category. Use this instead of `getCollection('socials')`. */
export async function getSocials() {
  return sortSocials(
    await getCollection('socials'),
    raw.map((s) => s.id),
  );
}
