# Phase 2 — Information Architecture & Sections

**Goal:** Restructure the page around what a hiring manager or client needs in the first 30 seconds: *who you are → proof of impact → depth → how to reach you.* Add case-study pages and a contact form that actually works.

**Fixes:** B5, D2, D3, D4, D5.

---

## 1. Site map & page structure

```
/                         Home (single long page)
/projects/<slug>          Case study (one per project MDX)
/404                      Not found
/resume/Ahmed-Kamel-Resume.pdf
(/writing, /uses — Phase 7)
```

### 1.1 Home section order

| # | Section | `id` | In nav | Purpose |
|---|---|---|---|---|
| — | Header (sticky) | — | — | Brand, nav, theme toggle, ⌘K trigger |
| 1 | Hero | `top` | — | Identity + value prop + primary CTAs |
| 2 | Selected Work | `projects` | ✅ "Work" | Proof of impact |
| 3 | Experience | `experience` | ✅ | Career depth |
| 4 | Skills | `skills` | ✅ | Scannable stack |
| 5 | About | `about` | ✅ | Personality, education |
| 6 | Contact | `contact` | ✅ (as CTA button) | Conversion |
| — | Footer | — | — | Socials, meta |

Nav has **4 text links + 1 CTA button** ("Contact"). Section registry lives in `src/lib/sections.ts` and drives both the header nav and the command palette (Phase 3):

```ts
export const sections = [
  { id: 'projects',   label: 'Work',       nav: true },
  { id: 'experience', label: 'Experience', nav: true },
  { id: 'skills',     label: 'Skills',     nav: true },
  { id: 'about',      label: 'About',      nav: true },
  { id: 'contact',    label: 'Contact',    nav: 'cta' },
] as const;
```

Each section uses a numbered eyebrow (`01 — Work`, `02 — Experience`, …) via `SectionHeading`.

All sections are wrapped in `<section aria-labelledby="<id>-title">` inside a single `<main id="main">`.

---

## 2. Header (`components/layout/Header.astro`)

**Layout (≥ 60rem):** `[AK monogram + name] ············ [Work] [Experience] [Skills] [About]  [⌘K]  [◐]  [Contact →]`

**Layout (< 60rem):** `[AK]  ············  [◐]  [☰]` → menu opens a full-height sheet with nav links, Contact CTA, social icons.

Behaviour:

- `position: sticky; top: 0`, height `--header-h`, background `color-mix(in oklch, var(--color-bg) 80%, transparent)` with `backdrop-filter: blur(12px) saturate(1.4)`.
- Gets `.is-scrolled` (border-bottom + shadow-sm) when page scrolled > 8 px — set via an `IntersectionObserver` on a 1 px sentinel at top of `<body>`, **not** a scroll listener.
- **Active section highlighting:** one `IntersectionObserver` over the sections with `rootMargin: '-40% 0px -55% 0px'`; sets `aria-current="true"` on the matching link. Active style: text color `--color-text` + 2 px accent underline (`text-underline-offset: 6px`). Inactive: `--color-text-muted`.
- On case-study pages, nav links point to `/#<id>`; brand links to `/`.
- Mobile menu: `<button aria-expanded aria-controls="mobile-nav">`; sheet is a `<dialog>` opened with `showModal()` (gives focus trap + Esc + inert background for free). Closes on link click.
- Native smooth scroll via CSS (`scroll-behavior: smooth` within `prefers-reduced-motion: no-preference`) and `scroll-margin-top: calc(var(--header-h) + var(--space-4))` on sections. **No JS scroll handling.**

---

## 3. Hero (`components/sections/Hero.astro`)

### 3.1 Content

```
[● Open to senior backend roles]                    ← Badge (from profile.availability)

Ahmed Kamel                                         ← h1
Senior Software Engineer                            ← role, text-xl, muted
I design and build distributed backend systems      ← headline, text-2xl, max 22ch–28ch
that stay fast and boring under load.

[View work ↓]  [Get in touch]                       ← primary + secondary buttons
[GitHub] [LinkedIn] [Résumé ↓]                      ← ghost icon links (socials.showInHero)

Cairo, Egypt · UTC+2 · Currently @ <Company>        ← mono meta line, text-sm
```

### 3.2 Layout

- Two-column at ≥ 60rem: text (7 cols) + visual (5 cols). Single column below, visual above text at reduced size or hidden.
- Height: `min-height: min(88svh, 52rem)` — **not** `100vh`; the next section's heading should peek above the fold on 1440×900 to invite scrolling.
- **Visual (choose one, implement as `HeroVisual.astro`):**
  - **A (recommended):** Portrait in a rounded-lg frame with a 1 px border, offset by a subtle dot-grid pattern (`radial-gradient` background-image using `--color-border`).
  - **B:** A static "system diagram" SVG (service boxes + arrows) drawn in tokens, hinting at distributed systems. Lightweight, on-brand, no photo needed.
- Background: `--color-bg` with a very faint radial accent glow top-right (`radial-gradient(circle at 80% 0%, var(--color-accent-soft), transparent 50%)`). **No full-bleed gradient.**

### 3.3 Rules

- The `<h1>` text is in the HTML at first paint (no typing effect).
- LCP element is the h1 or portrait; portrait gets `loading="eager" fetchpriority="high"`.
- "Résumé" link: `href={profile.resume}`, `download="Ahmed-Kamel-Resume.pdf"`, icon `lucide:download`.

---

## 4. Selected Work (`components/sections/SelectedWork.astro`)

### 4.1 Data

`getCollection('projects', p => !p.data.draft)` sorted by `order` asc. Featured (`featured: true`, max 4) render as large cards; the rest render in a compact "More projects" list below.

### 4.2 Featured card (`ProjectCard.astro`)

```
┌───────────────────────────────────────────┐
│ [cover image 16:10]                       │
├───────────────────────────────────────────┤
│ SAAS · MOBILE · BACKEND          2024–25  │  ← mono xs, muted
│ Arrafni                                   │  ← h3 (stretched link to case study)
│ Multi-tenant business-discovery platform  │  ← tagline
│ with geospatial search.                   │
│                                           │
│ ▲ 40k+ monthly searches                   │  ← impact line (accent icon), optional
│                                           │
│ [NestJS] [PostgreSQL] [Redis] +3          │  ← max 4 tags, "+N" overflow
│                          Read case study →│
└───────────────────────────────────────────┘
```

- Grid: 2 columns at ≥ 60rem, first featured card MAY span 2 columns with a horizontal layout (cover left, text right) when its container is ≥ 50rem (container query).
- No cover? Render a generated placeholder: project logo centered on `--color-surface-muted` with dot grid — never an empty box.
- Hover (pointer: fine): border → `--color-border-strong`, cover image `scale(1.02)` over `--duration-slow`, arrow shifts 2 px. Focus-visible on the title link shows ring around the whole card (`:has(a:focus-visible)`).
- External store links (Play/App Store/live) are **not** on the card — they move to the case study page, to keep one clear action per card.

### 4.3 "More projects" list

Compact rows: `title — tagline — [stack tags] — year — ↗`. Rows link to case study if MDX body exists, else to the primary external link.

---

## 5. Case study page (`pages/projects/[slug].astro` + `CaseStudyLayout.astro`)

### 5.1 Structure

```
← Back to work

ARRAFNI · 2024–2025 · Freelance · Lead backend engineer   ← meta row
Arrafni                                                   ← h1
Multi-tenant business-discovery platform …                ← tagline (lead)

[Live ↗] [Google Play ↗] [App Store ↗]                    ← links that exist

┌ metrics strip (2–4 items) ────────────────────────────┐
│ 40k+          <120 ms        3              99.9%     │
│ monthly users p95 search     user roles     uptime    │
└───────────────────────────────────────────────────────┘

[cover image, full width of narrow container]

## Context            ← MDX body, prose styles, --container-narrow
## Problem
## Approach           ← architecture diagram (SVG or image with caption)
## Key decisions      ← trade-offs; the most "senior" part
## Results
## What I'd do differently

Stack: [tags…]

← Previous project        Next project →
[Get in touch CTA band]
```

### 5.2 MDX authoring template (`src/content/projects/_template.mdx`, excluded via `draft: true`)

```mdx
---
title: Project Name
tagline: One sentence, ≤120 chars, what it is and for whom.
impact: The single most impressive measurable outcome.
role: Your role
period: { start: "2024-01", end: "2025-03" }
context: Freelance
featured: true
order: 10
cover: ../../assets/projects/name-cover.png
coverAlt: Describe the screenshot
stack: [TypeScript, NestJS, PostgreSQL]
categories: [backend, saas]
metrics:
  - { value: "40k+", label: "monthly users" }
links: { live: "https://…" }
draft: true
---

## Context
## Problem
## Approach
## Key decisions
## Results
## What I'd do differently
```

### 5.3 MDX components available in case studies

| Component | Purpose |
|---|---|
| `<Figure src alt caption />` | Responsive image with caption |
| `<Diagram>` | Wraps an inline SVG diagram, adds zoom-on-click (`<dialog>`) |
| `<Callout tone="note\|tradeoff">` | Highlight a decision or trade-off |
| `<Metric value label />` | Inline metric |
| Code blocks | Astro's built-in Shiki; theme pair `github-light` / `github-dark` switched via CSS variables (`--shiki-light` / `--shiki-dark`) |

### 5.4 Prose styles

`.prose` in `CaseStudyLayout`: max-width `--container-narrow`, `h2` with top border hairline + `--space-8` margin-top, lists with accent markers, links underlined with `text-decoration-color: var(--color-accent)`.

---

## 6. Experience (`components/sections/Experience.astro`)

### 6.1 Layout

Vertical list (not alternating timeline). Each entry:

```
2023 — Present   [logo] Senior Software Engineer · Company ↗           Full-time · Remote
                 One-line summary of scope.
                 • Impact bullet with a number
                 • Impact bullet with a number
                 • Impact bullet
                 [Node.js] [Kubernetes] [Kafka] …
```

- Left column (≥ 60rem): dates in mono, tabular, `--color-text-subtle`, sticky within its entry. Below 60rem dates sit above the title.
- A 1 px vertical rule connects entries; current role gets an accent dot.
- Duration is shown inline in the meta line, e.g. `Mar 2023 – Present · 1 yr 9 mo` (computed at build in `lib/dates.ts`; never hidden behind hover).
- **Progressive disclosure:** show summary + first 2 highlights; remaining highlights + stack in a `<details>` ("Show more") styled as a text button. Most recent role is expanded by default.
- Multiple roles at the same company are grouped under one company header with nested role rows.

### 6.2 Date helper (`lib/dates.ts`)

```ts
export function formatRange(start: string, end?: string, locale = 'en-US'): string;
export function formatDuration(start: string, end?: string): string; // "2 yrs 3 mos"
```

Parse `YYYY-MM` as **UTC** (`new Date(Date.UTC(y, m - 1))`) to avoid the timezone off-by-one present in the legacy `new Date("2024-03")` usage. Unit-test both helpers (Phase 6).

---

## 7. Skills (`components/sections/Skills.astro`)

- **No percentages, no bars, no star ratings.** (Fixes D2.)
- Layout: definition-list style grid — group label in left column (mono, uppercase, xs), chips on the right. 1 column on mobile.

```
LANGUAGES     [TypeScript★] [Java★] [Go] [SQL] [Python]
BACKEND       [NestJS★] [Spring Boot★] [Express] [gRPC] [GraphQL]
DATA          [PostgreSQL★] [Redis] [Kafka] [MongoDB]
CLOUD & INFRA [Kubernetes★] [Docker] [AWS] [Terraform] [GitHub Actions]
PRACTICES     [Microservices] [DDD] [Event-driven] [Observability] [TDD]
```

- `primary: true` chips use the accent-soft variant; a short legend reads "★ = daily drivers" (or similar, visually just the styling — legend text in `--color-text-subtle`).
- Optional chip icon (`simple-icons:*`) at 14 px, monochrome (`currentColor`), never brand-colored.
- Max ~6 groups, ~6 items per group. Fewer, sharper items beat long lists.

---

## 8. About (`components/sections/About.astro`)

```
[2–3 short paragraphs, first-person, human]    │  Education
                                                │  [logo] B.Sc. Computer Science
                                                │  Cairo University · 2018–2022
                                                │
                                                │  Currently
                                                │  Reading: …   Learning: …
                                                │
                                                │  Elsewhere
                                                │  [socials icon row]
```

- Two columns at ≥ 60rem: prose (7) + aside (5) with small labelled blocks.
- Education is a compact block here, not a section. (Fixes D4.)
- "Currently" block is optional, driven by `profile.currently?` — gives personality and signals active learning.
- **Remove** the stats tiles ("≈3 Years", "10+ Projects"). Vague counters read as filler; concrete metrics live on projects.

---

## 9. Contact (`components/sections/Contact.astro`)

### 9.1 Layout

```
06 — Contact
Let's build something reliable.                       ← h2
Short sentence: what you're open to + response time.  ← lead

┌ left ─────────────────────────┐ ┌ right (form card) ─────────────┐
│ ✉ name@domain   [Copy]        │ │ Name        [____________]     │
│ in LinkedIn ↗                 │ │ Email       [____________]     │
│ Based in Cairo · UTC+2        │ │ Message     [____________]     │
│ Typically replies within 48h  │ │             [____________]     │
│                               │ │ [hidden honeypot]              │
│                               │ │ [Send message →]               │
└───────────────────────────────┘ └────────────────────────────────┘
```

### 9.2 Form backend — **MUST actually deliver** (fixes B5)

Choose one; recommended first:

| Provider | Free tier | Notes |
|---|---|---|
| **Web3Forms** (recommended) | 250 submissions/mo | Access key is public-safe by design; supports honeypot + hCaptcha; JSON API |
| Formspree | 50/mo | Mature, spam filtering |
| Cloudflare Worker + Resend/MailChannels | generous | Full control, more setup |

Spec (Web3Forms):

```html
<form id="contact-form" action="https://api.web3forms.com/submit" method="POST" novalidate>
  <input type="hidden" name="access_key" value={import.meta.env.PUBLIC_WEB3FORMS_KEY} />
  <input type="hidden" name="subject" value="New message from ahmedukamel.me" />
  <input type="checkbox" name="botcheck" class="visually-hidden" tabindex="-1" autocomplete="off" />
  <label for="cf-name">Name</label>
  <input id="cf-name" name="name" autocomplete="name" required maxlength="100" />
  <label for="cf-email">Email</label>
  <input id="cf-email" name="email" type="email" autocomplete="email" required />
  <label for="cf-message">Message</label>
  <textarea id="cf-message" name="message" rows="6" required minlength="10" maxlength="5000"></textarea>
  <button type="submit">Send message</button>
  <p id="cf-status" role="status" aria-live="polite"></p>
</form>
```

- **Progressive enhancement:** without JS, the form POSTs normally (provider redirect page; set `redirect` hidden field to `https://ahmedukamel.me/?sent=1#contact`).
- With JS (`scripts/contact-form.ts`):
  1. On submit, run native constraint validation; show inline errors under each field (`aria-describedby`, `aria-invalid="true"`), focus first invalid field.
  2. Button → `aria-busy="true"`, label "Sending…", disabled.
  3. `fetch` with JSON body, 10 s `AbortController` timeout.
  4. Success: replace form with a success panel ("Thanks, {name} — I'll reply within 48 h."), move focus to it.
  5. Failure: keep input, show error in `#cf-status` with a `mailto:` fallback link prefilled with subject/body.
- **No `alert()` anywhere.**
- Key stored as repo **Actions variable** `PUBLIC_WEB3FORMS_KEY` and passed to the build env.

### 9.3 Copy-email button

`navigator.clipboard.writeText(email)`; button label swaps to "Copied ✓" for 2 s; status announced via a shared `aria-live` region. Fallback: select text.

---

## 10. Footer (`components/layout/Footer.astro`)

```
AK  Ahmed Kamel — Senior Software Engineer
[GitHub] [LinkedIn] [X] [YouTube] [Stack Overflow] [Email] [RSS*]

© 2026 Ahmed Kamel · Built with Astro · Source ↗ · Last updated Dec 2026
```

- Socials from `socials` collection as 20 px monochrome icons with accessible names, 44×44 px hit areas. (Replaces Reach Me / shields.io badges — fixes D3.)
- Year and "last updated" computed at build (`new Date()` / last git commit date via `git log -1 --format=%cI` in a build-time helper).
- RSS only when Phase 7 blog exists.

---

## 11. 404 page (`pages/404.astro`)

Same layout shell. Content: "404 — This route isn't deployed." + mono line `GET {pathname} → 404` (pathname filled by a tiny inline script) + buttons "Go home" / "View work" + the command palette hint.

---

## 12. Copywriting guidelines (for the content refresh)

- Headline: outcome-oriented, ≤ 14 words, no buzzword stacks.
- Experience bullets: **Action verb + what + measurable result** ("Migrated billing to event-driven architecture, cutting failed charges 35%").
- Project tagline: what it is + for whom, ≤ 120 chars.
- Avoid: "passionate", "rockstar", "guru", "≈", stacked adjectives.

## Acceptance Criteria

- [ ] Section order and ids exactly as §1.1; old anchors `#projects`, `#experience`, `#skills`, `#about`, `#contact` work.
- [ ] Header nav highlights the active section without any `scroll` event listener.
- [ ] Mobile menu is a `<dialog>`; Esc closes; focus returns to the hamburger.
- [ ] Hero h1 present in HTML; no typing effect; next section heading visible above the fold at 1440×900.
- [ ] Each featured project card has exactly one link (stretched); case study pages render for every non-draft project.
- [ ] Skills render with no percentages or bars.
- [ ] Education appears inside About; no standalone Education or Reach Me section.
- [ ] Contact form delivers a real email (tested), works without JS, shows inline validation and success/error states, contains no `alert()`.
- [ ] Footer socials are SVG icons with accessible names; no requests to `img.shields.io`.
- [ ] 404 page is served for unknown routes on GitHub Pages.

## Out of Scope

Entrance animations and the ⌘K palette (Phase 3), meta tags and OG images (Phase 4).
