import { player } from './player';
import { progress } from './progress';

export function startGuide(area: HTMLElement) {
  const buttons = [...area.querySelectorAll<HTMLButtonElement>('[data-pick-map]')];
  const maps = buttons.map(b => b.dataset.pickMap!);
  const hero = area.dataset.practiceHero!;
  const screen = player(area.querySelector<HTMLElement>('[data-player]')!);
  const requested = new URLSearchParams(location.search).get('practice');
  const start = Math.max(0, maps.indexOf(requested ?? ''));
  const note = area.querySelector<HTMLElement>('[data-storage-note]')!;
  let active = start;
  function update() {
    buttons.forEach((b,i) => {
      const solved = progress.current(maps[i]).cleared;
      b.dataset.solved = String(solved);
      b.setAttribute('aria-current', i === active ? 'step' : 'false');
      b.setAttribute('aria-label', 'Map ' + (i+1) + '. ' + b.dataset.title + (solved ? '. Solved.' : ''));
    });
    note.hidden = progress.persistent();
  }
  function show(index: number, focus: boolean) {
    active = index;
    const b = buttons[index], key = maps[index];
    const last = index === maps.length - 1;
    area.querySelector<HTMLElement>('[data-map-n]')!.textContent = String(index+1);
    area.querySelector<HTMLElement>('[data-practice-goal]')!.textContent = b.dataset.title!;
    update();
    const again = last && maps.slice(0, -1).every(k => progress.current(k).state?.solved);
    void screen.open({
      key, hero, family:b.dataset.family, surface:'hero', focus, onAction:update,
      nextLabel: again ? 'Play again ↻' : 'Next map →',
      onNext: () => {
        if (again) maps.forEach(k => progress.repeat(k));
        const pending = maps.findIndex(k => !progress.current(k).state?.solved);
        show(last ? Math.max(0, pending) : index+1, true);
      },
    }).then(() => {
      if (active !== index) return;
      if (focus) area.scrollIntoView({block:'start',behavior:'instant'});
      else if (location.hash === '#reference' && document.querySelector('#reference')!.getBoundingClientRect().top > 0) {
        document.querySelector('#reference')!.scrollIntoView({block:'start',behavior:'instant'});
      }
    });
  }
  buttons.forEach((button,i) => button.onclick = () => show(i, true));
  area.querySelector<HTMLElement>('.hero-switch')!.hidden = false;
  show(start, false);
}
