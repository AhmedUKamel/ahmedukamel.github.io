import { describe, expect, it } from 'vitest';
import { absoluteUrl, clip, ogImagePath } from '../../src/lib/site';

describe('site helpers', () => {
  it('builds absolute URLs without trailing slash or .html', () => {
    expect(absoluteUrl('/')).toBe('https://ahmedukamel.me');
    expect(absoluteUrl('/index.html')).toBe('https://ahmedukamel.me');
    expect(absoluteUrl('/projects/lms.html')).toBe('https://ahmedukamel.me/projects/lms');
  });
  it('maps routes to OG images', () => {
    expect(ogImagePath('/')).toBe('/og/index.png');
    expect(ogImagePath('/projects/lms')).toBe('/og/projects/lms.png');
    expect(ogImagePath('/writing/my-post')).toBe('/og/writing/my-post.png');
    expect(ogImagePath('/writing')).toBe('/og/index.png');
    expect(ogImagePath('/writing/tags/astro')).toBe('/og/index.png');
    expect(ogImagePath('/styleguide')).toBe('/og/index.png');
  });
  it('clips on a word boundary', () => {
    expect(clip('short')).toBe('short');
    const out = clip('word '.repeat(60), 50);
    expect(out.length).toBeLessThanOrEqual(50);
    expect(out.endsWith('…')).toBe(true);
  });
});
