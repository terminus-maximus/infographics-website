import { academyMeasurement } from '../../scripts/academyMeasurement';
import { keepReminderCompact } from './practiceView';
export function attachGuide(area: HTMLElement) {
    keepReminderCompact(area);
    document.querySelectorAll<HTMLAnchorElement>('a[href="#reference"]').forEach(a =>
      a.addEventListener('click', () => {
        try { academyMeasurement.stats(area.dataset.practiceHero!, area.contains(a) ? 'tips' : 'ratings'); }
        catch { /* The native shortcut always works. */ }
      }));
    const start = () => import('./heroPlayer').then(({ startGuide }) => startGuide(area)).catch(() => {
      const error = area.querySelector<HTMLElement>('[data-load-error]')!;
      error.hidden = false;
      error.querySelector('button')!.onclick = () => location.reload();
    });
    if ('IntersectionObserver' in window && location.hash !== '#battle-tips') {
      const observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) { observer.disconnect(); void start(); }
      }, { rootMargin: '180px' });
      observer.observe(area);
    } else void start();
  }
