export type View = 'signal' | 'bench';

const root = document.documentElement;

export const getView = (): View => (root.dataset.view === 'bench' ? 'bench' : 'signal');

function remember(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch { /* Storage can be unavailable. The choice then lasts for this page. */ }
}

function syncButtons() {
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-set-view]')) {
    button.setAttribute('aria-pressed', String(button.dataset.setView === getView()));
  }
  const theme = document.querySelector<HTMLButtonElement>('[data-toggle-theme]');
  if (theme) theme.textContent = root.dataset.theme === 'light' ? 'Dark theme' : 'Light theme';
}

for (const button of document.querySelectorAll<HTMLButtonElement>('[data-set-view]')) {
  button.addEventListener('click', () => {
    const view: View = button.dataset.setView === 'bench' ? 'bench' : 'signal';
    if (view === getView()) return;
    document.dispatchEvent(new CustomEvent('view:before'));
    root.dataset.view = view;
    remember('view', view);
    syncButtons();
    document.dispatchEvent(new CustomEvent('view:change'));
  });
}

document.querySelector('[data-toggle-theme]')?.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
  remember('theme', root.dataset.theme);
  syncButtons();
});

syncButtons();
