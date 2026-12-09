// M1 fallback: only for browsers without scroll-driven animations, and never under reduced motion.
const supported = CSS.supports('animation-timeline: view()');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!supported && !reduced && 'IntersectionObserver' in window) {
  const els = document.querySelectorAll<HTMLElement>('[data-reveal]');
  if (els.length) {
    document.documentElement.classList.add('js-reveal');
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          (e.target as HTMLElement).dataset.revealed = '';
          io.unobserve(e.target);
        }
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.1 },
    );
    els.forEach((el) => io.observe(el));
  }
}
