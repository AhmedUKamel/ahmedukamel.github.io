import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import {
  arabicPages,
  extensionPages,
  form,
  formReady,
  postSlugs,
  projectSlugs,
  setStoredTheme,
} from './helpers';

const themes = ['light', 'dark'] as const;

async function expectNoViolations(page: Page, label: string) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(
    violations.map(
      (v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`,
    ),
    `axe violations: ${label}`,
  ).toEqual([]);
}

for (const theme of themes) {
  test.describe(`axe — ${theme}`, () => {
    test.beforeEach(async ({ page }) => {
      // Reduced motion shows every [data-reveal] block, so contrast is measured on final states, not mid-fade.
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await setStoredTheme(page, theme);
    });

    const pages = [
      '/',
      '/404-page-that-does-not-exist',
      ...projectSlugs.map((s) => `/projects/${s}`),
      ...extensionPages,
      ...arabicPages,
      ...postSlugs.map((s) => `/writing/${s}`),
      '/writing/tags/astro',
    ];
    for (const path of pages) {
      test(`${path}`, async ({ page }) => {
        await page.goto(path);
        await expectNoViolations(page, `${path} (${theme})`);
      });
    }

    test('command palette open', async ({ page }) => {
      await page.goto('/');
      await page.keyboard.press('Control+k');
      await expect(page.getByRole('dialog', { name: 'Command palette' })).toBeVisible();
      await expectNoViolations(page, `palette (${theme})`);
    });

    test('contact form with errors', async ({ page }) => {
      await page.goto('/');
      await formReady(page);
      await form(page)
        .getByRole('button', { name: /send message/i })
        .click();
      await expect(page.locator('#cf-name-error')).not.toBeEmpty();
      await expectNoViolations(page, `form errors (${theme})`);
    });

    test('home at mobile width', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto('/');
      await expectNoViolations(page, `home, mobile (${theme})`);
    });

    test('mobile menu open', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto('/');
      await page.locator('[data-menu-open]').click();
      await expect(page.locator('dialog[data-mobile-nav]')).toBeVisible();
      await expectNoViolations(page, `mobile menu (${theme})`);
    });
  });
}
