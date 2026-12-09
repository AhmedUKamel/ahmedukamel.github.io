import { expect, test } from '@playwright/test';
import { arabicPages, projectSlugs } from './helpers';

test.describe('Arabic / RTL (7.4)', () => {
  test('English pages stay LTR and advertise the Arabic alternate', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await expect(page.locator('link[rel="alternate"][hreflang="ar"]')).toHaveAttribute(
      'href',
      'https://ahmedukamel.me/ar',
    );
    await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute(
      'href',
      'https://ahmedukamel.me',
    );
  });

  test('/ar is Arabic, right-to-left and self-canonical', async ({ page }) => {
    await page.goto('/ar');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('h1')).toHaveText('أحمد كامل');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://ahmedukamel.me/ar',
    );
    await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'ar_EG');
    await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute(
      'href',
      'https://ahmedukamel.me',
    );
  });

  test('every Arabic page says it is machine-translated and links to English', async ({ page }) => {
    for (const path of arabicPages) {
      await page.goto(path);
      const notice = page.locator('[data-translation-notice]');
      await expect(notice, path).toBeVisible();
      await expect(notice.locator('a[hreflang="en"]'), path).toHaveAttribute('lang', 'en');
    }
  });

  test('in-page navigation keeps the visitor on the Arabic home', async ({ page }) => {
    await page.goto('/ar');
    await expect(page.locator('.nav a[data-nav-link="projects"]')).toHaveAttribute(
      'href',
      '/ar#projects',
    );
    await expect(page.locator('.brand').first()).toHaveAttribute('href', '/ar');
  });

  test('the language switcher keeps the same page when a translation exists', async ({ page }) => {
    await page.goto('/uses');
    await page.locator('[data-lang-switch]').click();
    await expect(page).toHaveURL(/\/ar\/uses$/);
    await page.locator('[data-lang-switch]').click();
    await expect(page).toHaveURL(/\/uses$/);
  });

  test('the switcher falls back to the other home for English-only pages', async ({ page }) => {
    await page.goto('/writing');
    await page.locator('[data-lang-switch]').click();
    await expect(page).toHaveURL(/\/ar$/);
  });

  test('case studies are translated and link between locales', async ({ page }) => {
    const slug = projectSlugs[0];
    await page.goto(`/ar/projects/${slug}`);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute(
      'href',
      `https://ahmedukamel.me/projects/${slug}`,
    );
    await expect(page.locator('main .back a')).toHaveAttribute('href', '/ar#projects');
    const ld = JSON.parse(await page.locator('script[type="application/ld+json"]').innerText());
    expect(ld['@graph'][0].inLanguage).toBe('ar');
  });

  test('Arabic text uses the Arabic font and does not overflow on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto('/ar');
    await page.evaluate(() => document.fonts.ready);
    const usesPlex = await page.evaluate(() =>
      document.fonts.check('16px "IBM Plex Sans Arabic"', 'مرحبا'),
    );
    expect(usesPlex).toBe(true);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('the command palette is Arabic and switches language', async ({ page }) => {
    await page.goto('/ar/uses');
    await page.keyboard.press('Control+k');
    const dialog = page.getByRole('dialog', { name: 'لوحة الأوامر' });
    await expect(dialog).toBeVisible();
    await page.keyboard.type('English');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/uses$/);
  });

  test('the contact form validates in Arabic', async ({ page }) => {
    await page.goto('/ar');
    const form = page.locator('#contact-form');
    await form.scrollIntoViewIfNeeded();
    await expect(form).toHaveAttribute('data-ready', 'true');
    await form.getByRole('button').click();
    await expect(page.locator('#cf-name-error')).toHaveText('أدخل اسمك.');
  });

  test('English-only pages are not offered as alternates', async ({ page }) => {
    await page.goto('/writing');
    await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(0);
  });
});

test('the sitemap lists the Arabic pages with hreflang alternates', async ({ request }) => {
  const xml = await (await request.get('/sitemap-0.xml')).text();
  expect(xml).toContain('<loc>https://ahmedukamel.me/ar</loc>');
  expect(xml).toContain('hreflang="ar-EG"');
});
