# Phase 7 — Optional Extensions

> **Status:** 7.1 writing, 7.2 `/uses`, 7.3 GitHub strip, 7.4 Arabic/RTL (machine-generated, see below), 7.5 résumé and 7.7 `/now` are implemented. **7.6 testimonials is the remaining point** (needs real, permissioned quotes). Seed content for `/uses`, `/now` and the first post is limited to facts verifiable from this repository; edit it freely.
>
> **⚠ Content is out of date.** The English data in `src/data/*.json`, `src/content/**` and the seed pages is **not current** and **will be updated later**. The Arabic content (7.4) was machine-generated from that out-of-date English on 2026-12-09, so it is stale in the same way and is additionally **unreviewed by a human translator**. After the English update: re-generate or review everything listed under "Arabic content inventory" in §7.4 and bump the `translatedFrom` dates.

Independent add-ons, each shippable on its own after Phases 0–6. Ordered by value for a senior-engineer profile.

---

## 7.1 Writing / blog (`/writing`) — **highest value**

Technical writing is the strongest signal of seniority after shipped work.

**Content model** (add to `content.config.ts`):

```ts
const posts = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/posts' }),
  schema: ({ image }) => z.object({
    title: z.string(),
    description: z.string().max(160),
    published: z.coerce.date(),
    updated: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    cover: image().optional(),
    canonical: z.string().url().optional(),   // if cross-posted from dev.to/Medium
    draft: z.boolean().default(false),
  }),
});
```

**Pages:**

- `/writing` — list grouped by year: `date (mono) — title — reading time`.
- `/writing/<slug>` — prose layout shared with case studies; table of contents (h2/h3) sticky in a right rail at ≥ 80rem; heading anchor links; code blocks with copy button and filename tabs; reading time; "Updated" date; prev/next.
- `/writing/tags/<tag>` — optional.
- `/rss.xml` via `@astrojs/rss`; `<link rel="alternate" type="application/rss+xml">` in head.

**Integration:** "Latest writing" strip (3 posts) on home between Skills and About; "Writing" added to nav and palette; OG images per post (Phase 4 template, "article" variant); `BlogPosting` JSON-LD.

**Acceptance:** RSS validates (W3C feed validator); posts appear in sitemap; drafts excluded in production builds.

---

## 7.2 `/uses` page

What hardware, editor, terminal, CLI tools, and services you use. Low effort, high personality, frequently shared. Data in `src/data/uses.json` grouped by category; rendered as definition lists with optional links.

---

## 7.3 Open-source / GitHub activity strip

Build-time fetch (no runtime API calls, no rate-limit issues for visitors):

- `src/lib/github.ts` fetches pinned repositories via GitHub GraphQL API using a **read-only fine-grained token** stored as an Actions secret `GH_READ_TOKEN`. Only used at build time; never shipped to the client.
- Renders 3–6 repo cards: name, description, primary language (colored dot), stars, last updated.
- Cache the response to `node_modules/.cache/github.json` for local dev; on API failure, build continues with the strip hidden (log a warning).
- Add a scheduled workflow (`cron: '0 6 * * 1'`) to rebuild weekly so stats stay fresh.

---

## 7.4 Arabic localisation & RTL — **implemented (machine-generated, review pending)**

Relevant if targeting MENA clients/employers.

**What shipped**

- Astro i18n routing (`astro.config.mjs`): `locales: ['en', 'ar']`, `defaultLocale: 'en'`, `prefixDefaultLocale: false` → `/` (en), `/ar` (ar). Components read the locale from the URL (`Astro.currentLocale`) via `getLocale()`; `src/views/*` are shared page bodies mounted by both `src/pages/` and `src/pages/ar/`.
- UI strings in `src/i18n/{en,ar}.json` with a typed `useT(locale)` helper (`src/lib/i18n.ts`). Client scripts receive their strings serialised into `data-i18n` attributes (no runtime fetch). A unit test fails when the two files' keys or `{placeholders}` differ.
- Content: English is the source of truth; Arabic files hold only the translatable fields and are overlaid by `id` (`src/lib/localized.ts`), so dates, stacks, links and logos cannot drift. An overlay with no English counterpart fails the build.
- `<html lang="ar" dir="rtl">`. Phase 1's logical properties mirror the layout; the forward arrow icon, card-arrow nudge and prev/next arrows are flipped; `letter-spacing`/`text-transform` are reset for Arabic.
- Font: **IBM Plex Sans Arabic** (400/500/700, Arabic subset only), self-hosted through `@fontsource/ibm-plex-sans-arabic` and emitted only on `/ar/*` (`ArabicSupport.astro`); Latin text keeps Inter.
- Language switcher in the header and the command palette. It lands on the same page when a translation exists, otherwise on the other language's home. `hreflang` alternates + `x-default` in `<head>` (only for pages that exist in both languages) and sitemap `i18n` alternates.
- Dates and numbers: `Intl` with `ar-EG-u-nu-latn`. **Decision: Latin digits everywhere** (years, durations, metrics), month names in Arabic.
- Every Arabic page shows a notice (`TranslationNotice.astro`) that the text is machine-translated, that the source content is itself out of date, and links to the English page.
- Tests: unit (`tests/unit/i18n.test.ts`), e2e (`tests/e2e/i18n.spec.ts`), and every Arabic page is in the axe scans for both themes and in Lighthouse CI.

**Translated pages:** `/ar` (all sections), `/ar/projects/<slug>`, `/ar/uses`, `/ar/now`.
**English only (by design, for now):** `/writing` and posts, `/rss.xml`, `/resume` (and its PDF), `/404`, OG images. On Arabic pages these are linked with `hreflang="en"`, and post cards are marked `lang="en" dir="ltr"`.

**Arabic content inventory (re-generate / review after the English update)**

| File | Source it was generated from |
| --- | --- |
| `src/i18n/ar.json` | `src/i18n/en.json` |
| `src/data/ar/profile.json` | `src/data/profile.json` |
| `src/data/ar/experience.json` | `src/data/experience.json` |
| `src/data/ar/education.json` | `src/data/education.json` |
| `src/data/ar/skills.json` | `src/data/skills.json` |
| `src/data/ar/uses.json` | `src/data/uses.json` |
| `src/content/projects/ar/*.mdx` | `src/content/projects/*.mdx` |
| `src/content/now/now.ar.mdx` | `src/content/now/now.mdx` |

Each data file carries a `_notice` field and each MDX file `machineTranslated: true` + `translatedFrom`.

**Still open within 7.4**

- Human review of all Arabic text (technical terms deliberately kept in English: stack names, Kubernetes, RBAC, …).
- Arabic résumé (`/ar/resume` + PDF), Arabic OG images (needs an Arabic font in the Satori pipeline), and Arabic writing.
- Re-generation after the English data update (see the status note at the top).

---

## 7.5 Printable / ATS résumé from the same data

Generate the résumé from `profile.json` + `experience.json` + `skills.json` so it never drifts from the site:

- `/resume` HTML page with a print stylesheet (`@page { size: A4; margin: 14mm; }`, single column, no nav/footer, black on white, links shown as text).
- Build step renders it to `public/resume/Ahmed-Kamel-Resume.pdf` with Playwright `page.pdf()` in CI.
- ATS-friendly: real text, standard section headings, no multi-column tables.

---

## 7.6 Testimonials — **remaining (not started)**

Blocked on real, permissioned quotes. Nothing is built; the Arabic translation (7.4) will need to cover them when they exist.

Short quotes from managers/clients (with permission): name, role, company, optional avatar, LinkedIn link. Placed between Experience and Skills. Max 3, no carousel.

---

## 7.7 "Now" / availability detail

`/now` page (nownownow.com convention) — what you're focused on this month. Updated via a single MDX file; "last updated" date prominent.

---

## Priority suggestion

1. 7.5 Résumé from data (eliminates a whole class of stale-content problems)
2. 7.1 Writing
3. 7.3 GitHub strip
4. 7.2 /uses, 7.7 /now
5. ~~7.4 Arabic~~ (done, machine-generated; review pending)
6. 7.6 Testimonials (once quotes are collected) — **the only remaining point**
