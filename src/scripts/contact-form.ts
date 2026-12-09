import { announce } from './clipboard';

const form = document.querySelector<HTMLFormElement>('#contact-form');
const status = document.getElementById('cf-status');
// Strings are rendered per locale by Contact.astro; `{name}` is filled in here.
const m = JSON.parse(form?.dataset.i18n ?? '{}') as Record<string, string>;

function mailto(data: Record<string, string>): string {
  const email = form?.dataset.email ?? '';
  const subject = encodeURIComponent(
    m.mailSubject.replace('{name}', data.name || m.mailFallbackName),
  );
  const body = encodeURIComponent(
    `${data.message ?? ''}\n\n— ${data.name ?? ''} (${data.email ?? ''})`,
  );
  return `mailto:${email}?subject=${subject}&body=${body}`;
}

function showSuccess(name: string) {
  if (!form) return;
  const panel = document.createElement('div');
  panel.className = 'cf-success';
  panel.tabIndex = -1;
  const h = document.createElement('h3');
  h.textContent = name ? m.thanksNamed.replace('{name}', name) : m.thanks;
  const p = document.createElement('p');
  p.textContent = m.thanksBody;
  panel.append(h, p);
  form.replaceWith(panel);
  panel.focus();
  announce(m.sent);
}

const MESSAGES: Record<string, { missing: string; invalid?: string }> = {
  name: { missing: m.nameMissing },
  email: { missing: m.emailMissing, invalid: m.emailInvalid },
  message: { missing: m.messageMissing, invalid: m.messageInvalid },
};

function errorText(el: HTMLInputElement | HTMLTextAreaElement): string {
  const m = MESSAGES[el.name];
  if (!m) return el.validationMessage;
  return el.validity.valueMissing ? m.missing : (m.invalid ?? el.validationMessage);
}

function validate(f: HTMLFormElement): boolean {
  let first: HTMLElement | null = null;
  f.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[name]').forEach((el) => {
    if (el.type === 'hidden' || el.type === 'checkbox') return;
    const err = document.getElementById(`${el.id}-error`);
    const ok = el.checkValidity();
    el.setAttribute('aria-invalid', String(!ok));
    if (err) err.textContent = ok ? '' : errorText(el);
    if (!ok && !first) first = el;
  });
  (first as HTMLElement | null)?.focus();
  return !first;
}

if (new URLSearchParams(location.search).get('sent') === '1') {
  showSuccess('');
}

// Lets tests (and anything else) know the enhancement is attached; the script loads lazily.
if (form) form.dataset.ready = 'true';

form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!validate(form)) return;

  const fd = new FormData(form);
  const data = Object.fromEntries(fd.entries()) as Record<string, string>;
  const endpoint = form.dataset.endpoint;

  // No delivery key configured at build time: hand off to the visitor's mail client.
  if (!endpoint) {
    location.href = mailto(data);
    return;
  }

  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const label = button.querySelector('span')!;
  const idle = label.textContent;
  button.disabled = true;
  button.setAttribute('aria-busy', 'true');
  label.textContent = m.sending;
  if (status) status.textContent = '';

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 10_000);
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(data),
      signal: ctrl.signal,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.success === false) throw new Error(json.message ?? `HTTP ${res.status}`);
    showSuccess(data.name ?? '');
  } catch {
    if (status) {
      status.textContent = m.failed;
      const a = document.createElement('a');
      a.href = mailto(data);
      a.textContent = m.emailDirect;
      status.append(a, '.');
    }
    button.disabled = false;
    button.removeAttribute('aria-busy');
    label.textContent = idle;
  } finally {
    clearTimeout(timer);
  }
});

// Clear a field's error as soon as it becomes valid.
form?.addEventListener('input', (e) => {
  const el = e.target as HTMLInputElement;
  if (el.getAttribute('aria-invalid') === 'true' && el.checkValidity()) {
    el.setAttribute('aria-invalid', 'false');
    const err = document.getElementById(`${el.id}-error`);
    if (err) err.textContent = '';
  }
});
