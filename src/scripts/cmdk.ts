interface Command {
  id: string;
  group: string;
  label: string;
  keywords?: string;
  kind: 'nav' | 'link' | 'copy' | 'download' | 'theme';
  target?: string;
  href?: string;
  value?: string;
  external?: boolean;
}

const dialog = document.querySelector<HTMLDialogElement>('[data-cmdk]')!;
const input = dialog.querySelector<HTMLInputElement>('#cmdk-input')!;
const list = dialog.querySelector<HTMLElement>('#cmdk-list')!;
const empty = dialog.querySelector<HTMLElement>('[data-cmdk-empty]')!;
const toast = document.querySelector<HTMLElement>('[data-cmdk-toast]')!;
const commands: Command[] = JSON.parse(document.getElementById('cmdk-data')!.textContent!);

let visible: Command[] = [];
let active = 0;
let opener: HTMLElement | null = null;
let toastTimer: number | undefined;

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** prefix > word-start > subsequence; higher is better, 0 means no match. */
function score(query: string, text: string): number {
  if (!query) return 1;
  const t = text.toLowerCase();
  if (t.startsWith(query)) return 3000 - t.length;
  if (t.split(/[\s\-_/]+/).some((w) => w.startsWith(query))) return 2000 - t.length;
  let ti = 0;
  let first = -1;
  for (const ch of query) {
    ti = t.indexOf(ch, ti);
    if (ti < 0) return 0;
    if (first < 0) first = ti;
    ti++;
  }
  return 1000 - (ti - first) - first;
}

function filter(q: string): Command[] {
  const query = q.trim().toLowerCase();
  if (!query) return commands;
  return commands
    .map((c) => ({ c, s: Math.max(score(query, c.label), score(query, c.keywords ?? '') - 100) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .map((x) => x.c);
}

function setActive(i: number) {
  const options = list.querySelectorAll<HTMLElement>('[role="option"]');
  if (!options.length) {
    input.removeAttribute('aria-activedescendant');
    return;
  }
  active = (i + options.length) % options.length;
  options.forEach((el, idx) => el.setAttribute('aria-selected', String(idx === active)));
  input.setAttribute('aria-activedescendant', options[active].id);
  options[active].scrollIntoView({ block: 'nearest' });
}

function render() {
  visible = filter(input.value);
  list.replaceChildren();
  empty.hidden = visible.length > 0;
  empty.textContent = visible.length ? '' : `No results for “${input.value}”`;

  let group = '';
  let box: HTMLElement | null = null;
  visible.forEach((c, i) => {
    if (c.group !== group) {
      group = c.group;
      const gid = `cmdk-g-${c.group.toLowerCase()}`;
      const label = document.createElement('div');
      label.id = gid;
      label.className = 'cmdk-group-label';
      label.setAttribute('role', 'presentation');
      label.textContent = c.group;
      box = document.createElement('div');
      box.setAttribute('role', 'group');
      box.setAttribute('aria-labelledby', gid);
      list.append(label, box);
    }
    const opt = document.createElement('div');
    opt.id = `cmdk-opt-${i}`;
    opt.className = 'cmdk-option';
    opt.setAttribute('role', 'option');
    opt.setAttribute('aria-selected', 'false');
    const name = document.createElement('span');
    name.textContent = c.label;
    opt.append(name);
    if (c.external) {
      const hint = document.createElement('small');
      hint.textContent = '↗';
      opt.append(hint);
    }
    opt.addEventListener('click', () => run(c));
    opt.addEventListener('pointermove', () => {
      if (active !== i) setActive(i);
    });
    box!.append(opt);
  });
  setActive(0);
}

function showToast(msg: string) {
  toast.textContent = msg;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 2000);
}

function goTo(id: string) {
  const el = document.getElementById(id);
  const onHome = location.pathname === '/' || location.pathname === '/index';
  if (onHome && el) {
    el.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth' });
    history.replaceState(null, '', `#${id}`);
  } else {
    location.href = `/#${id}`;
  }
}

function run(c: Command) {
  close();
  switch (c.kind) {
    case 'nav':
      goTo(c.target!);
      break;
    case 'link':
      if (c.external) window.open(c.href!, '_blank', 'noopener,noreferrer');
      else location.href = c.href!;
      break;
    case 'copy':
      navigator.clipboard
        .writeText(c.value!)
        .then(() => showToast('Email copied'))
        .catch(() => showToast('Could not copy email'));
      break;
    case 'download': {
      const a = document.createElement('a');
      a.href = c.href!;
      a.download = '';
      a.click();
      break;
    }
    case 'theme':
      document.querySelector<HTMLElement>('[data-theme-toggle]')?.click();
      break;
  }
}

function close() {
  if (dialog.open) dialog.close();
}

dialog.addEventListener('close', () => {
  opener?.focus();
  opener = null;
});

dialog.addEventListener('click', (e) => {
  if (e.target === dialog) close(); // backdrop
});

input.addEventListener('input', render);

input.addEventListener('keydown', (e) => {
  switch (e.key) {
    case 'ArrowDown':
      e.preventDefault();
      setActive(active + 1);
      break;
    case 'ArrowUp':
      e.preventDefault();
      setActive(active - 1);
      break;
    case 'Home':
      e.preventDefault();
      setActive(0);
      break;
    case 'End':
      e.preventDefault();
      setActive(visible.length - 1);
      break;
    case 'Enter':
      e.preventDefault();
      if (visible[active]) run(visible[active]);
      break;
  }
});

export function open(seed = '') {
  if (dialog.open) return;
  opener = document.activeElement as HTMLElement | null;
  input.value = seed;
  render();
  dialog.showModal();
  input.focus();
}
