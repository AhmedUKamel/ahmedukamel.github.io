# Phase 5 — Accessibility

**Goal:** Conform to **WCAG 2.2 Level AA** across all pages, in both themes, with keyboard, screen reader, zoom, and reduced-motion users fully supported.

**Fixes:** A1, A2, A3.

---

## 1. Document structure

| Requirement | Spec |
|---|---|
| Language | `<html lang="en">` |
| Landmarks | Exactly one each of `<header>` (banner), `<nav aria-label="Primary">`, `<main id="main">`, `<footer>` (contentinfo). Footer social list in `<nav aria-label="Social">`. |
| Headings | One `h1` per page; `h2` per section; `h3` per card/entry. Never choose a level for its size. |
| Sections | `<section aria-labelledby="<id>-title">` |
| Lists | Nav items, tags, highlights, socials are real `<ul>/<li>` |
| Skip link | First focusable element: `<a class="skip-link" href="#main">Skip to content</a>`; visually hidden until focused, then appears top-left above header (`z-index` over sticky header). `<main tabindex="-1">` so focus lands. |
| Page titles | Unique per page (Phase 4) |

## 2. Keyboard

| Element | Requirement |
|---|---|
| All interactive elements | Reachable with Tab in visual order; no positive `tabindex` |
| Theme toggle | `<button type="button" aria-label="Theme: system (click to switch to light)">`; Enter/Space activate |
| Hamburger | `<button aria-expanded="false" aria-controls="mobile-nav" aria-label="Open menu">`; toggles to "Close menu" |
| Mobile nav | `<dialog>` via `showModal()` → focus trapped, Esc closes, focus returns to trigger |
| Command palette | See Phase 3 §6.3 |
| Experience "Show more" | Native `<details>/<summary>` |
| Project cards | One tab stop per card (stretched link) |
| Copy email | `<button>`; result announced via live region |
| Case-study diagram zoom | `<button>` wrapping the figure opens a `<dialog>` |

### 2.1 Focus visibility

Remove legacy `outline: none` rules entirely. Global rule:

```css
:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 3px;
  border-radius: var(--radius-sm);
}
:focus:not(:focus-visible) { outline: none; }
```

- Focus indicator contrast ≥ 3:1 against adjacent colors in both themes (WCAG 2.4.11/2.4.13 spirit).
- Sticky header MUST NOT obscure focused elements: `scroll-padding-top: calc(var(--header-h) + var(--space-4))` on `html` (WCAG 2.4.11 Focus Not Obscured).

## 3. Screen readers

- Decorative icons: `aria-hidden="true"` + `focusable="false"`.
- Icon-only links/buttons: accessible name (e.g. `aria-label="GitHub (opens in new tab)"`).
- External links (`target="_blank"`): append visually-hidden " (opens in new tab)"; `rel="noopener noreferrer"`.
- Logos: `alt=""` when the company name is adjacent in text (it always is); otherwise `alt="<Company> logo"`.
- Project covers: meaningful `alt` from `coverAlt` (enforced by schema).
- Dates: wrap in `<time datetime="2023-03">Mar 2023</time>`.
- "Present"/current role: text, not just a colored dot.
- Availability badge: dot is `aria-hidden`; text label carries meaning.
- Metrics: `<dl>` with `<dt>` label / `<dd>` value so pairs are read together.
- One global polite live region (`<div id="announcer" aria-live="polite" class="visually-hidden">`) for copy/theme/form announcements.
- Active nav link: `aria-current="true"` (sections) / `aria-current="page"` (pages).

## 4. Forms (Contact)

- Visible `<label for>` on every field (no placeholder-as-label). Placeholders MAY show an example, never instructions.
- `autocomplete` tokens: `name`, `email`.
- Required fields: `required` + visible "(required)" text or a legend explaining all fields are required.
- Errors: text message below field, linked with `aria-describedby`, `aria-invalid="true"` set; on submit, focus first invalid field; error text is specific ("Enter an email like name@example.com").
- Don't rely on color alone for error state (icon + text).
- Status (`Sending…`, success, failure) in `role="status"`.
- Honeypot field: `tabindex="-1"`, `aria-hidden="true"`, `autocomplete="off"`, visually hidden.
- Target size: inputs and button ≥ 44 px tall.

## 5. Visual

| Requirement | Spec |
|---|---|
| Text contrast | Per Phase 1 §2.3 (≥ 4.5:1; body text targets 7:1) in **both** themes |
| Non-text contrast | Input borders, focus rings, icon-only buttons ≥ 3:1 |
| Color independence | Links in prose are underlined; active nav has underline, not only color; primary skills chips differ by background **and** a visible marker |
| Resize | Usable at 200% zoom with no loss; reflow at 320 CSS px width (400% zoom) without horizontal scroll (except code blocks) |
| Text spacing | No clipping when applying WCAG 1.4.12 text-spacing bookmarklet |
| Target size | All targets ≥ 24×24 px (WCAG 2.5.8); primary controls ≥ 44×44 px |
| Forced colors | Test in Windows High Contrast / `forced-colors: active`: borders on cards and buttons visible (`border: 1px solid` rather than only box-shadow), focus outline uses `Highlight` |
| Motion | Phase 3 §8 |

## 6. Testing protocol

### Automated (CI, Phase 6)

- `@axe-core/playwright` against `/`, one case study, `/404`, in light and dark (`page.emulateMedia({ colorScheme })`), and with mobile viewport + menu open + palette open.
- Lighthouse Accessibility = 100.

### Manual (once per release, checklist in PR template)

- [ ] Keyboard-only pass through every page: visible focus everywhere, logical order, no traps, skip link works.
- [ ] VoiceOver (macOS Safari) and NVDA (Windows Firefox) **or** Orca (Linux Firefox): headings list, landmarks list, links list make sense out of context; form errors announced; palette usable.
- [ ] 200% and 400% zoom.
- [ ] `prefers-reduced-motion: reduce` and `forced-colors: active` emulation.
- [ ] Mobile: iOS VoiceOver swipe-through of home page.

## Acceptance Criteria

- [ ] Zero axe-core violations (serious/critical/moderate/minor) on all tested states.
- [ ] Lighthouse Accessibility = 100 on all pages.
- [ ] No `div`/`span` with click handlers anywhere (`grep -rE "<(div|span)[^>]*on(click|keydown)" src` → nothing).
- [ ] No `outline: none` without a `:focus-visible` replacement.
- [ ] Manual checklist in §6 completed and recorded in the release PR.

## Out of Scope

AAA conformance beyond body-text contrast, sign-language/captions (no media content).
