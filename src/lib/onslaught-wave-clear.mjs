// Wave Clear is the common combat baseline. Calculate it in one place so
// the role list, matrix and individual hero tests always agree.
import { createModel } from './onslaught.mjs';
import { rankRole } from './onslaught-allies.mjs';

/** @param {ReturnType<typeof import('./onslaught-data.mjs').matchupData>} data */
export function waveClearRanking(data) {
  const { baseline, targets } = createModel(data);
  const weights = { attack: 50, toughness: 50 };
  const entries = data.heroes
    .filter((h) => h.role === 'Wave clear')
    .map((hero) => {
      const { attack, toughness, score, pack, results, priorActive } = baseline(hero);
      const kills = pack.damage.filter((d) => d >= targets[0].health).length;
      const ready = results.some((r) => r.useActive) ? hero.abilities[0].name : '';
      const note = [
        `${kills} of ${pack.damage.length} Gaunts killed`,
        priorActive ? `After ${priorActive}` : ready ? `${ready} ready` : pack.method,
      ]
        .filter(Boolean)
        .join(' · ');
      const factors = { attack: attack / 10, toughness: toughness / 10 };
      return { hero, combat: score, score, factors, note, kills, results };
    });
  return { rows: rankRole(entries), weights, targets };
}
