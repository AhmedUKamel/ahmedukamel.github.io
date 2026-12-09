## Summary

<!-- What changed and why. -->

## Screenshots

<!-- Light + dark, mobile + desktop. Delete if there is no visual change. -->

|         | Light | Dark |
| ------- | ----- | ---- |
| Desktop |       |      |
| Mobile  |       |      |

## Content-only change?

- [ ] Yes: only `src/data/*.json` or `src/content/**` changed (no code, styles or config)

## Manual accessibility checklist

<!-- Skip for content-only changes. Full list: specs/phase-5-accessibility.md §6 -->

- [ ] Whole page is usable with the keyboard only; focus is always visible and never trapped
- [ ] Zoom to 200% and 400% (320 px wide): no loss of content, no horizontal scroll
- [ ] `prefers-reduced-motion: reduce`: nothing moves
- [ ] Screen reader pass (VoiceOver / NVDA) on any new or changed component
- [ ] Both themes keep text contrast ≥ 4.5:1 (UI ≥ 3:1)

## CI

`verify`, `e2e`, `lighthouse` and `links` must be green.
