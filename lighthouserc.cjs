// Lighthouse CI (mobile preset, simulated throttling) against the built `dist/`.
// Project URLs are generated from `dist/projects/*.html` so new case studies are covered automatically.
const { readdirSync } = require('node:fs');

const ORIGIN = 'http://localhost:4398';

const projects = readdirSync('./dist/projects')
  .filter((f) => f.endsWith('.html'))
  .map((f) => `/projects/${f.replace(/\.html$/, '')}`);

const posts = readdirSync('./dist/writing')
  .filter((f) => f.endsWith('.html'))
  .map((f) => `/writing/${f.replace(/\.html$/, '')}`);

module.exports = {
  ci: {
    collect: {
      // `serve` (not staticDistDir): it gzips like GitHub Pages and resolves extensionless routes
      // such as /projects/lms. `astro preview` serves uncompressed, which skews simulated LCP.
      startServerCommand: 'pnpm exec serve dist --listen 4398 --no-clipboard',
      startServerReadyPattern: 'Accepting connections',
      url: [
        `${ORIGIN}/`,
        `${ORIGIN}/ar`,
        ...projects.slice(0, 2).map((p) => `${ORIGIN}${p}`),
        `${ORIGIN}/writing`,
        ...posts.slice(0, 1).map((p) => `${ORIGIN}${p}`),
      ],
      numberOfRuns: 3,
      // No preset: Lighthouse's default is mobile emulation with simulated throttling.
      settings: { chromeFlags: '--no-sandbox' },
    },
    assert: {
      assertions: {
        'categories:performance': ['error', { minScore: 0.95 }],
        'categories:accessibility': ['error', { minScore: 1 }],
        'categories:best-practices': ['error', { minScore: 1 }],
        'categories:seo': ['error', { minScore: 1 }],
        'largest-contentful-paint': ['error', { maxNumericValue: 1800 }],
        'cumulative-layout-shift': ['error', { maxNumericValue: 0.02 }],
        'total-blocking-time': ['error', { maxNumericValue: 100 }],
        'resource-summary:script:size': ['error', { maxNumericValue: 51200 }],
        'resource-summary:total:size': ['warn', { maxNumericValue: 512000 }],
      },
    },
    upload: { target: 'temporary-public-storage' },
  },
};
