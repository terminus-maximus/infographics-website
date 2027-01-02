// Only the small per-hero adjustments and interactive controls go to the browser.
import { createModel } from './onslaught.mjs';
import { createRun, alliedKills } from './onslaught-run.mjs';
import { pressure } from './onslaught-endurance.mjs';
import { faithAttack } from './onslaught-faith.mjs';
import { teamReference } from './onslaught-support.mjs';
import { careActions } from './onslaught-healer-actions.mjs';
import { healingRows } from './onslaught-healing.mjs';
import { compareHealing } from './onslaught-healing-trial.mjs';
export { healingWeights } from './onslaught-healing-trial.mjs';

export function healingRanking(data, options = {}) {
  const model = createModel(data);
  const context = createRun(data, model);
  const ref = teamReference(data, model);
  const adjustments = Object.fromEntries(
    healingRows(data).map((row) => {
      const { hero } = row;
      const base = model.baseline(hero);
      const { toughness } = pressure(context, hero, base);
      const faith = hero.traits.includes('ActOfFaith');
      const attack = faith ? faithAttack(context, hero).attack : base.attack / 10;
      return [
        hero.slug,
        {
          attack,
          toughness,
          hpChange: 0,
          allyAction: 0,
          note: faith ? 'Act of Faith · ' + alliedKills + ' allied kills in the separate Attack test.' : '',
          ...careActions(context, row, ref),
        },
      ];
    }),
  );
  return { ...compareHealing(data, adjustments, options), adjustments };
}
