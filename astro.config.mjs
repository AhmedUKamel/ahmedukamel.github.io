import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import icon from 'astro-icon';
import sitemap from '@astrojs/sitemap';
import { codeBlocks } from './src/lib/shiki-code-blocks.mjs';

export default defineConfig({
  site: 'https://ahmedukamel.me',
  trailingSlash: 'never',
  build: { format: 'file', inlineStylesheets: 'always' },
  i18n: {
    locales: ['en', 'ar'],
    defaultLocale: 'en',
    routing: { prefixDefaultLocale: false },
  },
  integrations: [
    mdx(),
    icon(),
    sitemap({
      filter: (page) => !page.includes('/styleguide'),
      // Adds `xhtml:link rel="alternate" hreflang` entries for pages that exist in both locales.
      i18n: { defaultLocale: 'en', locales: { en: 'en-US', ar: 'ar-EG' } },
    }),
  ],
  markdown: {
    shikiConfig: {
      themes: { light: 'github-light', dark: 'github-dark' },
      defaultColor: false,
      transformers: [codeBlocks()],
    },
  },
  image: { responsiveStyles: true },
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
});
