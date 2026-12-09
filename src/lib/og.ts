import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';

// Palette mirrors the dark theme tokens (src/styles/tokens.css).
const C = {
  bg: '#0d1620',
  text: '#f3efe9',
  muted: '#a9b4c0',
  accent: '#e0a96a',
};

const require = createRequire(import.meta.url);
const font = (pkg: string, file: string) => readFile(require.resolve(`${pkg}/files/${file}`));

let fonts: Promise<Parameters<typeof satori>[1]['fonts']> | undefined;
function loadFonts() {
  // satori cannot read WOFF2, so the static WOFF builds are used.
  fonts ??= Promise.all([
    font('@fontsource/inter', 'inter-latin-400-normal.woff'),
    font('@fontsource/inter', 'inter-latin-700-normal.woff'),
    font('@fontsource/jetbrains-mono', 'jetbrains-mono-latin-400-normal.woff'),
  ]).then(([r, b, m]) => [
    { name: 'Inter', data: r, weight: 400, style: 'normal' },
    { name: 'Inter', data: b, weight: 700, style: 'normal' },
    { name: 'JetBrains Mono', data: m, weight: 400, style: 'normal' },
  ]);
  return fonts;
}

type Node = { type: string; props: Record<string, unknown> };
const h = (type: string, style: Record<string, unknown>, children?: unknown): Node => ({
  type,
  props: { style: { display: 'flex', ...style }, children },
});

export interface OgCard {
  title: string;
  subtitle: string;
  highlight?: string;
  footer?: string;
  titleSize?: number;
  /** Top-left label; defaults to the monogram. */
  eyebrow?: string;
}

function card({ title, subtitle, highlight, footer, titleSize = 72, eyebrow }: OgCard): Node {
  return h(
    'div',
    {
      width: '100%',
      height: '100%',
      backgroundColor: C.bg,
      color: C.text,
      fontFamily: 'Inter',
    },
    [
      h('div', { width: 16, height: '100%', backgroundColor: C.accent }),
      h(
        'div',
        { flexDirection: 'column', justifyContent: 'space-between', flex: 1, padding: '56px 72px' },
        [
          h(
            'div',
            {
              justifyContent: 'space-between',
              fontFamily: 'JetBrains Mono',
              fontSize: 26,
              color: C.muted,
            },
            [h('div', {}, eyebrow ?? 'AK'), h('div', {}, 'ahmedukamel.me')],
          ),
          h('div', { flexDirection: 'column', gap: 20 }, [
            h('div', { fontSize: titleSize, fontWeight: 700, lineHeight: 1.1 }, title),
            h('div', { fontSize: 32, color: C.muted, lineHeight: 1.35, maxWidth: 940 }, subtitle),
            highlight
              ? h(
                  'div',
                  {
                    alignItems: 'center',
                    gap: 16,
                    marginTop: 8,
                    fontSize: 32,
                    fontWeight: 700,
                    color: C.accent,
                  },
                  [
                    // Drawn, not a glyph: the font subset has no ▲.
                    h('div', {
                      width: 0,
                      height: 0,
                      borderLeft: '10px solid transparent',
                      borderRight: '10px solid transparent',
                      borderBottom: `18px solid ${C.accent}`,
                    }),
                    h('div', {}, highlight),
                  ],
                )
              : h('div', {}, ''),
          ]),
          h('div', { fontFamily: 'JetBrains Mono', fontSize: 24, color: C.muted }, footer ?? ' '),
        ],
      ),
    ],
  );
}

/** Renders a 1200×630 PNG card. */
export async function renderOg(options: OgCard): Promise<Buffer> {
  const svg = await satori(card(options) as never, {
    width: 1200,
    height: 630,
    fonts: await loadFonts(),
  });
  return new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng();
}
