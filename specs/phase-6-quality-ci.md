# Phase 6 — Quality Gates & CI

**Goal:** Make regressions in correctness, performance, accessibility, and links impossible to merge unnoticed, with minimal maintenance.

---

## 1. Local tooling

| Tool | Config file | Purpose |
|---|---|---|
| Prettier + `prettier-plugin-astro` | `.prettierrc` | Formatting (`.astro`, `.ts`, `.css`, `.md`, `.mdx`, `.json`) |
| Stylelint + `stylelint-config-standard` + `postcss-html` | `.stylelintrc.json` | CSS quality + design-token enforcement |
| ESLint + `eslint-plugin-astro` + `typescript-eslint` | `eslint.config.js` | Script correctness |
| `astro check` | — | Type-check `.astro` + content schema |
| Vitest | `vitest.config.ts` | Unit tests for `lib/` (dates, palette ranking, schema helpers) |
| Playwright + `@axe-core/playwright` | `playwright.config.ts` | E2E smoke + accessibility |
| Lefthook (or Husky + lint-staged) | `lefthook.yml` | Pre-commit: prettier + stylelint on staged files |

### 1.1 Stylelint rules enforcing the design system

```json
{
  "extends": ["stylelint-config-standard"],
  "overrides": [{ "files": ["**/*.astro"], "customSyntax": "postcss-html" }],
  "rules": {
    "color-no-hex": [true, { "severity": "error" }],
    "function-disallowed-list": ["rgb", "rgba", "hsl", "hsla"],
    "declaration-no-important": true,
    "selector-max-id": 0,
    "selector-max-specificity": "0,2,1",
    "max-nesting-depth": 2,
    "declaration-property-value-disallowed-list": {
      "/^(margin|padding|gap)/": ["/^\\d+px$/"],
      "font-size": ["/px$/"]
    }
  },
  "ignoreFiles": ["src/styles/tokens.css", "src/styles/reset.css", "dist/**"]
}
```

(`tokens.css` is the only place raw values are allowed; the reduced-motion `!important` block uses a `/* stylelint-disable-next-line */`.)

### 1.2 Unit tests (minimum)

- `lib/dates.ts`: `formatRange('2023-03')` → `Mar 2023 – Present`; `formatRange('2022-01','2022-12')`; `formatDuration` month/year pluralisation; UTC boundary (Jan) doesn't shift to previous year.
- Palette ranking: prefix > word-start > subsequence; empty query returns all in group order.
- Schema: a fixture with a bad `YYYY-MM` fails `safeParse`.

### 1.3 E2E smoke (`tests/e2e/smoke.spec.ts`)

Against `astro preview`:

1. `/` returns 200, has one `h1`, all section ids present.
2. Nav click on "Experience" scrolls and sets `aria-current`.
3. Theme toggle cycles and persists after reload; no wrong-theme flash (screenshot at `domcontentloaded`).
4. Mobile viewport: menu opens, Esc closes, focus returns.
5. `Ctrl+K` opens palette, typing a project name + Enter navigates to its case study.
6. Contact form: empty submit shows inline errors, no network request; valid submit with **mocked** route (`page.route('**/api.web3forms.com/**', …)`) shows success panel.
7. Every `/projects/<slug>` returns 200 and has OG meta.
8. axe scan (light + dark) for each of the above pages/states.

## 2. CI workflow (`.github/workflows/ci.yml`)

Runs on `pull_request` and `push` to `main`.

```yaml
name: CI
on:
  pull_request:
  push:
    branches: [main]

jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with: { node-version-file: .nvmrc, cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - run: pnpm lint
      - run: pnpm check
      - run: pnpm test            # vitest
      - run: pnpm build
        env:
          PUBLIC_WEB3FORMS_KEY: ${{ vars.PUBLIC_WEB3FORMS_KEY }}
      - uses: actions/upload-artifact@v4
        with: { name: dist, path: dist }

  e2e:
    needs: verify
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with: { node-version-file: .nvmrc, cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - uses: actions/download-artifact@v4
        with: { name: dist, path: dist }
      - run: pnpm exec playwright install --with-deps chromium
      - run: pnpm exec playwright test

  lighthouse:
    needs: verify
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/download-artifact@v4
        with: { name: dist, path: dist }
      - run: npx @lhci/cli@0.x autorun   # pin the current major at implementation time

  links:
    needs: verify
    runs-on: ubuntu-latest
    steps:
      - uses: actions/download-artifact@v4
        with: { name: dist, path: dist }
      - uses: lycheeverse/lychee-action@v2
        with:
          args: --no-progress --offline=false --exclude-mail --accept 200,206,429 --root-dir dist dist/**/*.html
          fail: true
```

The deploy workflow (Phase 0) SHOULD depend on CI passing: either merge via required status checks (branch protection on `main` requiring `verify`, `e2e`, `lighthouse`, `links`) or convert `deploy.yml` to `workflow_run` on CI success.

### 2.1 Lighthouse CI config (`lighthouserc.json`)

```json
{
  "ci": {
    "collect": {
      "staticDistDir": "./dist",
      "url": ["/", "/projects/<first-featured-slug>", "/404"],
      "numberOfRuns": 3,
      "settings": { "preset": "mobile" }
    },
    "assert": {
      "assertions": {
        "categories:performance":   ["error", { "minScore": 0.95 }],
        "categories:accessibility": ["error", { "minScore": 1 }],
        "categories:best-practices":["error", { "minScore": 1 }],
        "categories:seo":           ["error", { "minScore": 1 }],
        "largest-contentful-paint": ["error", { "maxNumericValue": 1800 }],
        "cumulative-layout-shift":  ["error", { "maxNumericValue": 0.02 }],
        "total-blocking-time":      ["error", { "maxNumericValue": 100 }],
        "resource-summary:script:size":     ["error", { "maxNumericValue": 51200 }],
        "resource-summary:total:size":      ["warn",  { "maxNumericValue": 512000 }]
      }
    },
    "upload": { "target": "temporary-public-storage" }
  }
}
```

Replace `<first-featured-slug>` with a real slug, or generate the URL list in a pre-step from `dist/projects/*.html`.

### 2.2 Bundle budget check

Small script `scripts/check-budgets.mjs` run after build: gzip-size every `dist/**/*.{js,css}`; fail if eager JS on `/` > 15 KB or any page's CSS > 20 KB.

## 3. Repository hygiene

- `.github/pull_request_template.md` with: summary, screenshots (light + dark, mobile + desktop), manual a11y checklist (Phase 5 §6), "content-only change?" checkbox.
- `.github/dependabot.yml`: weekly npm + github-actions updates, grouped minor/patch.
- `README.md` (repo root): what the site is, local dev (`pnpm i && pnpm dev`), how to add a project (copy `_template.mdx`), how to update experience/skills (edit `src/data/*.json`), deploy notes.
- `.editorconfig`, `.nvmrc`, `.gitignore` (`node_modules`, `dist`, `.astro`, `.env*`, `test-results`, `playwright-report`).
- `LICENSE`: code MIT (existing); add a note that **content** (text, images, résumé) is © Ahmed Kamel, all rights reserved.

## 4. Analytics & monitoring (privacy-friendly)

Pick one (no cookie banner needed for any):

| Option | Cost | Notes |
|---|---|---|
| **Cloudflare Web Analytics** (recommended if DNS is on Cloudflare) | Free | Single beacon script, Core Web Vitals RUM included |
| Umami Cloud | Free tier | Custom events |
| Plausible | Paid | Polished |

Track custom events (if supported): `resume_download`, `contact_submit_success`, `case_study_open:<slug>`, `palette_open`, `email_copy`. Load the script with `defer`; exclude from Lighthouse runs via a `PUBLIC_ANALYTICS` env flag off in CI.

Uptime: free monitor (UptimeRobot / Better Stack) on `https://ahmedukamel.me` and the résumé URL.

## Acceptance Criteria

- [ ] `pnpm lint && pnpm check && pnpm test && pnpm build` pass locally and in CI.
- [ ] Introducing a hex color in a component, a broken internal link, or an a11y violation each fails CI (verify with throwaway commits).
- [ ] Lighthouse CI assertions pass for all listed URLs.
- [ ] Branch protection on `main` requires CI checks.
- [ ] Dependabot and PR template present.
- [ ] Analytics records a page view and a `resume_download` event in production.

## Out of Scope

Visual regression testing (MAY be added later with Playwright screenshots), staging environments.
