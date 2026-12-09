// One-off: renders the AK monogram to PNG/ICO icons in public/. Outputs are committed.
// Usage: node scripts/generate-icons.mjs
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import satori from 'satori';
import sharp from 'sharp';
import pngToIco from 'png-to-ico';

const require = createRequire(import.meta.url);
const bold = await readFile(require.resolve('@fontsource/inter/files/inter-latin-700-normal.woff'));
const NAVY = '#1b3c53';
const AMBER = '#e0a96a';

/** `inset` shrinks the glyph for the maskable icon's safe zone; `radius` rounds the tile. */
async function monogram(size, { radius, glyph }) {
  const svg = await satori(
    {
      type: 'div',
      props: {
        style: {
          display: 'flex',
          width: '100%',
          height: '100%',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: NAVY,
          borderRadius: radius,
          color: AMBER,
          fontFamily: 'Inter',
          fontWeight: 700,
          fontSize: glyph,
          letterSpacing: -glyph * 0.03,
        },
        children: 'AK',
      },
    },
    {
      width: size,
      height: size,
      fonts: [{ name: 'Inter', data: bold, weight: 700, style: 'normal' }],
    },
  );
  return sharp(Buffer.from(svg)).png().toBuffer();
}

const out = (name, buf) => writeFile(new URL(`../public/${name}`, import.meta.url), buf);

await out('icon-192.png', await monogram(192, { radius: 192 * 0.22, glyph: 192 * 0.47 }));
await out('icon-512.png', await monogram(512, { radius: 512 * 0.22, glyph: 512 * 0.47 }));
// Maskable: full-bleed tile, glyph inside the central 80% safe zone.
await out('icon-512-maskable.png', await monogram(512, { radius: 0, glyph: 512 * 0.36 }));
await out('apple-touch-icon.png', await monogram(180, { radius: 0, glyph: 180 * 0.42 }));
await out(
  'favicon.ico',
  await pngToIco([await monogram(32, { radius: 32 * 0.22, glyph: 32 * 0.5 })]),
);
console.log('icons written');
