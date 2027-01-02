// The board uses the default six-wave test. Reader controls only recalculate the comparison.
import { createModel } from './onslaught.mjs';
import { allyBenchmark, rankRole } from './onslaught-allies.mjs';
import { healingRows } from './onslaught-healing.mjs';

export const healingWeights = Object.freeze({
  attack: 5,
  toughness: 25,
  healing: 50,
  revive: 20,
});

const sum = (values) => values.reduce((a, b) => a + b, 0);

// One use in a run, only where it can restore more than the normal action.
// Count the effect on eligible characters. Personal healing and buffs stay out.
function groupHeal(active) {
  const v = active.values;
  switch (active.id) {
    case 'DefendTheDivineWork':
      return v.hpToRepair;
    case 'CombatRestoratives':
      return v.hpToHeal_2;
    case 'RevitalizingMalignancy':
      return v.hpToHeal + v.hpToHeal_2;
    case 'RitesOfRestoration':
      return v.hpToHeal;
    default:
      return 0;
  }
}

// Every adjacent ally has unlimited missing HP. A manual action affects one
// ally. A start-of-turn aura or group active can reach all four. Only an
// attack-triggered passive depends on how many attacks were survived.
function healingTrial(row, reference, survived, adjacentDeathWaves) {
  const { allies, waves } = reference;
  const { automatic } = row;
  let passive = 0;
  if (automatic) {
    const count = {
      'attack survived': survived,
      'each neighbour': allies,
      'one neighbour': 1,
    }[automatic.trigger];
    if (count === undefined) throw Error('Review automatic healing trigger');
    passive = (count * (automatic.min + automatic.max)) / 2;
  }
  const group = groupHeal(row.hero.abilities[0]) * allies;
  // On a qualifying wave, one enemy dies beside the healer. All four
  // allies are still in place. Do not count the relic's self-heal.
  const relicHealing = (row.onDeath * allies * adjacentDeathWaves) / waves;
  const automaticHp = passive + relicHealing;
  const normal = automaticHp + row.hp;
  // A better one-use group heal replaces one action across all six waves.
  const restored = normal + Math.max(0, group - row.hp) / waves;
  return { passive, relicHealing, normal, group, restored };
}

// One full run. An eligible ally faces a lethal attack each wave. Keep one
// Overkill before the final wave, when up to four different allies are at risk.
// Reinforcements keep four eligible positions filled. The healer never counts.
function reviveRating(save, reference, finalThreats) {
  const { waves, health } = reference;
  const threats = waves - 1 + finalThreats;
  if (!save) return { threats, expected: 0, coverage: 0, healthShare: 0, score: 0 };
  const chance = (save.chance ?? 100) / 100;
  const eligible = threats - (save.overkill ? 0 : 1);
  // One passive attempt per enemy turn. A resurrection is a single cast
  // against the fallen pool. Baldr casts once before the largest group hit.
  const opportunities =
    save.source === 'Passive'
      ? waves - (save.overkill ? 0 : 1)
      : save.type === 'Resurrection'
        ? Math.min(eligible, save.characters)
        : finalThreats;
  const expected = chance * opportunities;
  const coverage = expected / threats;
  const healthShare = Math.min(1, save.hp / health);
  return { threats, expected, coverage, healthShare, score: (10 * coverage * (1 + healthShare)) / 2 };
}

/**
 * @param {ReturnType<typeof import('./onslaught-data.mjs').matchupData>} data
 * @param {Record<string, {attack:number,toughness:number,hpChange:number,allyAction:number,note:string}>} adjustments
 * @param {{ weights?: Record<keyof typeof healingWeights, number>, attacksSurvived?: number, adjacentDeathWaves?: number, finalThreats?: number }} [options]
 */
export function compareHealing(
  data,
  adjustments,
  { weights = healingWeights, attacksSurvived, adjacentDeathWaves, finalThreats } = {},
) {
  const keys = Object.keys(healingWeights);
  const shares = keys.map((k) => weights[k]);
  if (
    Object.keys(weights).length !== keys.length ||
    shares.some((n) => !Number.isFinite(n) || n < 0) ||
    Math.abs(sum(shares) - 100) > 1e-8
  )
    throw Error('Check Heal & repair weights');
  const combat = createModel(data);
  const reference = allyBenchmark(data, combat);
  const survived = attacksSurvived ?? reference.defaultAttacks;
  if (!Number.isSafeInteger(survived) || survived < 0) throw Error('Check attacks survived');
  const deaths = adjacentDeathWaves ?? reference.waves;
  if (!Number.isSafeInteger(deaths) || deaths < 0 || deaths > reference.waves)
    throw Error('Check waves with an adjacent death');
  const last = finalThreats ?? 1;
  if (!Number.isSafeInteger(last) || last < 1 || last > reference.allies)
    throw Error('Check allies at risk in the final wave');
  const entries = healingRows(data).map((row) => {
    const { hero } = row;
    const adjustment = adjustments[hero.slug];
    const healing = healingTrial(row, reference, survived, deaths);
    const restored = healing.restored + adjustment.hpChange;
    const allyAction = adjustment.allyAction;
    const revive = reviveRating(row.save, reference, last);
    const factors = {
      attack: adjustment.attack,
      toughness: adjustment.toughness,
      // The fixed four-ally scale caps the score only. Never cap raw healing.
      healing: 10 * Math.min(1, (restored + allyAction) / reference.fullHealing),
      revive: revive.score,
    };
    if (keys.some((k) => !Number.isFinite(factors[k]) || factors[k] < 0 || factors[k] > 10 + 1e-8))
      throw Error('Check Heal & repair factors for ' + hero.name);
    const score = sum(keys.map((k) => factors[k] * weights[k])) / 100;
    return {
      hero,
      combat: (factors.attack + factors.toughness) / 2,
      ...healing,
      restored,
      allyAction,
      note: adjustment.note,
      revive,
      factors,
      score,
    };
  });
  const rows = rankRole(entries);
  return { reference, weights, survived, adjacentDeathWaves: deaths, finalThreats: last, rows };
}
