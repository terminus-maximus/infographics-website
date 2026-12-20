import type { player } from './player';

// Use the campaign guide's compact referral control while reading a practice board.
export function keepReminderCompact(area:HTMLElement) {
  const dock = document.querySelector('.floating-widgets');
  if (dock && 'IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      dock.toggleAttribute('data-near-practice', entry.isIntersecting);
    }).observe(area);
  }
}

// Browsing the index, grid, paths or Arcade lobby requires no board implementation.
export function deferredPlayer(container: HTMLElement): ReturnType<typeof player> {
  const loading = container.querySelector<HTMLElement>('[data-loading]')!;
  const fallback = container.querySelector<HTMLElement>('[data-fallback]')!;
  const error = container.querySelector<HTMLElement>('[data-load-error]')!;
  let active:ReturnType<typeof player> | undefined;
  let version = 0;
  function close() {
    version++;
    active?.close();
    loading.hidden = error.hidden = true;
  }
  async function open(options:Parameters<ReturnType<typeof player>['open']>[0]) {
    close();
    const requested=version;
    fallback.hidden = true;
    loading.hidden = false;
    try {
      const { player } = await import('./player');
      if (requested !== version) return;
      active ??= player(container);
      await active.open(options);
    } catch {
      if (requested !== version) return;
      loading.hidden = true;
      error.hidden = fallback.hidden = false;
      error.querySelector('button')!.onclick = () => location.reload();
    }
  }
  return { open,close };
}
