# Portfolio Rebuild — Implementation Specs

Implementation specs for rebuilding the portfolio at `ahmedukamel.me` into a fast, accessible, professional static site.

> **Scope note:** these specs are about the site itself (architecture, design, UX, quality). The content in `database.json` is out of date; content refresh is tracked separately and these specs use it only as structural examples.

## Spec index

| # | Spec | Purpose | Depends on | Est. effort |
|---|------|---------|------------|-------------|
| 0 | [Architecture & Migration](./phase-0-architecture.md) | Move to Astro, typed content collections, GitHub Actions deploy | — | 0.5–1 day |
| 1 | [Design System & Foundation](./phase-1-design-system.md) | Tokens, typography, color, icons, theming, CSS architecture, assets | 0 | 1–1.5 days |
| 2 | [Information Architecture & Sections](./phase-2-sections.md) | New section order, component specs, case-study pages, working contact form | 0, 1 | 2–3 days |
| 3 | [Motion & Interaction](./phase-3-motion.md) | Restrained motion system + one signature interaction (⌘K palette) | 2 | 0.5–1 day |
| 4 | [SEO & Sharing](./phase-4-seo.md) | Meta, OG images, JSON-LD, sitemap, 404, manifest | 2 | 0.5 day |
| 5 | [Accessibility](./phase-5-accessibility.md) | WCAG 2.2 AA conformance | 2, 3 | 0.5 day |
| 6 | [Quality Gates & CI](./phase-6-quality-ci.md) | Lint, type-check, Lighthouse CI, link check, analytics | 0 | 0.5 day |
| 7 | [Optional Extensions](./phase-7-extensions.md) | Blog, /uses, GitHub strip, Arabic/RTL | 1–6 | as needed |
| 8 | [RED Line project, experience & skills](./phase-8-redline-wear.md) | Open-source case study, Experience entry, skills; history cleanup | 7, RedLine publish | 0.5–1 day |

Recommended execution order: **0 → 1 → 2 → 4 → (3, 5, 6 as one polish pass) → 7**.

## Current-state audit (baseline this rebuild fixes)

Reference: `docs/` at commit `33f55c9`.

| ID | Issue | Location | Fixed in |
|----|-------|----------|----------|
| B1 | Scroll animations initialised on a 100 ms timer before `fetch()` renders content → never fire for timeline/projects/skills | `docs/js/script.js:946` | 0, 3 |
| B2 | Project hover/tilt listeners bound at load before cards exist | `docs/js/script.js:717,824` | 0, 3 |
| B3 | `.float` logos translated by `-scrollY*0.5` → drift off-screen | `docs/js/script.js:1058` | 3 |
| B4 | Navbar scroll handler hard-codes colors, overrides theme tokens | `docs/js/script.js:638` | 1 |
| B5 | Contact form is simulated (`setTimeout` + `alert`) — messages lost | `docs/js/script.js:755` | 2 |
| B6 | `Inter` declared but never loaded | `docs/css/style.css:92` | 1 |
| B7 | Off-palette purple/pink gradients (`#667eea`, `#764ba2`, `#f093fb`) | `style.css:160,351,362`, `script.js:880` | 1 |
| B8 | `dataLoader.js` dead code, validates non-existent keys | `docs/js/dataLoader.js` | 0 |
| P1 | Entire page client-rendered from JSON; typing effect blanks `<h1>` | `script.js:5,765` | 0 |
| P2 | Full Font Awesome 6.0.0 (~100 KB CSS + fonts) for ~20 icons | `index.html:20` | 1 |
| P3 | `fcai-logo.jpg` 276 KB, `skygate-logo.svg` 100 KB for ~50 px logos | `docs/images/` | 1 |
| P4 | 5 unthrottled `scroll` listeners incl. full-hero parallax | `script.js` | 3 |
| A1 | Theme toggle & hamburger are `<div>`s, no keyboard / ARIA | `index.html:35,38` | 5 |
| A2 | Global `outline: none` on focus | `style.css:77` | 5 |
| A3 | Inputs use placeholder as label; no skip link; no landmarks | `index.html` | 5 |
| D1 | Effect overload (magnetic, tilt, ripple, float, pulse, parallax, typing) | `script.js` | 3 |
| D2 | Percentage skill bars | `renderSkillsSection` | 2 |
| D3 | shields.io "Reach Me" badges duplicate Contact | `#reach-me` | 2 |
| D4 | Section order puts Education before Work | `index.html` | 2 |
| D5 | Projects show stack, not impact; no case studies | `renderProjectsSection` | 2 |
| D6 | 2,854-line CSS, 13 duplicated selectors, duplicate `@keyframes pulse`, JS-injected stylesheet | `style.css`, `script.js:856` | 1 |
| S1 | No OG/Twitter meta, canonical, JSON-LD, sitemap, robots, 404 | `index.html` | 4 |

## Global Definition of Done

The rebuild is complete when **all** hold on the production URL:

- [ ] Lighthouse (mobile, simulated throttling): Performance ≥ 95, Accessibility = 100, Best Practices = 100, SEO = 100 on `/` and one case-study page.
- [ ] LCP < 1.8 s, CLS < 0.02, INP < 100 ms (Lighthouse / PageSpeed Insights).
- [ ] Total transfer for `/` ≤ 250 KB (excluding portrait image), JS ≤ 15 KB gzipped.
- [ ] Zero axe-core violations in both themes.
- [ ] All content present in the HTML response (verify with `curl -s https://ahmedukamel.me | grep "<h1"`).
- [ ] Contact form delivers a real email end-to-end.
- [ ] LinkedIn Post Inspector and opengraph.xyz render a correct preview card.
- [ ] Every item in the audit table above is resolved.

## Conventions used in specs

- **MUST / SHOULD / MAY** follow RFC 2119 meaning.
- Paths are relative to the repo root after migration (`src/…`, `public/…`).
- Each spec ends with **Acceptance Criteria** (testable) and **Out of Scope**.
