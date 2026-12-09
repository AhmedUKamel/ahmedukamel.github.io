# Phase 1 — Design System & Foundation

**Goal:** A small, coherent, token-driven design system that reads as "senior engineer": restrained, typographic, one accent color, flawless in light and dark.

**Fixes:** B4, B6, B7, P2, P3, D6.

---

## 1. Design principles

1. **Content first.** Typography and spacing carry the design; decoration is minimal.
2. **One accent.** A single accent hue used for links, focus, primary CTA, and active states. Everything else is neutral.
3. **Quiet surfaces.** Cards are distinguished by a 1 px border and subtle background shift — not heavy shadows or gradients.
4. **Engineered details.** Monospace for metadata (dates, tags, metrics), tabular numerals, hairline rules, precise alignment to a grid.
5. **Every value is a token.** No raw hex, px font sizes, or magic spacing values in component CSS.

## 2. Color

Keep the brand lineage of the current site (navy + warm sand) but rationalise it into scales.

### 2.1 Palette primitives (`tokens.css`)

Define with OKLCH for perceptual uniformity; provide hex fallbacks only if a target browser lacks support (all evergreen browsers support OKLCH).

| Token | Light-ish role | Value (OKLCH) | ≈ Hex |
|---|---|---|---|
| `--navy-950` | darkest bg (dark theme) | `oklch(0.17 0.02 245)` | `#0d1620` |
| `--navy-900` | | `oklch(0.22 0.03 245)` | `#152231` |
| `--navy-800` | | `oklch(0.29 0.04 245)` | `#1f3346` |
| `--navy-700` | brand navy (current `#1b3c53` family) | `oklch(0.35 0.06 240)` | `#1b3c53` |
| `--navy-500` | | `oklch(0.50 0.06 240)` | tuned for 4.5:1 muted text |
| `--sand-50` | lightest bg (light theme) | `oklch(0.98 0.008 70)` | `#fbf8f5` |
| `--sand-100` | | `oklch(0.96 0.012 65)` | `#f6f0ea` |
| `--sand-200` | | `oklch(0.91 0.02 60)` | `#e9ddd2` |
| `--sand-400` | | `oklch(0.64 0.03 55)` | tuned for 3:1 input borders |
| `--amber-400` | accent (dark theme) | `oklch(0.78 0.11 70)` | `#e0a96a` |
| `--amber-600` | accent (light theme) | `oklch(0.50 0.12 55)` | tuned for 4.5:1 links / button |

Exact values MUST be tuned so every text/background pair below meets contrast targets (verify with a contrast checker; record final values in this file).

**Final values** live in `src/styles/tokens.css`; the three tuned primitives above differ from the original draft. Additional tuned semantic values: light `--color-text-subtle` = `oklch(0.50 0.03 240)`, dark `--color-border-strong` = `oklch(0.55 0.03 245)`, dark `--color-text-subtle` = `oklch(0.70 0.02 80)`.

### 2.2 Semantic tokens

```css
:root {
  color-scheme: light dark;

  /* surfaces */
  --color-bg:            light-dark(var(--sand-50),  var(--navy-950));
  --color-surface:       light-dark(#ffffff,         var(--navy-900));
  --color-surface-muted: light-dark(var(--sand-100), var(--navy-800));
  --color-border:        light-dark(var(--sand-200), oklch(0.32 0.03 245));
  --color-border-strong: light-dark(var(--sand-400), oklch(0.42 0.03 245));

  /* text */
  --color-text:          light-dark(var(--navy-700), oklch(0.95 0.01 80));
  --color-text-muted:    light-dark(var(--navy-500), oklch(0.78 0.02 80));
  --color-text-subtle:   light-dark(oklch(0.58 0.03 240), oklch(0.65 0.02 80));

  /* accent */
  --color-accent:        light-dark(var(--amber-600), var(--amber-400));
  --color-accent-fg:     light-dark(#ffffff,          var(--navy-950));
  --color-accent-soft:   color-mix(in oklch, var(--color-accent) 12%, transparent);

  /* status */
  --color-success:       light-dark(oklch(0.55 0.13 150), oklch(0.75 0.14 150));

  /* focus */
  --focus-ring: 0 0 0 2px var(--color-bg), 0 0 0 4px var(--color-accent);
}

:root[data-theme='light'] { color-scheme: light; }
:root[data-theme='dark']  { color-scheme: dark; }
```

`light-dark()` + `color-scheme` drives both themes from one declaration; the explicit `data-theme` attribute overrides the OS preference.

### 2.3 Contrast requirements

| Pair | Minimum |
|---|---|
| `--color-text` on `--color-bg` / `--color-surface` | 7:1 (AAA body) |
| `--color-text-muted` on `--color-bg` / `--color-surface` | 4.5:1 |
| `--color-text-subtle` on `--color-bg` | 4.5:1 (it is used for real text) |
| `--color-accent` on `--color-bg` (links) | 4.5:1 |
| `--color-accent-fg` on `--color-accent` (primary button) | 4.5:1 |
| `--color-border-strong` on `--color-bg` (input borders) | 3:1 |

**Banned:** any gradient using `#667eea`, `#764ba2`, `#f093fb`, `#f5576c`, `#28a745`/`#20c997`. No raw colors outside `tokens.css` (enforced by Stylelint, Phase 6).

### 2.4 Verified contrast (OKLCH→sRGB, WCAG 2.x)

| Pair | Light | Dark | Target |
|---|---|---|---|
| text / bg | 10.6 | 16.5 | 7 |
| text / surface | 11.2 | 14.9 | 7 |
| muted / bg | 5.6 | 9.5 | 4.5 |
| muted / surface-muted | 5.3 | 7.0 | 4.5 |
| subtle / bg | 5.6 | 7.1 | 4.5 |
| accent / bg | 5.9 | 9.4 | 4.5 |
| accent-fg / accent | 6.3 | 9.4 | 4.5 |
| border-strong / bg | 3.2 | 4.0 | 3 |

## 3. Typography

### 3.1 Families

| Role | Family | Weights | Loading |
|---|---|---|---|
| Sans (UI + body + headings) | **Inter Variable** (or Geist Sans) | 400–700 variable | self-hosted WOFF2, Latin subset |
| Mono (metadata, tags, code) | **JetBrains Mono Variable** (or Geist Mono) | 400–500 | self-hosted WOFF2, Latin subset |

- Install via `@fontsource-variable/inter` and `@fontsource-variable/jetbrains-mono`, import only the `latin` subset CSS.
- `font-display: swap`.
- ~~`<link rel="preload" as="font" …>` for the Inter latin file.~~ **Dropped in Phase 6:** with the preload, Lighthouse (mobile, simulated) held the hero headline until the 48 KB font arrived (LCP ≈ 1.81 s, over the 1.8 s gate); without it LCP ≈ 1.74 s and CLS stays ≈ 0.011 thanks to the metric-matched fallback below.
- Use `size-adjust`/`ascent-override` fallback (`@font-face { font-family: 'Inter Fallback'; src: local('Arial'); size-adjust: 107%; … }`) to keep CLS ≈ 0. Astro's experimental fonts API or `fontaine` MAY generate this automatically.
- Enable `font-feature-settings: 'cv11', 'ss01'` (Inter: single-storey a off, straight-sided digits) and `font-variant-numeric: tabular-nums` on dates/metrics.

### 3.2 Type scale (fluid, 360 px → 1280 px)

```css
:root {
  --text-xs:   clamp(0.75rem, 0.73rem + 0.1vw, 0.8rem);
  --text-sm:   clamp(0.875rem, 0.85rem + 0.12vw, 0.94rem);
  --text-base: clamp(1rem, 0.97rem + 0.15vw, 1.0625rem);
  --text-lg:   clamp(1.125rem, 1.08rem + 0.25vw, 1.25rem);
  --text-xl:   clamp(1.25rem, 1.15rem + 0.5vw, 1.5rem);
  --text-2xl:  clamp(1.5rem, 1.3rem + 1vw, 2rem);
  --text-3xl:  clamp(2rem, 1.6rem + 2vw, 3rem);
  --text-4xl:  clamp(2.5rem, 1.8rem + 3.5vw, 4.5rem);   /* hero name */

  --leading-tight: 1.1;
  --leading-snug: 1.3;
  --leading-normal: 1.6;

  --tracking-tight: -0.025em;  /* headings ≥ 2xl */
  --tracking-wide: 0.08em;     /* uppercase eyebrows */
}
```

| Element | Size | Weight | Leading | Tracking | Family |
|---|---|---|---|---|---|
| Hero name (h1) | 4xl | 700 | tight | tight | sans |
| Section heading (h2) | 3xl | 650 | tight | tight | sans |
| Section eyebrow (e.g. `01 — Work`) | xs, uppercase | 500 | — | wide | mono |
| Card title (h3) | xl | 600 | snug | -0.01em | sans |
| Body | base | 400 | normal | 0 | sans |
| Meta (dates, location) | sm | 400 | snug | 0 | mono, tabular |
| Tag/chip | xs | 500 | 1 | 0 | mono |

Body copy max width: `65ch`.

## 4. Spacing, layout, radius, elevation

```css
:root {
  /* 4px base */
  --space-1: 0.25rem; --space-2: 0.5rem; --space-3: 0.75rem; --space-4: 1rem;
  --space-5: 1.5rem;  --space-6: 2rem;   --space-7: 3rem;    --space-8: 4rem;
  --space-9: 6rem;    --space-10: 8rem;

  --section-gap: clamp(var(--space-8), 6vw + 1rem, var(--space-10));

  --container-max: 72rem;       /* 1152px */
  --container-narrow: 46rem;    /* prose, case studies */
  --gutter: clamp(1rem, 4vw, 2rem);

  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 16px;
  --radius-full: 999px;

  --shadow-sm: 0 1px 2px oklch(0 0 0 / 0.06);
  --shadow-md: 0 4px 16px -4px oklch(0 0 0 / 0.12);
  --shadow-lg: 0 12px 40px -12px oklch(0 0 0 / 0.25);

  --header-h: 4rem;

  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  --duration-fast: 150ms;
  --duration-base: 250ms;
  --duration-slow: 500ms;
}
```

Grid: 12-column CSS grid inside `.container` at ≥ 960 px; single column below. Breakpoints are content-driven; default set: `40rem` (640), `60rem` (960), `80rem` (1280). Components use **container queries** (`container-type: inline-size`) for card layouts rather than viewport media queries.

## 5. Theming behaviour

1. Inline, render-blocking script in `<head>` **before** any stylesheet (prevents flash):

```html
<script is:inline>
  (() => {
    const stored = localStorage.getItem('theme');
    if (stored === 'light' || stored === 'dark') {
      document.documentElement.dataset.theme = stored;
    }
  })();
</script>
```

2. No stored value → no attribute → `color-scheme: light dark` follows the OS.
3. Toggle cycles **system → light → dark → system**; button label/icon reflects the state (`aria-label="Theme: system"` etc.). Storing `system` removes the key.
4. Toggle uses `document.startViewTransition()` when available for a cross-fade; respects reduced motion.
5. `<meta name="theme-color">` emitted twice with `media="(prefers-color-scheme: light|dark)"`, and updated by the toggle script.
6. **No JS ever writes colors.** The navbar scroll state is a class (`.is-scrolled`) styled in CSS with tokens. (Fixes B4.)

## 6. Iconography

- Replace Font Awesome with **`astro-icon`** using Iconify sets:
  - UI icons: `lucide:*` (stroke 1.75, size 1em or 1.25em).
  - Brand icons: `simple-icons:*` (GitHub, LinkedIn, X, YouTube, Stack Overflow, etc.).
- Icons are inlined SVG at build time; only used icons ship.
- Decorative icons: `aria-hidden="true"`. Icon-only buttons/links: an accessible name via `aria-label` or visually-hidden text.
- Wrap in `src/components/ui/Icon.astro` with props `name`, `size`, `label?`.

## 7. Images & assets

| Asset | Requirement |
|---|---|
| Company / institution / project logos | Prefer clean SVG run through SVGO (`--multipass`), target < 5 KB. If only raster exists: source ≥ 2× display size, served via `<Image>` as AVIF/WebP, target < 10 KB. **Re-source `skygate-logo.svg` (100 KB, contains embedded raster) and `fcai-logo.jpg` (276 KB).** |
| Project covers | 16:10, source ≥ 1600×1000, `<Picture formats={['avif','webp']} widths={[480, 800, 1200, 1600]} sizes="(min-width: 60rem) 50vw, 100vw">` |
| Portrait | Square, source ≥ 800×800, served at 1×/2×, `fetchpriority="high"` only if it is the LCP element |
| Favicon | Monogram "AK" SVG using tokens' navy/amber, with `prefers-color-scheme` inside the SVG |

All `<img>` MUST have intrinsic `width`/`height` (Astro does this automatically for `astro:assets`). Below-the-fold images `loading="lazy" decoding="async"`.

## 8. CSS architecture

```css
/* src/styles/global.css — imported once in BaseLayout */
@layer reset, tokens, base, layout, components, utilities;

@import './reset.css'     layer(reset);
@import './tokens.css'    layer(tokens);
@import './base.css'      layer(base);
@import './layout.css'    layer(layout);
@import './utilities.css' layer(utilities);
/* component styles live in each .astro file's scoped <style>, placed in layer(components) */
```

Rules:

- Component styles are **scoped** in their `.astro` file. Global CSS is limited to reset, tokens, element defaults, `.container`, `.visually-hidden`, `.stack`/`.cluster` layout primitives.
- No `!important` (except inside `prefers-reduced-motion` reset).
- No ID selectors for styling. Max specificity: one class + one pseudo-class.
- Use logical properties (`margin-inline`, `padding-block`, `inset-inline-start`) everywhere — this makes Phase 7 RTL nearly free.
- Use native CSS nesting sparingly (max 2 levels).
- Budget: global CSS ≤ 8 KB gzipped; total CSS per page ≤ 20 KB gzipped.

## 9. Base UI components (spec)

| Component | Props | Variants / notes |
|---|---|---|
| `Button.astro` | `href?`, `variant: 'primary'\|'secondary'\|'ghost'`, `size: 'sm'\|'md'`, `icon?`, `iconPosition`, `external?` | Renders `<a>` if `href`, else `<button>`. External adds `target="_blank" rel="noopener noreferrer"` + visually-hidden "(opens in new tab)". Primary = accent bg; secondary = surface + border; ghost = text only. Hover: background shift only; no transforms beyond `translateY(-1px)`. |
| `Tag.astro` | `label`, `primary?` | Mono xs, `--color-surface-muted` bg, radius-full; `primary` uses `--color-accent-soft` bg + accent text. |
| `Card.astro` | `as?`, `href?`, `interactive?` | Border 1 px, radius-lg, surface bg. When `href`, whole card is clickable using the "stretched link" pattern (single `<a>` on the title, `::after` covers card) — never nested anchors. |
| `SectionHeading.astro` | `eyebrow`, `title`, `id`, `description?` | Renders eyebrow (mono) + h2 with `id` used for anchor; optional lead paragraph. |
| `Badge.astro` | `tone: 'success'\|'neutral'`, `pulse?` | Availability indicator: dot + label. |
| `Icon.astro` | see §6 | |
| `VisuallyHidden.astro` | slot | |

## 10. Removals checklist

- [ ] `docs/css/style.css` (2,854 lines) — not ported; rebuilt from tokens.
- [ ] JS-injected `<style>` block (`script.js:856`).
- [ ] Font Awesome CDN link.
- [ ] All inline `style.transform` / `style.background` writes from JS.
- [ ] Duplicate `@keyframes pulse`.

## Acceptance Criteria

- [ ] All colors in component CSS reference semantic tokens (`grep -rE '#[0-9a-fA-F]{3,8}|rgb\(' src/components` returns nothing).
- [ ] Contrast table in §2.3 verified and final values recorded in this file.
- [ ] No flash of wrong theme on hard reload with stored `dark` (test with CPU 6× throttle).
- [ ] Theme follows OS when no preference is stored; toggle cycles 3 states.
- [ ] Inter and JetBrains Mono load from same origin; no requests to cdnjs/fonts.googleapis.
- [ ] Every logo asset < 10 KB transferred; no image without dimensions.
- [ ] Global CSS ≤ 8 KB gzipped.
- [ ] A static "kitchen sink" page (`/_styleguide`, excluded from sitemap, `noindex`) renders all tokens and UI components in both themes for review.

## Out of Scope

Section-level layouts (Phase 2), animation (Phase 3).
