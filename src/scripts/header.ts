// M4 + M5 and the mobile menu. No scroll listeners: IntersectionObserver only.
const header = document.querySelector<HTMLElement>('[data-site-header]');
const sentinel = document.querySelector<HTMLElement>('[data-header-sentinel]');

if (header && sentinel) {
  new IntersectionObserver(([entry]) => {
    header.classList.toggle('is-scrolled', !entry.isIntersecting);
  }).observe(sentinel);
}

const links = new Map<string, HTMLAnchorElement[]>();
document.querySelectorAll<HTMLAnchorElement>('[data-nav-link]').forEach((a) => {
  const id = a.dataset.navLink!;
  links.set(id, [...(links.get(id) ?? []), a]);
});

if (links.size) {
  const onHome = /^\/(ar)?\/?(index)?$/.test(location.pathname);
  const sections = onHome
    ? [...links.keys()]
        .map((id) => document.getElementById(id))
        .filter((el): el is HTMLElement => !!el)
    : [];
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        links.forEach((as, id) =>
          as.forEach((a) =>
            id === e.target.id
              ? a.setAttribute('aria-current', 'true')
              : a.removeAttribute('aria-current'),
          ),
        );
      }
    },
    { rootMargin: '-40% 0px -55% 0px' },
  );
  sections.forEach((s) => io.observe(s));
}

// Mobile menu: a <dialog> gives the focus trap, Esc and inert background natively.
const menu = document.querySelector<HTMLDialogElement>('[data-mobile-nav]');
const openBtn = document.querySelector<HTMLButtonElement>('[data-menu-open]');
if (menu && openBtn) {
  openBtn.addEventListener('click', () => {
    menu.showModal();
    openBtn.setAttribute('aria-expanded', 'true');
    openBtn.setAttribute('aria-label', openBtn.dataset.labelClose ?? 'Close menu');
  });
  menu.querySelector('[data-menu-close]')?.addEventListener('click', () => menu.close());
  menu.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('a[href]')) menu.close();
  });
  menu.addEventListener('close', () => {
    openBtn.setAttribute('aria-expanded', 'false');
    openBtn.setAttribute('aria-label', openBtn.dataset.labelOpen ?? 'Open menu');
    openBtn.focus();
  });
  // Close if the viewport grows past the mobile breakpoint while open.
  matchMedia('(min-width: 60rem)').addEventListener('change', (m) => m.matches && menu.close());
}
