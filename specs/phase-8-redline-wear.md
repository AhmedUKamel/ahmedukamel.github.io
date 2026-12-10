# Phase 8 — RED Line open-source project, experience and skills

> **Status:** implemented 2026-12-10. History rewritten (13 trailers removed, trees identical) and force-pushed; the leftover
> branches `rebuild` and `feat/pinned-posts` (no unique commits) were deleted. The 5 Dependabot GitHub Actions bumps were folded into
> one commit; the TypeScript 7 PR (fails `verify`) was closed unmerged; every Dependabot branch was deleted. `location` and `remote`
> were confirmed by the owner. Project `order: 70`, `featured: false` (listed under "More work" and linked to its case study).
> **Depends on:** the RedLine publishing spec (`ClaudeCode/RedLine/docs/github-publishing-spec.md`). The public repo
> `https://github.com/AhmedUKamel/redline-wear` MUST exist before this phase ships, or the lychee link check in CI fails.

Add **RED Line** (`redline-wear.com`, the owner's family apparel brand) to the portfolio in three places: as an
open-source case study, as an Experience entry, and as new skills. Also remove co-author trailers from this repo's
public commit history.

**Owner decisions (2026-12-10):**

- **O1.** Classification: the owner's own family brand. It runs alongside the full-time job and is shown as **self-employed**.
- **O2.** The repo is public under MIT, with the brand reserved, so the project's `context` is **Open Source**.
- **O3.** Rewrite this repo's history to strip the `Co-Authored-By:` trailers (13 commits on `main`), then force-push.
- **O4.** From now on, no commit, tag or PR in this repo names a tool or co-author.

Conventions follow `specs/README.md` (RFC 2119, repo-relative paths, Acceptance Criteria and Out of Scope at the end).

---

## 8.1 Skills this project demonstrates (evidence map)

All of this is evidence from the RedLine repo. It is the source for every text below, and nothing beyond it may be claimed.

| Skill | Evidence in `AhmedUKamel/redline-wear` |
|---|---|
| E-commerce operations and CRO | 4 phased rollouts (A–D) from a conversion blueprint: 22 work items, 43 recorded owner decisions (`docs/spec-decisions.md`, `docs/implementation-specs.md`) |
| Configuration as code / GitOps | Every setting, product, page and image lives in `store/**` YAML with a `_sync` state machine (`draft → ready → synced → changed`), and each sync is one commit |
| REST API integration | EasyOrders API: products (116 → 145 variants), categories and shipping, using full-object PATCH, rate limits and non-idempotent `POST /orders`. Undocumented behaviour was found and recorded. |
| Cloudflare | DNS (proxied CNAMEs to a SaaS storefront), SSL mode Full, Always Use HTTPS, 301 www → apex, a scoped API token, and DNS-over-HTTPS checks |
| Browser automation and QA | Headless Chromium checks (`scripts/*.mjs`) on both domains at 390 and 1440 px with every write blocked. Final audit: 267 local-vs-live checks, 0 differences. |
| Frontend (theme customization) | `redline-custom.js` / `.css`: sticky mobile order bar, size-chart popup, stock badge, Egyptian phone validation, custom add-to-cart, RTL fixes |
| Media pipelines | ImageMagick and Chromium scripts that build hero slides, banners and category thumbnails from product photos, with Arabic text shaping, size and weight budgets, and byte-identical upload checks |
| Arabic / RTL UX | An Arabic storefront with Cairo typography, bidi-safe phone formatting and Arabic PDF reports |
| Technical documentation and release management | `AGENTS.md` runbook with a dated change log, specs and decision log, CHANGELOG, SemVer tags and releases |
| Security hygiene | Secrets only in `.env`, a history-wide secret audit, gitleaks in CI, push protection |

---

## 8.2 Case study — `src/content/projects/redline-wear.mdx`

The front matter MUST pass the `projects` schema in `src/content.config.ts`:

```yaml
---
title: 'RED Line — Store Operations'
tagline: 'Store config as code for an Egyptian apparel brand: EasyOrders storefront, Cloudflare and verified phased CRO' # ≤120
impact: '4 CRO phases shipped, 267 live checks with 0 drift' # ≤80
role: 'Owner-side technical lead'
period: { start: '2026-11' }          # no end = ongoing
context: Open Source
featured: false                       # the career focus stays on backend work
order: 70                             # after the existing projects; adjust once you see the grid
cover: ../../assets/projects/redline-wear-cover.webp
coverAlt: 'RED Line storefront home page on desktop and mobile: hero slider, trust bar and category tiles in Arabic'
logo: ../../assets/logos/redline-logo.webp
stack: [Cloudflare, EasyOrders API, YAML, Bash, Python, JavaScript, CSS, Headless Chromium, ImageMagick]
categories: [web, infra]
metrics:
  - { value: '267', label: 'live-vs-local checks, 0 differences' }
  - { value: '22', label: 'work items across 4 phases' }
  - { value: '45', label: 'media assets verified byte-for-byte' }
  - { value: '0', label: 'secrets in public history' }
links:
  repo: 'https://github.com/AhmedUKamel/redline-wear'
  live: 'https://redline-wear.com'
draft: false
---
```

The body follows `_template.mdx`, with about 500–700 words and facts only:

- **Context:** a family apparel brand (heavy melton tracksuits, hoodies, sweatpants) selling cash on delivery across
  Egypt on a hosted EasyOrders store behind Cloudflare. The team supplied a CRO blueprint, and I owned the technical side.
- **Problem:** a hosted platform where most settings have no API and a dashboard that silently rewrites content. Theme
  saves left the custom domain stale, and there was no staging environment. Every change goes straight to production.
- **Approach:** the repo is the source of truth, with a YAML file per setting and entity and a `_sync` status. API
  syncs (products, categories, shipping) are built from the files. Everything else gets dashboard checklists. Every
  write is approved, then verified against **both** domains with read-only headless checks, and each phase closes
  with an end-to-end audit. Include a `<Diagram>` or Mermaid figure of the sync flow.
- **Key decisions:** full-object PATCH built from a fresh GET, because a partial PATCH wiped fields. A hidden helper
  category for homepage grids. Shipping thresholds done as an automatic discount because the shipping screen has none.
  Custom JS for the order bar, size popup and phone check instead of switching themes. Phone numbers in local format
  because bidi reordering broke them.
- **Results:** use the metrics above, plus 5 products with up to 40 variants each, a one-page COD order form, 3 test
  orders verified and cancelled, and 410s on removed demo pages. No revenue or conversion numbers: none have been
  measured yet.
- **What I'd do differently:** script the dashboard-only checks earlier; measure throttled-4G load time from day one;
  add pixel/CAPI tracking before the CRO changes so their effect is measurable.

**Arabic (`src/content/projects/ar/redline-wear.mdx`):** translate the overlay fields (`title`, `tagline`, `impact`,
`role`, `coverAlt`, `metrics`) and the body. Set `machineTranslated: true` and `translatedFrom: '<ship date>'` to
match the existing 7.4 process, and add the file to the 7.4 Arabic content inventory in `phase-7-extensions.md`.

**Assets:**

- `src/assets/projects/redline-wear-cover.webp` (new folder): a 1440×900 desktop screenshot of `https://redline-wear.com/`
  with a 390 px mobile shot inset. Capture it with Playwright, which is already a dev dependency. Convert it with `sharp`
  to WebP at ≤ 120 KB.
- `src/assets/logos/redline-logo.webp`: made from `RedLine/store/brand/assets/logo/`. The store logo is **white**, so
  use a version on a dark tile or a dark variant, check it in both themes, keep it ≤ 10 KB, and use it at ~48 px like
  the other logos.

---

## 8.3 Experience — `src/data/experience.json` (+ schema, i18n, Arabic)

1. **Schema:** add `'Self-employed'` to the `employmentType` enum in `src/content.config.ts`.
2. **i18n:** add `employment.Self-employed` to `src/i18n/en.json` ("Self-employed") and `src/i18n/ar.json`
   ("عمل خاص"). The unit test that compares key sets MUST still pass.
3. **Entry:** the timeline is in reverse-chronological order, and this entry runs alongside `skygate-senior`. Place it
   by `start` according to the component's sort rule (check `Experience.astro` and the résumé page).

```json
{
  "id": "redline-wear",
  "company": "RED Line (family brand)",
  "companyUrl": "https://redline-wear.com",
  "logo": "../assets/logos/redline-logo.webp",
  "role": "E-commerce Technical Lead",
  "employmentType": "Self-employed",
  "location": "Cairo, Egypt",
  "remote": true,
  "start": "2026-11",
  "summary": "Run the technical side of my family's apparel brand: an Arabic, cash-on-delivery EasyOrders store behind Cloudflare, managed as configuration in an open-source repo and changed only through verified, phased releases.",
  "highlights": [
    "Turned a CRO blueprint into 22 work items across 4 phases and shipped them all: one-page order form, sticky mobile order bar, size popup, trust bar, new homepage",
    "Kept every store setting, product and page as YAML in git with a sync state per file; API syncs for catalog and shipping, checklists for dashboard-only settings",
    "Built read-only headless-Chromium checks across both domains; the final audit ran 267 local-vs-live checks with 0 differences",
    "Wrote storefront JS/CSS (phone validation, custom add-to-cart, RTL fixes) and ImageMagick pipelines for hero slides, banners and thumbnails",
    "Configured Cloudflare DNS, HTTPS and redirects, and published the repo with a full-history secret audit and CI secret scanning"
  ],
  "stack": ["Cloudflare", "EasyOrders API", "YAML", "Bash", "Python", "JavaScript", "CSS", "Headless Chromium", "ImageMagick"]
}
```

The constraints are `summary` ≤ 240 characters, at most 5 `highlights`, and each highlight ≤ 200 characters. **Count
them during implementation** and shorten any that go over. `location` and `remote` were confirmed by the owner on 2026-12-10.

4. **Arabic overlay:** add an `redline-wear` entry to `src/data/ar/experience.json` with `company`, `role`, `summary`
   and `highlights`, machine-translated. Follow that file's existing shape.
5. **Résumé:** `/resume` renders this entry automatically. Check that the A4 print still fits its current page count.
   If it doesn't, keep the entry on the page and cut it to 3 highlights in print only, if the layout supports that.
   Otherwise accept the extra length and tell the owner. Refresh `public/resume/Ahmed-Kamel-Resume.pdf` with
   `pnpm resume:pdf --out public/resume/Ahmed-Kamel-Resume.pdf`.

---

## 8.4 Skills — `src/data/skills.json` (+ Arabic overlay)

1. Add a new group after `tools-leadership` (or before it, so leadership stays last; whichever ordering the owner prefers):

```json
{
  "id": "ecommerce-web-ops",
  "label": "E-commerce & Web Operations",
  "order": 10,
  "items": [
    { "name": "Cloudflare (DNS, SSL, Redirects)", "primary": true },
    { "name": "Conversion Rate Optimization (CRO)", "primary": true },
    { "name": "Configuration as Code", "primary": true },
    { "name": "Headless Chrome Automation & QA", "primary": false },
    { "name": "EasyOrders Platform & API", "primary": false },
    { "name": "Storefront Theming (JS/CSS)", "primary": false },
    { "name": "ImageMagick Media Pipelines", "primary": false },
    { "name": "Arabic / RTL UX", "primary": false }
  ]
}
```

2. Add `{ "name": "Python", "primary": false }` to `programming-languages`, because RedLine uses it. Bash/Shell is already listed.
3. In `src/data/ar/skills.json`, add the group label «التجارة الإلكترونية وتشغيل المواقع» and an `items` map for the
   translatable names. Proper names such as Cloudflare and ImageMagick stay in English.
4. In `EXPERIENCE-AND-SKILLS.md` (local, excluded from git), add a RED Line section and a changelog row.

---

## 8.5 Open Source strip and other surfaces

- The home **Open Source** strip lists the profile's **pinned** repos (`src/lib/github.ts`, `pinnedItems(first: 6)`).
  4 of 6 slots are in use (`menume`, `evastel-experience`, `expotech-experience`, `freelance-experience`). Pinning
  `redline-wear` is done by hand on GitHub, because there is no API for it. The strip updates on the next deploy, and
  the deploy workflow also runs weekly.
- The case study is picked up automatically by the projects grid, `/projects/redline-wear`, the ⌘K palette, the
  sitemap and an OG image. Nothing to wire up.
- `/now` (optional): add one line: "Running the tech side of RED Line, my family's apparel store (open source)."
  Update the Arabic `now.ar.mdx` too and bump `updated` in both.

---

## 8.6 Git history cleanup (O3) — runs **before** the 8.2–8.5 commits

**Current state:**

- 13 commits on `main` / `origin/main` end with `Co-Authored-By: Claude …`.
- 11 commits on the local branch `rebuild` and 13 on `feat/pinned-posts` (same tip as `main`) do too.
- There are no tags.
- `main` has no branch protection, so a force-push is allowed.

**Steps:**

1. Make sure the working tree is clean. Back up with
   `git bundle create ~/Work/_backups/portfolio-pre-rewrite-2026-12-10.bundle --all` and verify it.
2. Install `git-filter-repo` (`sudo pacman -S git-filter-repo`).
3. Rewrite every local ref. Run filter-repo with `--message-callback`, deleting lines that match
   `^Co-Authored-By: .*(Claude|anthropic).*$` (case-insensitive) and any `Generated with` line, then trimming
   trailing blank lines. Use `--force` because this is not a fresh clone. Trees, authors and dates are unchanged.
4. Verify:
   - `git log --all --format=%B | grep -ciE 'claude|anthropic|co-authored|generated with'` → 0.
   - `git diff <backup main> main --stat` is empty.
   - The commit count is unchanged.
5. filter-repo removes `origin`, so add it back. Then force-push **(approval)**, over HTTPS because this shell has
   no SSH agent: `gh auth setup-git`, then `git push --force-with-lease origin main`. Only `main` exists on the remote.
   Delete the stale local branches `feat/pinned-posts` (same as `main`) and `rebuild` (an old snapshot), or keep them
   local only. **Owner choice; default: delete after the backup.**
6. After the push, the deploy workflow runs. Check that the site builds and deploys green.
7. **Limits to know about:**
   - GitHub can still serve old commits by SHA for some time (cached views, Actions run logs).
   - Clones already fetched elsewhere keep the old history.
   - Full removal of cached commit views needs a GitHub Support request. This is optional.

**Not in scope, but noticed:** history also contains 5 author identities, including a work email
(`ahmed.hatem@e-vastel.com`) and `ahmedukamel@outlook.com`. A `.mailmap` passed to the same filter-repo run could
merge them into one public identity. This is an **owner choice**, and the default is to leave them.

---

## 8.7 Commits (after 8.6)

Each commit uses the owner's identity, with no trailers (O4) and messages in the repo's existing style:

1. `Add Self-employed employment type`: schema and i18n (8.3 steps 1–2).
2. `Add RED Line experience entry and logo`: 8.3 steps 3–5.
3. `Add e-commerce and web operations skills`: 8.4.
4. `Add RED Line open-source case study`: 8.2, including the cover image and the Arabic file.
5. `Add phase 8 spec`: this file and its row in `specs/README.md`.

Before pushing, run the gates: `pnpm lint && pnpm check && pnpm test && pnpm build && pnpm budgets && pnpm test:e2e`.
They MUST pass. The push to `main` (approval) deploys the site.

---

## Acceptance Criteria

- [ ] `/projects/redline-wear` renders in light and dark themes and in `/ar`, with the cover, metrics, a working repo
      link and a working live link. It shows up in the grid, the ⌘K palette and the sitemap, and has an OG image.
- [ ] The Experience timeline and `/resume` show the RED Line entry with "Self-employed" ("عمل خاص" in Arabic).
- [ ] The Skills section shows the new group in English and Arabic, and Python appears under languages.
- [ ] After `redline-wear` is pinned, it appears in the Open Source strip on the live site.
- [ ] `pnpm lint`, `check`, `test`, `build`, `budgets` and `test:e2e` (including axe) pass, and CI `verify`, `e2e`,
      `lighthouse` and `links` are green. Lighthouse thresholds hold on `/` and on the new case study.
- [ ] `git log --all --format=%B` on the remote `main` contains no `Co-Authored-By`, `Claude`, `anthropic` or
      `Generated with` text. The trees are identical to before the rewrite.
- [ ] No text claims revenue, conversion or traffic figures, because none have been measured.

## Out of Scope

- Changing the existing `AI-assisted Engineering (Claude Code)` skill item. It is a deliberate profile claim, not
  git metadata. Ask the owner separately if it should change.
- Unifying author identities (see 8.6, owner choice).
- Human review of the Arabic texts (still covered by 7.4).
