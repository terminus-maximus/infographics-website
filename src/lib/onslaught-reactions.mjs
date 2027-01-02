import { avg, mid, mix, stationaryShare, sum } from './onslaught-run.mjs';

// The three tests stay separate. In each one the hero takes a turn, then
// at most two surviving Gaunts or one surviving larger enemy can respond.
export const laneWidth = 2;

const timings = {
  HatefulAssault: 'exit',
  MartialSuperiority: 'before',
  WireweaveNet: 'first-before',
  UnwaveringSentinel: 'after',
  HypersensoryAbilities: 'first-after',
};

function reply(context, hero, index, damage, contacts) {
  const { targets, mit, defence } = context;
  const target = targets[index],
    passive = hero.abilities[1];
  const timing = timings[passive.id];
  const hits = Number(passive.constants.nrOfHits);
  // Hateful Assault uses the melee weapon's Power profile in the A2 data.
  const profile = passive.constants.damageProfile ?? hero.weapons.find((w) => w.kind === 'melee').type;
  const amount = hits * mit(mid(passive.values), target.armor, profile);
  const limit = timing.startsWith('first') ? Math.min(1, contacts) : contacts;
  // An untouched enemy enters ahead of a wounded one. Never transfer excess
  // damage to another body or let an enemy killed by the hero retaliate.
  const remaining = damage
    .map((value) => target.health - value)
    .filter((x) => x > 0)
    .sort((a, b) => b - a);
  const strikes = [];
  let hp = hero.health;
  for (const left of remaining.slice(0, limit)) {
    const incoming = () => defence(hero, false, !strikes.length)[index].total;
    if (timing.endsWith('after')) {
      hp -= incoming();
      if (hp <= 0) break;
    }
    // A melee attacker that survives Jaeger's counter still gets to swing.
    if (timing === 'before' && left > amount) hp -= incoming();
    strikes.push(Math.min(left, amount));
    if (hp <= 0) break;
  }
  return strikes;
}

// Keep one attack ledger per test. The relic counts each unit attacked, not
// the number of hits. A reset only makes the active available on a later turn.
export function reactionTrial(context, hero, contacts = laneWidth) {
  const { model, trial, rounds, relic, targets, mark } = context;
  if (!Object.hasOwn(timings, hero.abilities[1].id)) return null;
  const info = model.activeInfo(hero);
  const item = relic(hero);
  const reset = item?.ability === 'DaemonfleshPlate' ? item.values.nrOfAttacks : 0;
  const moving = trial(hero);
  const stationary = hero.traits.includes('HeavyWeapon') ? trial(hero, { stationary: true }) : null;
  const records = targets.map((target, i) => {
    let next = 1 + info.delay,
      stacks = 0;
    return rounds.map((round) => {
      const active = info.damage && round >= next && moving.active[i] > moving.basic[i];
      if (active) next = info.cooldown ? round + 1 + info.cooldown : Infinity;
      const exchange = (option) => {
        const damage =
          i === 0
            ? (active ? option.activePack : option.normal).damage
            : [Math.min(target.health, active ? option.active[i] : option.basic[i])];
        const strikes = reply(context, hero, i, damage, contacts);
        return {
          direct: sum(damage),
          reactive: sum(strikes),
          triggers: strikes.length,
          attacks: damage.filter((value) => value > 0).length + strikes.length,
        };
      };
      const turn = exchange(moving);
      if (stationary) {
        // The two positions are alternative results of one action.
        const still = exchange(stationary);
        for (const k of ['direct', 'reactive', 'triggers', 'attacks'])
          turn[k] = mix(turn[k], still[k], stationaryShare);
      }
      if (reset) {
        stacks += turn.attacks;
        if (stacks >= reset) next = round + 1;
        stacks %= reset;
      }
      return { round, active, ...turn, stacks };
    });
  });
  const totals = records.map((lane) => avg(lane.map((t) => t.direct + t.reactive)));
  const plate = reset ? records.map((lane) => lane.map((turn) => turn.stacks)) : undefined;
  return { ready: mark(moving.best), run: mark(totals), records, plate };
}
