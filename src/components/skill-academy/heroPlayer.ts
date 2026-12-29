import { player } from './player';
import { progress } from './progress';

export function startGuide(area: HTMLElement) {
  const buttons = [...area.querySelectorAll<HTMLButtonElement>('[data-pick-map]')];
  const maps = buttons.map(b => b.dataset.pickMap!);
  const hero = area.dataset.practiceHero!;
  const more = area.querySelector<HTMLAnchorElement>('[data-more]')!;
  const series = more.dataset.series?.split(' ').filter(Boolean) ?? [];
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
    area.querySelector<HTMLElement>('[data-map-n]')!.textContent = String(index+1);
    area.querySelector<HTMLElement>('[data-practice-goal]')!.textContent = b.dataset.title!;
    update();
    const pending = maps.findIndex((k, i) => i > index && !progress.current(k).state?.solved);
    const earlier = maps.findIndex((k, i) => i < index && !progress.current(k).state?.solved);
    const next = pending >= 0 ? pending : earlier;
    const follow = next < 0 ? series.findIndex(k => !maps.includes(k) && !progress.current(k).state?.solved) : -1;
    const replay = () => {
      maps.forEach(k => progress.repeat(k));
      show(0, true);
    };
    void screen.open({
      key, hero, family:b.dataset.family, surface:'hero', focus, onAction:update,
      nextLabel: next >= 0 ? 'Next map →' : follow < 0 ? 'Play again ↻' :
        'Next · ' + more.dataset.name + ' ' + (follow + 1) + ' of ' + series.length + ' →',
      finish: follow < 0 ? undefined : {
        title: 'Continue in Skill Academy', other: 'Play again ↻', onOther: replay,
      },
      onNext: () => {
        if (next >= 0) return show(next, true);
        if (follow >= 0) return location.assign(more.href + '/' + series[follow]);
        replay();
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
