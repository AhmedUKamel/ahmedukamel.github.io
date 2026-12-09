import { expect, test } from '@playwright/test';
import { SECTION_IDS, form, formReady, projectSlugs, setStoredTheme } from './helpers';

test.describe('home page', () => {
  test('renders one h1 and every section', async ({ page }) => {
    const res = await page.goto('/');
    expect(res?.status()).toBe(200);
    await expect(page.locator('h1')).toHaveCount(1);
    for (const id of SECTION_IDS) await expect(page.locator(`section#${id}`)).toHaveCount(1);
  });

  test('nav click scrolls and marks the link current', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    const link = page.getByRole('navigation', { name: 'Primary' }).getByRole('link', {
      name: 'Experience',
    });
    await link.click();
    await expect(link).toHaveAttribute('aria-current', 'true');
    await expect(page.locator('#experience')).toBeInViewport();
  });
});

test.describe('theme', () => {
  test('toggle cycles system → light → dark and persists across reload', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const toggle = page.locator('[data-theme-toggle]').first();
    const root = page.locator('html');

    await expect(toggle).toHaveAttribute('data-mode', 'system');
    await toggle.click();
    await expect(root).toHaveAttribute('data-theme', 'light');
    await toggle.click();
    await expect(root).toHaveAttribute('data-theme', 'dark');

    await page.reload();
    await expect(root).toHaveAttribute('data-theme', 'dark');
    await toggle.click();
    await expect(root).not.toHaveAttribute('data-theme', /.+/);
    expect(await page.evaluate(() => localStorage.getItem('theme'))).toBeNull();
  });

  test('no wrong-theme flash: the stored theme is applied before first paint', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await setStoredTheme(page, 'dark');
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const [r, g, b] = bg.match(/\d+/g)!.map(Number);
    expect((r + g + b) / 3, `body background ${bg} should be dark`).toBeLessThan(80);
  });
});

test.describe('mobile menu', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('opens, closes on Escape and restores focus', async ({ page }) => {
    await page.goto('/');
    const open = page.locator('[data-menu-open]');
    const menu = page.locator('dialog[data-mobile-nav]');
    await open.click();
    await expect(menu).toBeVisible();
    await expect(open).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(open).toBeFocused();
    await expect(open).toHaveAttribute('aria-expanded', 'false');
  });
});

test.describe('command palette', () => {
  test('Ctrl+K opens, filters, and Enter navigates to the case study', async ({ page }) => {
    await page.goto('/');
    const commands: { group: string; label: string; href: string }[] = JSON.parse(
      (await page.locator('#cmdk-data').textContent())!,
    );
    const project = commands.find((c) => c.group === 'Projects')!;

    await page.keyboard.press('Control+k');
    const dialog = page.getByRole('dialog', { name: 'Command palette' });
    await expect(dialog).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Search commands' })).toBeFocused();

    await page.keyboard.type(project.label);
    await expect(page.getByRole('option').first()).toContainText(project.label);
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(new RegExp(`${project.href}$`));
    await expect(page.locator('h1')).toHaveCount(1);
  });

  test('Escape closes and returns focus to the opener', async ({ page }) => {
    await page.goto('/');
    const trigger = page.locator('[data-cmdk-open]').first();
    await trigger.focus();
    await page.keyboard.press('Control+k');
    await expect(page.getByRole('dialog', { name: 'Command palette' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Command palette' })).toBeHidden();
    await expect(trigger).toBeFocused();
  });
});

test.describe('contact form', () => {
  const ENDPOINT = 'https://api.web3forms.com/submit';

  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await formReady(page);
    // The suite must not depend on whether the build had a Web3Forms key; the script reads this at submit time.
    await page.evaluate((url) => {
      document.querySelector<HTMLFormElement>('#contact-form')!.dataset.endpoint = url;
    }, ENDPOINT);
  });

  test('empty submit shows inline errors and makes no network request', async ({ page }) => {
    let requests = 0;
    await page.route('**/api.web3forms.com/**', (route) => {
      requests++;
      return route.abort();
    });
    await form(page)
      .getByRole('button', { name: /send message/i })
      .click();
    await expect(page.locator('#cf-name-error')).toHaveText('Enter your name.');
    await expect(page.locator('#cf-email-error')).toHaveText('Enter your email address.');
    await expect(page.locator('#cf-message-error')).toHaveText('Enter a message.');
    await expect(page.locator('#cf-name')).toBeFocused();
    await expect(page.locator('#cf-name')).toHaveAttribute('aria-invalid', 'true');
    expect(requests).toBe(0);
  });

  test('valid submit posts JSON and shows the success panel', async ({ page }) => {
    let body: Record<string, string> | undefined;
    await page.route('**/api.web3forms.com/**', (route) => {
      body = route.request().postDataJSON();
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });
    await form(page).getByLabel('Name').fill('Test User');
    await form(page).getByLabel('Email').fill('test@example.com');
    await form(page).getByLabel('Message').fill('Hello, this is a long enough message.');
    await form(page)
      .getByRole('button', { name: /send message/i })
      .click();
    await expect(page.getByRole('heading', { name: 'Thanks, Test User!' })).toBeVisible();
    expect(body).toMatchObject({ name: 'Test User', email: 'test@example.com' });
  });

  test('a failed request keeps the form and offers a mailto fallback', async ({ page }) => {
    await page.route('**/api.web3forms.com/**', (route) =>
      route.fulfill({ status: 500, body: '{}' }),
    );
    await form(page).getByLabel('Name').fill('Test User');
    await form(page).getByLabel('Email').fill('test@example.com');
    await form(page).getByLabel('Message').fill('Hello, this is a long enough message.');
    await form(page)
      .getByRole('button', { name: /send message/i })
      .click();
    await expect(page.locator('#cf-status')).toContainText('did not go through');
    await expect(page.getByRole('link', { name: 'email me directly' })).toHaveAttribute(
      'href',
      /^mailto:/,
    );
    await expect(form(page).getByLabel('Message')).toHaveValue(/long enough/);
  });
});

test.describe('case studies', () => {
  test('there is at least one case study', () => {
    expect(projectSlugs.length).toBeGreaterThan(0);
  });

  for (const slug of projectSlugs) {
    test(`/projects/${slug} returns 200 with OG meta`, async ({ page, request }) => {
      const res = await page.goto(`/projects/${slug}`);
      expect(res?.status()).toBe(200);
      await expect(page.locator('h1')).toHaveCount(1);
      for (const prop of ['og:title', 'og:description', 'og:image', 'og:url']) {
        await expect(page.locator(`meta[property="${prop}"]`)).toHaveAttribute('content', /.+/);
      }
      await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', /.+/);
      const image = await page.locator('meta[property="og:image"]').getAttribute('content');
      expect(image).toMatch(/^https:\/\/ahmedukamel\.me\/og\/projects\//);
      const png = await request.get(new URL(image!).pathname);
      expect(png.status()).toBe(200);
    });
  }

  test('unknown routes serve the 404 page', async ({ page }) => {
    const res = await page.goto('/definitely-not-a-page');
    expect(res?.status()).toBe(404);
    await expect(page.locator('h1')).toHaveCount(1);
  });
});
