# Phase 7 — Optional Extensions

> **Status:** 7.1 writing, 7.2 `/uses`, 7.3 GitHub strip, 7.5 résumé and 7.7 `/now` are implemented. **7.4 Arabic/RTL** is deferred (needs real translations and an audience decision) and **7.6 testimonials** is deferred (needs real, permissioned quotes). Seed content for `/uses`, `/now` and the first post is limited to facts verifiable from this repository; edit it freely.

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

## 7.4 Arabic localisation & RTL

Relevant if targeting MENA clients/employers.

- Astro i18n routing: `i18n: { locales: ['en', 'ar'], defaultLocale: 'en', routing: { prefixDefaultLocale: false } }` → `/` (en), `/ar/` (ar).
- Content: `src/data/<locale>/…` and `src/content/projects/<locale>/…`; UI strings in `src/i18n/{en,ar}.json` with a typed `t()` helper.
- `<html lang="ar" dir="rtl">`. Because Phase 1 mandates logical properties, layout mirrors automatically; audit any remaining physical properties and directional icons (arrows flip via `[dir=rtl] .icon-directional { scale: -1 1; }`).
- Arabic font: **IBM Plex Sans Arabic** or **Noto Kufi Arabic**, self-hosted, Arabic subset only on `/ar/`.
- Language switcher in header and palette; `hreflang` alternates + `x-default` in `<head>`; sitemap with i18n option.
- Dates via `Intl.DateTimeFormat('ar-EG')`; numbers MAY stay Latin digits for technical metrics (decide and apply consistently).

---

## 7.5 Printable / ATS résumé from the same data

Generate the résumé from `profile.json` + `experience.json` + `skills.json` so it never drifts from the site:

- `/resume` HTML page with a print stylesheet (`@page { size: A4; margin: 14mm; }`, single column, no nav/footer, black on white, links shown as text).
- Build step renders it to `public/resume/Ahmed-Kamel-Resume.pdf` with Playwright `page.pdf()` in CI.
- ATS-friendly: real text, standard section headings, no multi-column tables.

---

## 7.6 Testimonials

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
5. 7.4 Arabic (only if the audience warrants it)
6. 7.6 Testimonials (once quotes are collected)
