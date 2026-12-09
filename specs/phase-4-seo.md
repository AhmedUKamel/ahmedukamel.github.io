# Phase 4 — SEO & Social Sharing

**Goal:** Rank for the owner's name, look great when shared on LinkedIn/X/Slack/WhatsApp, and give search engines structured identity data.

**Fixes:** S1, P1 (verification).

---

## 1. `Seo.astro` component

Rendered in `<head>` of `BaseLayout`. Props:

```ts
interface Props {
  title?: string;            // page-specific; omitted on home
  description: string;       // 140–160 chars
  image?: string;            // absolute OG image URL; defaults to generated /og/<route>.png
  imageAlt?: string;
  type?: 'website' | 'article' | 'profile';
  publishedTime?: string;    // ISO, articles/case studies
  modifiedTime?: string;
  noindex?: boolean;
}
```

### 1.1 Emitted tags

```html
<title>{title ? `${title} — Ahmed Kamel` : 'Ahmed Kamel — Senior Software Engineer'}</title>
<meta name="description" content={description} />
<link rel="canonical" href={new URL(Astro.url.pathname, Astro.site)} />
{noindex && <meta name="robots" content="noindex, nofollow" />}
<meta name="author" content="Ahmed Kamel" />
<meta name="generator" content={Astro.generator} />

<!-- Open Graph -->
<meta property="og:type" content={type} />
<meta property="og:site_name" content="Ahmed Kamel" />
<meta property="og:title" content={fullTitle} />
<meta property="og:description" content={description} />
<meta property="og:url" content={canonical} />
<meta property="og:image" content={image} />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content={imageAlt} />
<meta property="og:locale" content="en_US" />
{type === 'profile' && <>
  <meta property="profile:first_name" content="Ahmed" />
  <meta property="profile:last_name" content="Kamel" />
</>}

<!-- Twitter / X -->
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content={fullTitle} />
<meta name="twitter:description" content={description} />
<meta name="twitter:image" content={image} />
<meta name="twitter:image:alt" content={imageAlt} />
{xHandle && <meta name="twitter:creator" content={xHandle} />}

<!-- Icons / app -->
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<link rel="icon" href="/favicon.ico" sizes="32x32" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<link rel="manifest" href="/site.webmanifest" />
<meta name="theme-color" content="#fbf8f5" media="(prefers-color-scheme: light)" />
<meta name="theme-color" content="#0d1620" media="(prefers-color-scheme: dark)" />

<link rel="sitemap" href="/sitemap-index.xml" />
```

- `meta keywords` is **dropped** (ignored by search engines).
- Description sources: home → `profile.headline` expanded; case study → `tagline` (+ impact if room).

## 2. Generated Open Graph images

### 2.1 Approach

Build-time PNG generation at `src/pages/og/[...slug].png.ts` using **`satori` + `@resvg/resvg-js`** (or `astro-og-canvas`). One image per page:

- `/og/index.png` — home
- `/og/projects/<slug>.png` — each case study
- `/og/404.png` not needed

### 2.2 Template (1200×630)

```
┌──────────────────────────────────────────────────────────┐
│  AK                                    ahmedukamel.me    │  ← mono, muted
│                                                          │
│  Arrafni                                                 │  ← 72px, bold
│  Multi-tenant business-discovery platform                │  ← 32px, muted
│  with geospatial search.                                 │
│                                                          │
│  ▲ 40k+ monthly searches                                 │  ← accent
│                                                          │
│  NestJS · PostgreSQL · Redis · Docker                    │  ← mono 24px
└──────────────────────────────────────────────────────────┘
```

- Dark theme palette (higher impact in feeds), accent bar on the left edge, subtle dot grid.
- Fonts: embed Inter (700, 400) and JetBrains Mono (400) TTF/WOFF (satori does not support WOFF2).
- Home variant: name + role + headline + optional portrait circle.
- Output must be < 300 KB per image (LinkedIn limit is 5 MB but smaller is faster).

## 3. Structured data (`JsonLd.astro`)

### 3.1 Home — `Person` + `WebSite` + `ProfilePage`

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": "https://ahmedukamel.me/#person",
      "name": "Ahmed Kamel",
      "jobTitle": "Senior Software Engineer",
      "url": "https://ahmedukamel.me",
      "image": "https://ahmedukamel.me/<portrait>.jpg",
      "email": "mailto:…",
      "address": { "@type": "PostalAddress", "addressLocality": "Cairo", "addressCountry": "EG" },
      "alumniOf": { "@type": "CollegeOrUniversity", "name": "…" },
      "worksFor": { "@type": "Organization", "name": "…" },
      "knowsAbout": ["Distributed systems", "Microservices", "Node.js", "Java", "Kubernetes"],
      "sameAs": ["https://github.com/AhmedUKamel", "https://www.linkedin.com/in/ahmedukamel", "…"]
    },
    {
      "@type": "WebSite",
      "@id": "https://ahmedukamel.me/#website",
      "url": "https://ahmedukamel.me",
      "name": "Ahmed Kamel",
      "publisher": { "@id": "https://ahmedukamel.me/#person" }
    },
    {
      "@type": "ProfilePage",
      "url": "https://ahmedukamel.me",
      "mainEntity": { "@id": "https://ahmedukamel.me/#person" },
      "dateModified": "<build date>"
    }
  ]
}
```

All values generated from `profile.json`, `socials`, `experience` (current employer = entry with no `end`), `education`.

### 3.2 Case study — `CreativeWork` (or `SoftwareApplication` when there's a store link)

```json
{
  "@context": "https://schema.org",
  "@type": "CreativeWork",
  "name": "Arrafni",
  "description": "<tagline>",
  "url": "https://ahmedukamel.me/projects/arrafni",
  "image": "https://ahmedukamel.me/og/projects/arrafni.png",
  "author": { "@id": "https://ahmedukamel.me/#person" },
  "dateCreated": "2024-01",
  "keywords": "NestJS, PostgreSQL, …"
}
```

Plus `BreadcrumbList`: Home → Work → Arrafni.

Serialise with `JSON.stringify` and escape `<` as `<` before injecting via `set:html`.

## 4. Crawl files

### 4.1 `public/robots.txt`

```
User-agent: *
Allow: /
Disallow: /_styleguide

Sitemap: https://ahmedukamel.me/sitemap-index.xml
```

### 4.2 Sitemap

`@astrojs/sitemap` with `filter: (page) => !page.includes('/_styleguide')`. `lastmod` from project frontmatter (`period.end`) or build date.

### 4.3 `public/site.webmanifest`

```json
{
  "name": "Ahmed Kamel — Senior Software Engineer",
  "short_name": "Ahmed Kamel",
  "icons": [
    { "src": "/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icon-512.png", "sizes": "512x512", "type": "image/png" },
    { "src": "/icon-512-maskable.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ],
  "theme_color": "#0d1620",
  "background_color": "#fbf8f5",
  "display": "browser"
}
```

Generate icons from the `favicon.svg` monogram (one-off script with `sharp`, committed outputs).

## 5. Semantic HTML requirements (SEO-relevant)

- Exactly one `<h1>` per page; heading levels never skip.
- `<html lang="en">`.
- Project and company names in headings, not images.
- Internal links use descriptive text ("Read the Arrafni case study", visually "Read case study" + visually-hidden project name).
- Résumé PDF: set PDF metadata Title/Author ("Ahmed Kamel — Résumé") when regenerating it.

## 6. Search Console & verification

1. Verify `ahmedukamel.me` as a **Domain property** in Google Search Console (DNS TXT record) and in Bing Webmaster Tools.
2. Submit `sitemap-index.xml`.
3. Validate with Rich Results Test (Person/Breadcrumb), Schema Markup Validator, LinkedIn Post Inspector, opengraph.xyz.

## Acceptance Criteria

- [ ] Every page has unique `<title>`, description, canonical, OG + Twitter tags with absolute URLs.
- [ ] `/og/index.png` and `/og/projects/<slug>.png` exist in `dist/` at 1200×630, < 300 KB.
- [ ] JSON-LD validates with zero errors in Schema Markup Validator.
- [ ] `robots.txt`, `sitemap-index.xml`, `site.webmanifest`, `apple-touch-icon.png`, `favicon.ico` all return 200.
- [ ] LinkedIn Post Inspector shows title, description and image correctly for `/` and a case study.
- [ ] Lighthouse SEO = 100.
- [ ] `_styleguide` is `noindex` and absent from the sitemap.

## Out of Scope

Paid ads, backlink building, multilingual hreflang (Phase 7).
