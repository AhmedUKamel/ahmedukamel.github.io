import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, type Page } from '@playwright/test';

/** Slugs of every built case study, derived from `dist/projects/*.html` so the suite never goes stale. */
export const projectSlugs: string[] = readdirSync(
  fileURLToPath(new URL('../../dist/projects', import.meta.url)),
)
  .filter((f) => f.endsWith('.html'))
  .map((f) => f.replace(/\.html$/, ''));

/** Slugs of every built post (`dist/writing/*.html`). */
export const postSlugs: string[] = readdirSync(
  fileURLToPath(new URL('../../dist/writing', import.meta.url)),
)
  .filter((f) => f.endsWith('.html'))
  .map((f) => f.replace(/\.html$/, ''));

/** Pages added by the Phase 7 extensions. */
export const extensionPages = ['/writing', '/uses', '/now', '/resume'];

/** Arabic (7.4) pages: home, `/uses`, `/now` and one case study per English case study. */
export const arabicPages = [
  '/ar',
  '/ar/uses',
  '/ar/now',
  ...projectSlugs.map((s) => `/ar/projects/${s}`),
];

export const SECTION_IDS = ['projects', 'experience', 'skills', 'about', 'contact'];

/** Persist a theme choice before any page script runs (mirrors what the toggle stores). */
export async function setStoredTheme(page: Page, theme: 'light' | 'dark') {
  await page.addInitScript((t) => localStorage.setItem('theme', t), theme);
}

/** The contact form; scoping avoids matches such as the "Email" icon in the contact details. */
export const form = (page: Page) => page.locator('#contact-form');

/** The enhancement script loads when the form nears the viewport; wait until it is attached. */
export async function formReady(page: Page) {
  await form(page).scrollIntoViewIfNeeded();
  await expect(form(page)).toHaveAttribute('data-ready', 'true');
}
