import { defineConfig } from 'eslint/config';
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import astro from 'eslint-plugin-astro';

export default defineConfig(
  { ignores: ['dist/', '.astro/', 'node_modules/', 'playwright-report/', 'test-results/'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...astro.configs.recommended,
  ...astro.configs['jsx-a11y-recommended'],
  {
    // `role="list"` on styled lists is deliberate: Safari/VoiceOver drops list semantics under `list-style: none`.
    files: ['**/*.astro'],
    rules: { 'astro/jsx-a11y/no-redundant-roles': 'off' },
  },
  {
    files: ['scripts/**/*.mjs', '*.config.{js,mjs,ts}', '*.cjs'],
    rules: { '@typescript-eslint/no-require-imports': 'off' }, // lighthouserc.cjs must be CommonJS
    languageOptions: {
      globals: {
        process: 'readonly',
        console: 'readonly',
        Buffer: 'readonly',
        URL: 'readonly',
        require: 'readonly',
        module: 'writable',
      },
    },
  },
);
