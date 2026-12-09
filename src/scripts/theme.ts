type Mode = 'system' | 'light' | 'dark';
const ORDER: Mode[] = ['system', 'light', 'dark'];
const LABEL: Record<Mode, string> = { system: 'system', light: 'light', dark: 'dark' };

const root = document.documentElement;

function current(): Mode {
  const stored = root.dataset.theme;
  return stored === 'light' || stored === 'dark' ? stored : 'system';
}

const THEME_COLORS = { light: '#fbf8f5', dark: '#0d1620' } as const;

/** Keeps <meta name="theme-color"> in step with an explicit choice; system mode restores the media-query pair. */
function updateThemeColor() {
  const explicit = root.dataset.theme as 'light' | 'dark' | undefined;
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((meta) => {
    const own = meta.media.includes('dark') ? THEME_COLORS.dark : THEME_COLORS.light;
    meta.content = explicit ? THEME_COLORS[explicit] : own;
  });
}

function apply(mode: Mode) {
  if (mode === 'system') {
    delete root.dataset.theme;
    localStorage.removeItem('theme');
  } else {
    root.dataset.theme = mode;
    localStorage.setItem('theme', mode);
  }
  document.querySelectorAll<HTMLElement>('[data-theme-toggle]').forEach(render);
  updateThemeColor();
}

function render(btn: HTMLElement) {
  const mode = current();
  const next = ORDER[(ORDER.indexOf(mode) + 1) % ORDER.length];
  btn.setAttribute('aria-label', `Theme: ${LABEL[mode]} (click to switch to ${LABEL[next]})`);
  btn.dataset.mode = mode;
}

function cycle() {
  const next = ORDER[(ORDER.indexOf(current()) + 1) % ORDER.length];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ('startViewTransition' in document && !reduce) {
    (document as Document & { startViewTransition: (cb: () => void) => void }).startViewTransition(
      () => apply(next),
    );
  } else {
    apply(next);
  }
}

document.querySelectorAll<HTMLElement>('[data-theme-toggle]').forEach((btn) => {
  render(btn);
  btn.addEventListener('click', cycle);
});
