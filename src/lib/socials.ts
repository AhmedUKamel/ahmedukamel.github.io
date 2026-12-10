/** Social links are shown grouped by category, in this order. */
export const SOCIAL_CATEGORIES = ['code', 'social', 'content', 'problem-solving'] as const;
export type SocialCategory = (typeof SOCIAL_CATEGORIES)[number];

/**
 * Sorts by category, keeping the order of `src/data/socials.json` within a category. Takes the
 * file order explicitly rather than trusting the collection's iteration order.
 */
export function sortSocials<T extends { id: string; data: { category: SocialCategory } }>(
  socials: T[],
  fileOrder: string[],
): T[] {
  const rank = (s: T) => SOCIAL_CATEGORIES.indexOf(s.data.category);
  const pos = (s: T) => fileOrder.indexOf(s.id);
  return [...socials].sort((a, b) => rank(a) - rank(b) || pos(a) - pos(b));
}
