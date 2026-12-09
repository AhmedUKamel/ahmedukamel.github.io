import { expect, test } from '@playwright/test';
import { postSlugs } from './helpers';

const post = postSlugs[0];

test.describe('writing', () => {
  test('the list links to each post and advertises the RSS feed', async ({ page }) => {
    await page.goto('/writing');
    await expect(page.getByRole('heading', { level: 1, name: 'Writing' })).toBeVisible();
    await expect(page.locator(`main a[href="/writing/${post}"]`)).toBeVisible();
    await expect(page.locator('link[rel="alternate"][type="application/rss+xml"]')).toHaveAttribute(
      'href',
      '/rss.xml',
    );
  });

  test('/rss.xml is well-formed RSS with absolute links', async ({ request }) => {
    const res = await request.get('/rss.xml');
    expect(res.status()).toBe(200);
    const xml = await res.text();
    expect(xml).toMatch(/^<\?xml/);
    expect(xml).toContain('<rss version="2.0">');
    expect(xml).toContain(`<link>https://ahmedukamel.me/writing/${post}</link>`);
    expect(xml).toMatch(/<pubDate>[A-Z][a-z]{2}, \d{2} [A-Z][a-z]{2} \d{4}/);
  });

  test('a post has article meta, JSON-LD and an OG image that exists', async ({
    page,
    request,
  }) => {
    await page.goto(`/writing/${post}`);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      `https://ahmedukamel.me/writing/${post}`,
    );
    const ld = JSON.parse(await page.locator('script[type="application/ld+json"]').innerText());
    expect(ld['@graph'].map((n: { '@type': string }) => n['@type'])).toEqual([
      'BlogPosting',
      'BreadcrumbList',
    ]);
    const og = await page.locator('meta[property="og:image"]').getAttribute('content');
    const res = await request.get(new URL(og!).pathname);
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toBe('image/png');
  });

  test('headings are anchor links to their own id', async ({ page }) => {
    await page.goto(`/writing/${post}`);
    const h2 = page.locator('.prose h2').first();
    const id = await h2.getAttribute('id');
    await expect(h2.locator('a.anchor')).toHaveAttribute('href', `#${id}`);
  });

  test('table of contents: sticky rail on wide screens, collapsible block on narrow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`/writing/${post}`);
    await expect(page.getByRole('complementary', { name: 'Table of contents' })).toBeVisible();
    await expect(page.locator('.toc-inline')).toBeHidden();

    await page.setViewportSize({ width: 800, height: 900 });
    await expect(page.getByRole('complementary', { name: 'Table of contents' })).toBeHidden();
    await expect(page.locator('.toc-inline')).toBeVisible();
  });

  test('code blocks show a filename tab and the copy button copies the code', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(`/writing/${post}`);
    const block = page.locator('.code').first();
    await expect(block.locator('.code-title')).not.toBeEmpty();
    const copy = block.getByRole('button', { name: 'Copy' });
    await expect(copy).toBeVisible();
    await copy.click();
    await expect(block.getByRole('button', { name: 'Copied' })).toBeVisible();
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    expect(clip).toBe((await block.locator('pre').innerText()).replace(/\n$/, ''));
  });

  test('the copy button stays hidden without JavaScript', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto(`/writing/${post}`);
    await expect(page.locator('.code-copy').first()).toBeHidden();
    await ctx.close();
  });

  test('tag pages list their posts', async ({ page }) => {
    await page.goto(`/writing/${post}`);
    await page.locator('main a[href^="/writing/tags/"]').first().click();
    await expect(page.locator(`main a[href="/writing/${post}"]`)).toBeVisible();
  });

  test('home shows the latest-writing strip and the nav link', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator(`#writing a[href="/writing/${post}"]`)).toBeVisible();
    await expect(
      page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Writing' }),
    ).toBeVisible();
    // Strip sits between Skills and About.
    const order = await page.$$eval('main > section', (s) => s.map((e) => e.id));
    expect(order.indexOf('writing')).toBe(order.indexOf('skills') + 1);
    expect(order.indexOf('about')).toBe(order.indexOf('writing') + 1);
  });

  test('the command palette finds writing', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Control+k');
    await page.keyboard.type('rebuilding');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(new RegExp(`/writing/${post}$`));
  });

  test('posts are in the sitemap', async ({ request }) => {
    const xml = await (await request.get('/sitemap-0.xml')).text();
    expect(xml).toContain(`https://ahmedukamel.me/writing/${post}`);
    expect(xml).toContain('https://ahmedukamel.me/writing<');
  });
});

test.describe('/uses and /now', () => {
  test('/uses renders grouped definition lists', async ({ page }) => {
    await page.goto('/uses');
    await expect(page.getByRole('heading', { level: 1, name: 'Uses' })).toBeVisible();
    expect(await page.locator('main dl').count()).toBeGreaterThan(0);
    await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible();
  });

  test('/now shows a prominent last-updated date', async ({ page }) => {
    await page.goto('/now');
    await expect(page.getByRole('heading', { level: 1, name: 'Now' })).toBeVisible();
    await expect(page.locator('.updated time')).toHaveAttribute('datetime', /^\d{4}-\d{2}-\d{2}$/);
  });

  test('both are reachable from the footer and the palette', async ({ page }) => {
    await page.goto('/');
    const footer = page.getByRole('navigation', { name: 'Site' });
    await expect(footer.getByRole('link', { name: 'Uses' })).toHaveAttribute('href', '/uses');
    await expect(footer.getByRole('link', { name: 'Now' })).toHaveAttribute('href', '/now');
    await page.keyboard.press('Control+k');
    await page.keyboard.type('uses');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/uses$/);
  });
});

test.describe('/resume', () => {
  test('is generated from site data with standard ATS headings', async ({ page }) => {
    await page.goto('/resume');
    await expect(page.locator('h1')).toHaveText('Ahmed Kamel');
    for (const name of ['Summary', 'Experience', 'Education', 'Skills']) {
      await expect(page.getByRole('heading', { level: 2, name })).toBeVisible();
    }
    // Single column: no tables, no multi-column layout.
    await expect(page.locator('table')).toHaveCount(0);
  });

  test('stays light on a dark system theme', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/resume');
    const bg = await page.locator('.sheet').evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(bg).toMatch(/^(rgb\(255, 255, 255\)|color\(srgb 1 1 1\)|oklch\(1 0 0\))/);
  });

  test('print styles drop the chrome and use A4', async ({ page }) => {
    await page.goto('/resume');
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('.toolbar')).toBeHidden();
    await expect(page.locator('.sheet')).toHaveCSS('border-top-width', '0px');
    const pdf = await page.pdf({ preferCSSPageSize: true });
    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
    // A4 portrait: 595 × 842 pt.
    const box = /\/MediaBox\s*\[\s*0\s+0\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)/.exec(
      pdf.toString('latin1'),
    );
    expect(box && [Math.round(+box[1]), Math.round(+box[2])]).toEqual([595, 842]);
  });

  test('the PDF it links to is served', async ({ page, request }) => {
    await page.goto('/resume');
    const href = await page.getByRole('link', { name: 'Download PDF' }).getAttribute('href');
    const res = await request.get(href!);
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('pdf');
  });
});
