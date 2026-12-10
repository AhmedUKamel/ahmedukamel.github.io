import { describe, expect, it } from 'vitest';
import raw from '../../src/data/socials.json';
import { SOCIAL_CATEGORIES, sortSocials, type SocialCategory } from '../../src/lib/socials';

const entry = (id: string, category: SocialCategory) => ({ id, data: { category } });

describe('sortSocials', () => {
  it('groups by category order, keeping file order inside a group', () => {
    const file = ['leetcode', 'x', 'github', 'linkedin', 'codeforces'];
    const sorted = sortSocials(
      [
        entry('leetcode', 'problem-solving'),
        entry('x', 'social'),
        entry('github', 'code'),
        entry('linkedin', 'social'),
        entry('codeforces', 'problem-solving'),
      ],
      file,
    );
    expect(sorted.map((s) => s.id)).toEqual(['github', 'x', 'linkedin', 'leetcode', 'codeforces']);
  });

  it('socials.json keeps each category contiguous', () => {
    const cats = raw.map((s) => SOCIAL_CATEGORIES.indexOf(s.category as SocialCategory));
    expect(cats.every((c) => c >= 0)).toBe(true);
    expect(cats).toEqual([...cats].sort((a, b) => a - b));
  });
});
