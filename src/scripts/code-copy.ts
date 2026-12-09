import { announce, copyText } from './clipboard';

document.querySelectorAll<HTMLButtonElement>('.code [data-copy]').forEach((btn) => {
  btn.hidden = false;
  btn.addEventListener('click', async () => {
    const pre = btn.parentElement?.querySelector('pre');
    if (!pre) return;
    const ok = await copyText(pre.textContent ?? '', pre);
    announce(ok ? 'Code copied to clipboard' : 'Code selected; press Ctrl+C to copy');
    btn.textContent = ok ? 'Copied' : 'Press Ctrl+C';
    setTimeout(() => (btn.textContent = 'Copy'), 2000);
  });
});
