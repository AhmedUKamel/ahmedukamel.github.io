/**
 * Shiki transformer: wraps each highlighted block in `.code`, adds an optional filename tab
 * (from a ```ts title="app.ts" fence) and a copy button. The button is `hidden` until
 * `scripts/code-copy.ts` runs, so it never shows without JavaScript.
 * @returns {import('shiki').ShikiTransformer}
 */
export function codeBlocks() {
  return {
    name: 'code-blocks',
    root(root) {
      const raw = this.options.meta?.__raw ?? '';
      const title = /\btitle=(?:"([^"]+)"|'([^']+)')/.exec(raw);
      const name = title?.[1] ?? title?.[2];
      const pre = root.children[0];
      if (!pre) return;
      const el = (tagName, properties, children = []) => ({
        type: 'element',
        tagName,
        properties,
        children,
      });
      const text = (value) => ({ type: 'text', value });
      root.children = [
        el('div', { class: 'code' }, [
          ...(name ? [el('div', { class: 'code-title' }, [text(name)])] : []),
          pre,
          el('button', { type: 'button', class: 'code-copy', hidden: true, 'data-copy': '' }, [
            text('Copy'),
          ]),
        ]),
      ];
    },
  };
}
