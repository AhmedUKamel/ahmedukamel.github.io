# ahmedukamel.me

Source for [ahmedukamel.me](https://ahmedukamel.me), a static portfolio built with [Astro](https://astro.build): typed content collections, MDX case studies, generated Open Graph images, and almost no client JavaScript.

## Local development

Requires Node 22 (`.nvmrc`) and pnpm.

```sh
pnpm i
pnpm dev          # http://localhost:4321
```

| Command         | What it does                                                           |
| --------------- | ---------------------------------------------------------------------- |
| `pnpm lint`     | Prettier + Stylelint (design-token rules) + ESLint                     |
| `pnpm lint:fix` | Same tools, writing fixes                                              |
| `pnpm check`    | `astro check`: types for `.astro` files and content schemas            |
| `pnpm test`     | Vitest unit tests for `src/lib`                                        |
| `pnpm build`    | `astro check` + static build into `dist/`                              |
| `pnpm budgets`  | Gzip budgets on `dist/` (eager JS ≤ 15 KB on `/`, CSS ≤ 20 KB/page)    |
| `pnpm test:e2e` | Playwright smoke + axe-core accessibility tests against the built site |

E2E tests serve `dist/`, so run `pnpm build` first. One-time browser setup: `pnpm exec playwright install chromium`.

A pre-commit hook ([Lefthook](https://lefthook.dev), installed by `pnpm i`) runs Prettier and Stylelint on staged files.

## Content

- **Add a project:** copy `src/content/projects/_template.mdx` to `src/content/projects/<slug>.mdx` (no leading underscore), fill in the front matter, and set `draft: false`. The case-study page, command-palette entry, sitemap entry and OG image are generated from it.
- **Experience, education, skills, socials, profile:** edit the JSON in `src/data/`. Dates are `YYYY-MM`; a missing `end` means "Present". Schemas live in `src/content.config.ts`, and an invalid value fails the build with a readable error.
- **Résumé:** replace the PDF in `public/resume/`.

## Design rules

Stylelint enforces the design system: no hex or `rgb()`/`hsl()` colors, no `px` for spacing or font sizes, no `!important`, no ID selectors. Raw values live only in `src/styles/tokens.css`.

## CI and deploy

- `.github/workflows/ci.yml` runs on pull requests and pushes to `main`: `verify` (lint, check, unit tests, build, budgets), then `e2e` (Playwright + axe), `lighthouse` (Lighthouse CI, thresholds in `lighthouserc.cjs`) and `links` (lychee over the built HTML).
- `.github/workflows/deploy.yml` publishes `main` to GitHub Pages.
- **Branch protection (manual, repo settings):** require the `verify`, `e2e`, `lighthouse` and `links` checks on `main` so a failing check blocks merges and therefore deploys.

Repository variables (Settings → Secrets and variables → Actions → Variables):

| Variable                    | Purpose                                                                                                                                                   |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PUBLIC_WEB3FORMS_KEY`      | Web3Forms access key (public-safe). Without it the form falls back to `mailto:`                                                                           |
| `PUBLIC_CF_ANALYTICS_TOKEN` | Cloudflare Web Analytics site token. Analytics is cookieless and loads only in the deploy build (`PUBLIC_ANALYTICS=true`), never in CI or Lighthouse runs |

## License

Code: [MIT](LICENSE). Content (text, images, résumé): © Ahmed Kamel, all rights reserved.
