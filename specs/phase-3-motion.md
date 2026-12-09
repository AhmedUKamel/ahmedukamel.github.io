# Phase 3 — Motion & Interaction

**Goal:** Replace the stack of competing effects with a small, purposeful motion system plus one signature interaction that makes the site memorable without feeling like a template.

**Fixes:** B1, B2, B3, P4, D1.

---

## 1. Motion principles

1. **Motion explains, never decorates.** Every animation answers "what changed?" or "where did this come from?".
2. **Fast and subtle.** 150–500 ms, small distances (≤ 12 px), `--ease-out`.
3. **Once.** Entrance animations run once per element per page load.
4. **CSS first.** JS only to toggle a class or attribute; never per-frame style writes.
5. **Reduced motion is a first-class mode**, not an afterthought.

## 2. Removal list (all MUST be deleted, not ported)

| Effect | Legacy location | Reason |
|---|---|---|
| Typing effect on hero name | `script.js:765` | Blanks h1, hurts LCP/SEO, dated |
| Hero parallax (`translateY(scrollY*0.5)`) | `script.js:815` | Per-frame layout work; jank |
| `.float` scroll-parallax on logos | `script.js:1058` | Logos drift off-screen (B3) |
| `float` infinite keyframe on logos | `style.css:2548` | Distracting |
| Magnetic hero buttons | `script.js:1071` | Gimmick; hurts click accuracy |
| 3D tilt on project cards | `script.js:1116` | Gimmick; motion-sickness risk |
| Ripple on buttons and cards | `script.js:836,1090` | Material-era cliché; cards aren't buttons |
| Hover `scale(1.02)` via JS on project cards | `script.js:824` | Replaced by CSS hover |
| Pulse / heartbeat / shimmer / glow / particle keyframes | `style.css` | Noise |
| Skill bar fill animation | `script.js:666` | Skill bars removed (Phase 2) |

## 3. Retained motion inventory

| # | Interaction | Trigger | Spec | Implementation |
|---|---|---|---|---|
| M1 | Section entrance | Element enters viewport | `opacity 0→1`, `translateY(12px→0)`, 500 ms `--ease-out`; children stagger 60 ms, max 6 steps | CSS scroll-driven animation (§4.1) with IO fallback (§4.2) |
| M2 | Card hover | `:hover` on `(hover: hover) and (pointer: fine)` | Border color → strong; cover `scale(1.02)` 500 ms; "→" `translateX(2px)` 150 ms | Pure CSS |
| M3 | Button hover/active | `:hover`, `:active` | bg color 150 ms; `:active` `translateY(1px)` | Pure CSS |
| M4 | Header scrolled state | Sentinel IO | border + shadow fade 250 ms | Class toggle |
| M5 | Active nav underline | IO on sections | Underline `scaleX(0→1)` from left, 250 ms | `aria-current` attribute selector |
| M6 | Theme switch | Toggle click | Cross-fade via View Transitions API, 250 ms | `document.startViewTransition` if supported |
| M7 | Page navigation (home ↔ case study) | Link click | Shared-element morph of project cover + title | Astro `<ClientRouter />` + `transition:name` (§5) |
| M8 | Availability badge dot | Always | Slow 2.4 s opacity pulse on the **dot only** (6 px) | CSS keyframe; disabled under reduced motion |
| M9 | Details expand (Experience "Show more") | Toggle | `interpolate-size: allow-keywords` + `height` transition, 250 ms | CSS (progressive; instant where unsupported) |
| M10 | Command palette open/close | ⌘K / button | Backdrop fade 150 ms; panel `scale(0.98→1)` + fade 150 ms | CSS on `dialog[open]` + `@starting-style` |

Nothing else animates.

## 4. Entrance animation implementation

### 4.1 Primary: CSS scroll-driven animations

```css
@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) {
    [data-reveal] {
      animation: reveal linear both;
      animation-timeline: view();
      animation-range: entry 0% entry 40%;
    }
  }
}

@keyframes reveal {
  from { opacity: 0; translate: 0 12px; }
  to   { opacity: 1; translate: 0 0; }
}
```

### 4.2 Fallback: one shared IntersectionObserver (`scripts/reveal.ts`)

Only runs when `!CSS.supports('animation-timeline: view()')` and reduced motion is not requested.

```ts
const els = document.querySelectorAll<HTMLElement>('[data-reveal]');
document.documentElement.classList.add('js-reveal');           // hides only when JS can reveal
const io = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    (e.target as HTMLElement).dataset.revealed = '';
    io.unobserve(e.target);
  }
}, { rootMargin: '0px 0px -10% 0px', threshold: 0.1 });
els.forEach((el) => io.observe(el));
```

```css
.js-reveal [data-reveal]:not([data-revealed]) { opacity: 0; translate: 0 12px; }
.js-reveal [data-reveal] { transition: opacity 500ms var(--ease-out), translate 500ms var(--ease-out); }
```

**Critical rule:** content is never hidden by CSS unless the class that guarantees it will be revealed (`js-reveal`) is present. No-JS users and crawlers always see content. (Structurally fixes B1: elements exist in HTML at load, so observers always find them.)

### 4.3 Stagger

Children get `style="--i: N"` at build time (from the `.map` index); CSS uses `animation-delay: calc(min(var(--i), 6) * 60ms)` / `transition-delay` equivalently.

### 4.4 Where to apply `data-reveal`

Section headings, each project card, each experience entry, each skills row, About columns, Contact columns. **Not** on the hero (above the fold — must be instant) or the header.

## 5. Page transitions (M7)

- Add `<ClientRouter />` (Astro View Transitions) in `BaseLayout`.
- `transition:name={`project-cover-${slug}`}` on the card cover and the case-study cover; same for the title.
- `transition:animate="fade"` default for the rest.
- All client scripts MUST re-initialise on `astro:page-load` (not `DOMContentLoaded`) and clean up on `astro:before-swap`.
- If this adds complexity or bugs, it MAY be dropped — it is the lowest-priority motion item. Native cross-document view transitions (`@view-transition { navigation: auto; }`) are an acceptable zero-JS alternative.

## 6. Signature interaction — Command palette (⌘K)

A keyboard-first palette is on-brand for a software engineer, useful, and small (~3 KB).

### 6.1 Triggers

- `⌘K` (macOS) / `Ctrl+K` (others), and `/` when focus is not in an input.
- Visible button in header: `[⌘K]` kbd-styled chip (label adapts to platform; `aria-label="Open command palette"`, `aria-keyshortcuts="Control+K Meta+K"`).
- Hint text in footer and 404 page.

### 6.2 Commands

| Group | Command | Action |
|---|---|---|
| Navigate | Go to Work / Experience / Skills / About / Contact | Scroll to section (or navigate `/#id` from other pages) |
| Projects | One entry per non-draft project | Open case study |
| Actions | Copy email | Clipboard + toast "Email copied" |
| Actions | Download résumé | Trigger download |
| Actions | Toggle theme | Cycle theme |
| Links | GitHub / LinkedIn / … | Open in new tab |

Data is serialised at build time into `<script type="application/json" id="cmdk-data">` — no runtime fetch.

### 6.3 Behaviour

- Rendered as `<dialog class="cmdk" aria-label="Command palette">` opened with `showModal()`.
- Input: `role="combobox" aria-expanded="true" aria-controls="cmdk-list" aria-activedescendant="<id>"`.
- List: `role="listbox"` with group headings (`role="presentation"` + `aria-labelledby` on groups), options `role="option" aria-selected`.
- Filtering: case-insensitive subsequence match on label + keywords, ranked by (prefix match > word-start match > subsequence). No library.
- Keys: `↑/↓` move, `Enter` run, `Esc` close, `Tab` stays in dialog, `Home/End` jump.
- Empty state: "No results for "{q}"".
- Focus returns to the previously focused element on close.
- Lazy: the palette script is loaded on first trigger via dynamic `import()`; only a ~300 B key listener is eager.

## 7. Client JS budget & rules

| Script | Loads | Budget (gz) |
|---|---|---|
| Theme init (inline, head) | eager | < 0.4 KB |
| Theme toggle | eager | < 0.8 KB |
| Header (sentinel + active section + mobile dialog) | eager | < 1.5 KB |
| Reveal fallback | conditional | < 0.5 KB |
| Contact form | `client:visible`-equivalent (IO-triggered import) | < 2 KB |
| Command palette | on first trigger | < 3.5 KB |
| ClientRouter (if used) | eager | Astro-provided |
| **Total eager** | | **≤ 15 KB** (with ClientRouter), ≤ 4 KB without |

Rules:

- Zero `window.addEventListener('scroll', …)`. Zero `requestAnimationFrame` loops.
- No inline `style` writes except CSS custom properties (`el.style.setProperty('--x', …)`).
- Use `{ passive: true }` for any touch/wheel listener (there should be none).

## 8. Reduced motion

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

Plus, in JS: skip `startViewTransition`, skip reveal fallback, use `behavior: 'auto'` for programmatic scrolls.

## Acceptance Criteria

- [ ] None of the effects in §2 remain (`grep -rE "tilt|magnetic|ripple|typeWriter|parallax" src` → nothing).
- [ ] `grep -r "addEventListener('scroll'" src` → nothing.
- [ ] With JS disabled, all content is visible (no element stuck at `opacity: 0`).
- [ ] With `prefers-reduced-motion: reduce` emulated, no element moves.
- [ ] Chrome DevTools Performance: scrolling the full page produces no long tasks and no layout shifts; INP < 100 ms on palette and theme toggle.
- [ ] ⌘K / Ctrl+K / `/` open the palette; fully keyboard operable; passes axe; focus restored on close.
- [ ] Eager JS ≤ 15 KB gzipped (measured from `dist/`).

## Out of Scope

Any WebGL/canvas hero effects, cursor followers, scroll-jacking, sound.
