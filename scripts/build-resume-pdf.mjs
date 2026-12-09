// Renders the built `/resume` page to an A4 PDF with Playwright (Chromium).
//   pnpm build && pnpm resume:pdf [--out <file>] [--strict]
// Default output: dist/resume/Ahmed-Kamel-Resume.pdf, overwriting the committed fallback copy from
// public/. Without Chromium installed it warns and keeps that fallback, unless --strict is given.
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const DIST = join(root, 'dist');
const args = process.argv.slice(2);
const strict = args.includes('--strict');
const outArg = args.includes('--out') ? args[args.indexOf('--out') + 1] : undefined;
const OUT = resolve(root, outArg ?? 'dist/resume/Ahmed-Kamel-Resume.pdf');

const TYPES = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
};

function fail(message) {
  console.error(`[resume-pdf] ${message}`);
  process.exit(strict ? 1 : 0);
}

if (!existsSync(join(DIST, 'resume.html')))
  fail('dist/resume.html not found; run `pnpm build` first.');

/** Static server for dist/ that resolves `/resume` → `resume.html` like the production host does. */
function serve() {
  const server = createServer((req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
    const candidates = [path, `${path}.html`, join(path, 'index.html')].map((p) => join(DIST, p));
    const file = candidates.find(
      (f) => f.startsWith(DIST) && existsSync(f) && statSync(f).isFile(),
    );
    if (!file) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    res.end(readFileSync(file));
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(server)));
}

let chromium;
try {
  ({ chromium } = await import('@playwright/test'));
} catch {
  fail('@playwright/test is not installed.');
}

const server = await serve();
let browser;
try {
  try {
    browser = await chromium.launch();
  } catch (error) {
    fail(
      `Chromium unavailable (${error.message.split('\n')[0]}). Keeping the existing PDF. Run \`pnpm exec playwright install chromium\`.`,
    );
  }
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/resume`, { waitUntil: 'networkidle' });
  await page.emulateMedia({ media: 'print' });
  mkdirSync(dirname(OUT), { recursive: true });
  await page.pdf({ path: OUT, preferCSSPageSize: true, printBackground: false });
  console.log(`[resume-pdf] wrote ${OUT}`);
} finally {
  await browser?.close();
  server.close();
}
