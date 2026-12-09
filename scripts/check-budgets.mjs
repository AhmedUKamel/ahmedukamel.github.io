// Post-build bundle budgets (gzip). Run after `astro build`: `pnpm budgets`.
//   - eager JS on `/`  (inline <script>s + <script src> + <link rel=modulepreload>)  ≤ 15 KB
//   - CSS of any page  (inline <style>s + <link rel=stylesheet>)                      ≤ 20 KB
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { gzipSync } from 'node:zlib';

const DIST = new URL('../dist/', import.meta.url).pathname;
const JS_BUDGET = 15 * 1024;
const CSS_BUDGET = 20 * 1024;

const gz = (buf) => gzipSync(buf, { level: 9 }).length;
const kb = (n) => `${(n / 1024).toFixed(2)} KB`;

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );
}

function assetSize(href) {
  const file = join(DIST, href.split(/[?#]/)[0].replace(/^\//, ''));
  return existsSync(file) ? gz(readFileSync(file)) : 0;
}

/** Sizes of the JS and CSS a page loads up front. */
function pageWeight(html) {
  let js = 0;
  let css = 0;
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    const attrs = m[1];
    if (/type=["']application\/(ld\+)?json["']/.test(attrs)) continue; // data, not code
    const src = attrs.match(/\bsrc=["']([^"']+)["']/)?.[1];
    js += src ? assetSize(src) : m[2].trim() ? gz(Buffer.from(m[2])) : 0;
  }
  for (const m of html.matchAll(/<link\b[^>]*>/g)) {
    const tag = m[0];
    const href = tag.match(/\bhref=["']([^"']+)["']/)?.[1];
    if (!href) continue;
    if (/rel=["']modulepreload["']/.test(tag)) js += assetSize(href);
    if (/rel=["']stylesheet["']/.test(tag)) css += assetSize(href);
  }
  for (const m of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)) css += gz(Buffer.from(m[1]));
  return { js, css };
}

if (!existsSync(DIST)) {
  console.error('dist/ not found: run `pnpm build` first.');
  process.exit(1);
}

const failures = [];
const pages = walk(DIST).filter((f) => f.endsWith('.html'));
for (const file of pages) {
  const name = `/${relative(DIST, file)}`;
  const { js, css } = pageWeight(readFileSync(file, 'utf8'));
  const isHome = name === '/index.html';
  const jsStatus = isHome && js > JS_BUDGET ? 'FAIL' : 'ok';
  const cssStatus = css > CSS_BUDGET ? 'FAIL' : 'ok';
  console.log(
    `${name.padEnd(48)} js ${kb(js).padStart(9)}${isHome ? ` / ${kb(JS_BUDGET)}` : '           '} ${jsStatus.padEnd(4)}  css ${kb(css).padStart(9)} / ${kb(CSS_BUDGET)} ${cssStatus}`,
  );
  if (jsStatus === 'FAIL') failures.push(`${name}: eager JS ${kb(js)} > ${kb(JS_BUDGET)}`);
  if (cssStatus === 'FAIL') failures.push(`${name}: CSS ${kb(css)} > ${kb(CSS_BUDGET)}`);
}

if (failures.length) {
  console.error(`\nBudget exceeded:\n  ${failures.join('\n  ')}`);
  process.exit(1);
}
console.log('\nAll budgets met.');
