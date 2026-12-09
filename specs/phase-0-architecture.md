# Phase 0 — Architecture & Migration

**Goal:** Replace the client-rendered vanilla site with a statically generated Astro site whose content comes from typed, validated data files, deployed via GitHub Actions to GitHub Pages on the existing custom domain.

**Fixes:** P1, B1, B2, B8 (structurally), enables everything else.

---

## 1. Decision record

| Option | Pros | Cons | Verdict |
|---|---|---|---|
| **Astro (static output)** | HTML generated at build time; zero JS by default; content collections with Zod schemas; per-project pages trivially; first-class image optimisation; official GH Pages action | New toolchain (Node) | **Chosen** |
| Vanilla + Node pre-render script | Minimal change | Re-inventing templating, no image pipeline, case-study pages are manual | Rejected |
| Next.js static export | Familiar React | Heavier runtime JS, more config for a content site | Rejected |
| Eleventy | Very light | Weaker typing/validation story, fewer integrations | Viable fallback |

UI components are written as **`.astro` components** (no React/Vue). Client-side JS is limited to small vanilla `<script>` islands (theme toggle, mobile nav, command palette, form).

## 2. Toolchain

| Tool | Version policy | Notes |
|---|---|---|
| Node.js | current LTS, pinned in `.nvmrc` and `package.json#engines` | |
| Package manager | `pnpm` (pinned via `packageManager` field / Corepack) | npm acceptable if preferred — pick one, commit the lockfile |
| Astro | latest stable major | `output: 'static'` |
| TypeScript | `strict` preset (`astro/tsconfigs/strict`) | |
| `@astrojs/sitemap` | latest | Phase 4 |
| `astro-icon` + `@iconify-json/lucide` + `@iconify-json/simple-icons` | latest | Phase 1 |

No CSS framework is required. Plain CSS with custom properties and `@layer` (see Phase 1). Tailwind MAY be adopted instead, but the token spec in Phase 1 still applies.

## 3. Target repository layout

```
.
├── .github/workflows/
│   ├── deploy.yml            # build + deploy to Pages
│   └── ci.yml                # lint, typecheck, lighthouse, links (Phase 6)
├── public/
│   ├── CNAME                 # "ahmedukamel.me"  (moved from docs/CNAME)
│   ├── favicon.svg
│   ├── apple-touch-icon.png  # 180x180 (Phase 4)
│   ├── robots.txt            # Phase 4
│   ├── site.webmanifest      # Phase 4
│   └── resume/Ahmed-Kamel-Resume.pdf
├── src/
│   ├── assets/               # images processed by astro:assets
│   │   ├── logos/            # company / institution / project logos
│   │   ├── projects/         # screenshots, diagrams
│   │   └── portrait.jpg
│   ├── content/
│   │   ├── projects/         # one .mdx per project (case study body + frontmatter)
│   │   └── posts/            # Phase 7 (optional)
│   ├── data/
│   │   ├── profile.json
│   │   ├── experience.json
│   │   ├── education.json
│   │   ├── skills.json
│   │   └── socials.json
│   ├── content.config.ts     # collection definitions + Zod schemas
│   ├── components/
│   │   ├── layout/           # Header, Footer, ThemeToggle, MobileNav, SkipLink
│   │   ├── sections/         # Hero, SelectedWork, Experience, Skills, About, Contact
│   │   ├── ui/               # Button, Tag, Card, Icon, SectionHeading, Badge
│   │   └── seo/              # Seo.astro, JsonLd.astro
│   ├── layouts/
│   │   ├── BaseLayout.astro
│   │   └── CaseStudyLayout.astro
│   ├── lib/
│   │   ├── dates.ts          # date formatting helpers
│   │   └── site.ts           # site-wide constants (URL, name)
│   ├── pages/
│   │   ├── index.astro
│   │   ├── projects/[slug].astro
│   │   ├── 404.astro
│   │   └── og/[...slug].png.ts   # Phase 4
│   ├── scripts/              # client-side TS modules (theme, nav, palette, form)
│   └── styles/
│       ├── tokens.css
│       ├── reset.css
│       ├── base.css
│       ├── layout.css
│       └── utilities.css
├── specs/                    # these documents
├── astro.config.mjs
├── package.json
├── tsconfig.json
└── .nvmrc
```

The legacy `docs/` folder is **deleted** in the final migration commit (kept in git history). Do not delete it until the new deploy is verified live.

## 4. Content model

Split the monolithic `database.json` into domain files. Field names are normalised (`starts`/`ends` → `start`/`end`, ISO `YYYY-MM` strings).

### 4.1 `src/content.config.ts`

```ts
import { defineCollection, reference, z } from 'astro:content';
import { file, glob } from 'astro/loaders';

const yearMonth = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Use YYYY-MM');

const experience = defineCollection({
  loader: file('src/data/experience.json'),
  schema: ({ image }) =>
    z.object({
      id: z.string(),                       // slug, e.g. "skygate"
      company: z.string(),
      companyUrl: z.string().url().optional(),
      logo: image().optional(),             // path relative to the JSON file
      role: z.string(),
      employmentType: z.enum(['Full-time', 'Part-time', 'Contract', 'Freelance', 'Internship']),
      location: z.string().optional(),
      remote: z.boolean().default(false),
      start: yearMonth,
      end: yearMonth.optional(),            // undefined => current
      summary: z.string().max(240),
      highlights: z.array(z.string().max(200)).max(5),  // impact bullets
      stack: z.array(z.string()).default([]),
    }),
});

const education = defineCollection({
  loader: file('src/data/education.json'),
  schema: ({ image }) =>
    z.object({
      id: z.string(),
      institution: z.string(),
      institutionUrl: z.string().url().optional(),
      logo: image().optional(),
      degree: z.string(),
      field: z.string().optional(),
      start: yearMonth,
      end: yearMonth.optional(),
      grade: z.string().optional(),
      notes: z.array(z.string()).default([]),
    }),
});

const skills = defineCollection({
  loader: file('src/data/skills.json'),
  schema: z.object({
    id: z.string(),                         // group slug
    label: z.string(),                      // "Backend", "Data", ...
    order: z.number(),
    items: z.array(
      z.object({
        name: z.string(),
        primary: z.boolean().default(false), // highlighted chip
        icon: z.string().optional(),         // iconify id, e.g. "simple-icons:nestjs"
      }),
    ),
  }),
});

const socials = defineCollection({
  loader: file('src/data/socials.json'),
  schema: z.object({
    id: z.string(),                         // "github", "linkedin", ...
    label: z.string(),
    url: z.string().url(),
    icon: z.string(),                       // iconify id
    handle: z.string().optional(),
    showInHero: z.boolean().default(false),
  }),
});

const projects = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/projects' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      tagline: z.string().max(120),          // one-line card description
      impact: z.string().max(80).optional(), // "Cut p95 latency by 60%"
      role: z.string(),                      // "Lead backend engineer"
      period: z.object({ start: yearMonth, end: yearMonth.optional() }),
      context: z.enum(['Employment', 'Freelance', 'Open Source', 'Personal']),
      company: reference('experience').optional(),
      featured: z.boolean().default(false),
      order: z.number().default(999),
      cover: image().optional(),             // 16:10 screenshot / mockup
      coverAlt: z.string().optional(),
      logo: image().optional(),
      stack: z.array(z.string()),
      categories: z.array(z.enum(['backend', 'api', 'mobile', 'web', 'saas', 'infra', 'data'])),
      metrics: z
        .array(z.object({ value: z.string(), label: z.string() }))
        .max(4)
        .default([]),
      links: z
        .object({
          repo: z.string().url(),
          live: z.string().url(),
          googlePlay: z.string().url(),
          appStore: z.string().url(),
          caseStudyExternal: z.string().url(),
        })
        .partial()
        .default({}),
      draft: z.boolean().default(false),
    }).refine((p) => !p.cover || p.coverAlt, { message: 'coverAlt required when cover is set' }),
});

export const collections = { experience, education, skills, socials, projects };
```

### 4.2 `src/data/profile.json` (singleton, imported directly — not a collection)

```json
{
  "name": "Ahmed Kamel",
  "role": "Senior Software Engineer",
  "headline": "I design and build distributed backend systems that stay fast and boring under load.",
  "location": "Cairo, Egypt",
  "timezone": "Africa/Cairo",
  "availability": { "open": true, "label": "Open to senior backend roles" },
  "email": "…",
  "resume": "/resume/Ahmed-Kamel-Resume.pdf",
  "about": ["paragraph 1", "paragraph 2"],
  "portrait": "../assets/portrait.jpg",
  "keywords": ["…"]
}
```

Validate it with a Zod schema in `src/lib/profile.ts` (parse at import; a build failure is preferable to a broken page).

### 4.3 Migration mapping from legacy `database.json`

| Legacy key | New location | Notes |
|---|---|---|
| `personal.*` | `profile.json` | `tagline` → `headline`, `about`+`aboutExtended` → `about[]` |
| `stats` | **removed** | Replaced by metrics in projects and the hero proof line (Phase 2) |
| `experience[]` | `experience.json` | `position`→`role`, `type`→`employmentType`, `achievements`→`highlights` (≤5), `technologies`→`stack`, drop `current` (derived from missing `end`) |
| `education[]` | `education.json` | `specialization`→`field`, `highlights`→`notes` |
| `skills.categories[]` | `skills.json` | Drop `type` and `level`; mark 3–5 items per group `primary` |
| `projects[]` | `src/content/projects/<slug>.mdx` | `description`→`tagline` (shorten) + MDX body; `types`→`categories`; `links.github`→`links.repo`; drop `facebook` |
| `contact.*` | `profile.json` + Contact component copy | |
| `navigation` | **removed** | Derived from section registry in code (Phase 2 §1) |
| `reachMe[]` | `socials.json` | Badge URLs dropped; use `icon` ids |
| `seo` | `src/lib/site.ts` + `profile.json` | |
| `settings` | **removed** | Copyright year computed at build |

Write a one-off script `scripts/migrate-legacy.mjs` that reads `docs/database.json` and emits the new files, then hand-edit. Delete the script after migration.

## 5. Astro configuration

```js
// astro.config.mjs
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import icon from 'astro-icon';

export default defineConfig({
  site: 'https://ahmedukamel.me',
  trailingSlash: 'never',
  build: { format: 'file', inlineStylesheets: 'auto' },
  integrations: [mdx(), sitemap(), icon()],
  image: { responsiveStyles: true },
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
});
```

`build.format: 'file'` produces `/projects/arrafni.html` served at `/projects/arrafni` on GH Pages without trailing slash redirects.

## 6. Deployment

### 6.1 `.github/workflows/deploy.yml`

```yaml
name: Deploy
on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: withastro/action@v3     # installs, builds, uploads artifact
        with:
          package-manager: pnpm@latest
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

(Use the current major versions of each action at implementation time.)

### 6.2 Cutover procedure

1. Develop on branch `rebuild`. Legacy site keeps serving from `main:/docs`.
2. Open PR; CI (Phase 6) must be green.
3. Merge to `main`.
4. **Repo → Settings → Pages → Source:** switch from "Deploy from a branch (`/docs`)" to **"GitHub Actions"**.
5. Confirm custom domain still shows `ahmedukamel.me` and "Enforce HTTPS" is checked (CNAME now comes from `public/CNAME`).
6. Verify live: `/`, a case study, `/404`, résumé link, `curl -s https://ahmedukamel.me | grep '<h1'`.
7. In a follow-up commit, delete `docs/`.

**Rollback:** switch Pages source back to `main:/docs` (only possible until step 7) or revert the merge.

## 7. Legacy URL preservation

| Old URL | New URL | Action |
|---|---|---|
| `/documents/resume.pdf` | `/resume/Ahmed-Kamel-Resume.pdf` | Keep a copy at `public/documents/resume.pdf` **or** add `src/pages/documents/resume.pdf.astro` that meta-refreshes. Copy is simpler — do that. |
| `/#projects`, `/#experience`, `/#skills`, `/#about`, `/#contact` | same anchors | Section ids are kept **exactly** (the "Selected Work" section keeps `id="projects"`). `/#education` and `/#reach-me` are retired; education lives inside `#about`. |

## 8. Scripts (`package.json`)

```json
{
  "scripts": {
    "dev": "astro dev",
    "build": "astro check && astro build",
    "preview": "astro preview",
    "check": "astro check",
    "lint": "prettier --check . && stylelint \"src/**/*.{css,astro}\"",
    "format": "prettier --write ."
  }
}
```

## Acceptance Criteria

- [ ] `pnpm build` succeeds with zero errors and zero `astro check` warnings.
- [ ] A deliberate schema violation (e.g. `start: "2024-3"`) fails the build with a readable error.
- [ ] `dist/index.html` contains every section's content as HTML (no runtime fetch).
- [ ] No `fetch('database/…')` or `innerHTML` rendering remains anywhere.
- [ ] Each project MDX produces `dist/projects/<slug>.html`.
- [ ] Deploy workflow publishes to `ahmedukamel.me` over HTTPS.
- [ ] `/documents/resume.pdf` still resolves.
- [ ] `docs/` removed after verification.

## Out of Scope

Visual design (Phase 1), section content and layout (Phase 2), SEO meta beyond `site` config (Phase 4).
