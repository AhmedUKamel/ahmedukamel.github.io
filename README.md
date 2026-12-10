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
- **Write a post:** add `src/content/posts/<slug>.mdx` (front matter: `title`, `description` ≤ 160 chars, `published`, optional `updated`, `tags`, `canonical`, `draft`). Drafts show in `astro dev` only and are never emitted by a production build. Fence a code block as ` ```ts title="app.ts" ` to get a filename tab; every block gets a copy button. Posts appear at `/writing`, in `/rss.xml`, the sitemap, the command palette and the home page strip, with an OG image per post. The Writing nav link and home strip appear only once a post is published.
- **Résumé:** `/resume` is rendered from `profile.json`, `experience.json`, `education.json` and `skills.json`, with an A4 print stylesheet. `pnpm build && pnpm resume:pdf` prints it to `dist/resume/Ahmed-Kamel-Resume.pdf` (needs `pnpm exec playwright install chromium`); the deploy workflow does this on every publish. The copy in `public/resume/` is only a fallback: refresh it with `pnpm resume:pdf --out public/resume/Ahmed-Kamel-Resume.pdf`.
- **`/uses`:** edit `src/data/uses.json`. **`/now`:** edit `src/content/now/now.mdx` and bump `updated`.
- **Arabic (`/ar`):** English is the source of truth. UI strings are in `src/i18n/{en,ar}.json` (a unit test fails if the key sets differ); data overlays are in `src/data/ar/*.json` (keyed by the English entry `id`, translatable fields only); case studies are in `src/content/projects/ar/<slug>.mdx` and `/now` in `src/content/now/now.ar.mdx`. An overlay whose `id` has no English entry fails the build. **All Arabic text is machine-generated and not yet reviewed by a human translator** (see `specs/phase-7-extensions.md`, §7.4). Every Arabic page shows a notice saying so. Writing, the résumé and the 404 page are English only.
- **Pinned posts:** edit `src/data/pinned.json`. Each entry has an `id`, a `platform` and an optional `order` (lower first, then newest first). Up to 6 show on the home page, before Writing. No embed scripts are loaded: every card is plain HTML.
  - `site`: `{ "post": "<slug>" }`. Title, summary and date come from the post, which is then left out of the Latest writing strip.
  - `devto` / `youtube`: only `url` is needed. Title, summary, date and reading time/reactions are fetched at build time from the public DEV API / YouTube oEmbed (no key), cached for 6 hours in `node_modules/.cache/pinned.json`. On failure the hand-written fields are used, or the card is dropped.
  - `linkedin` / `x`: these platforms have no free API, so write `url`, `excerpt` (the post text, ≤ 400 chars; line breaks are kept) and `published` (`YYYY-MM-DD`) by hand.
  - `link`: any other site (Medium, Hashnode, a talk). Add `"source": "Medium"` for the card label.
  - A hand-written `title`, `excerpt` or `published` overrides the fetched value. Set `"lang": "ar"` on a post written in Arabic so it reads right to left. A `site` entry pointing at a missing post fails the build.
- **GitHub strip:** pinned repositories are fetched at build time (never in the browser) with the `GH_READ_TOKEN` secret. Without it, or if the API fails, the strip is hidden and the build continues. Responses are cached for an hour in `node_modules/.cache/github.json`.

## Design rules

Stylelint enforces the design system: no hex or `rgb()`/`hsl()` colors, no `px` for spacing or font sizes, no `!important`, no ID selectors. Raw values live only in `src/styles/tokens.css`.

## CI and deploy

- `.github/workflows/ci.yml` runs on pull requests and pushes to `main`: `verify` (lint, check, unit tests, build, budgets), then `e2e` (Playwright + axe), `lighthouse` (Lighthouse CI, thresholds in `lighthouserc.cjs`) and `links` (lychee over the built HTML).
- `.github/workflows/deploy.yml` publishes `main` to GitHub Pages on every push and weekly (Mondays 06:00 UTC) so the GitHub stats stay fresh.
- **Branch protection (manual, repo settings):** require the `verify`, `e2e`, `lighthouse` and `links` checks on `main` so a failing check blocks merges and therefore deploys.

Repository variables (Settings → Secrets and variables → Actions → Variables):

| Variable                    | Purpose                                                                                                                                                   |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PUBLIC_WEB3FORMS_KEY`      | Web3Forms access key (public-safe). Without it the form falls back to `mailto:`                                                                           |
| `PUBLIC_CF_ANALYTICS_TOKEN` | Cloudflare Web Analytics site token. Analytics is cookieless and loads only in the deploy build (`PUBLIC_ANALYTICS=true`), never in CI or Lighthouse runs |

Repository secrets: `GH_READ_TOKEN`, a read-only fine-grained personal access token (public repositories, no extra permissions) used at build time for the GitHub strip.

## License

Code: [MIT](LICENSE). Content (text, images, résumé): © Ahmed Kamel, all rights reserved.
